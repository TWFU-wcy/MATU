export interface PythonExecutionResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  error?: string;
  elapsedMs: number;
  timedOut?: boolean;
}

export type PythonRunnerStatus = "idle" | "loading_runtime" | "running" | "ready";

const PYODIDE_INDEX_URL = "https://cdn.jsdelivr.net/pyodide/v0.27.5/full/";
const LOAD_TIMEOUT_MS = 25_000;
const EXEC_TIMEOUT_MS = 15_000;

const PYTHON_EXEC_WRAPPER = `
import io, sys, traceback, json

_out = io.StringIO()
_err = io.StringIO()
_old_out, _old_err = sys.stdout, sys.stderr
sys.stdout, sys.stderr = _out, _err
_ok = True
_tb = ""
try:
    _ns = {"__name__": "__main__"}
    exec(compile(__matu_user_code, "<matu-sandbox>", "exec"), _ns)
except Exception:
    _ok = False
    _tb = traceback.format_exc()
finally:
    sys.stdout, sys.stderr = _old_out, _old_err

json.dumps({
    "ok": _ok,
    "stdout": _out.getvalue(),
    "stderr": _err.getvalue(),
    "error": _tb,
})
`;

const WORKER_SOURCE = `
const INDEX_URL = ${JSON.stringify(PYODIDE_INDEX_URL)};
const EXEC_WRAPPER = ${JSON.stringify(PYTHON_EXEC_WRAPPER)};
let pyodidePromise = null;

self.onmessage = async (event) => {
  const { runId, code } = event.data || {};
  try {
    if (!pyodidePromise) {
      self.postMessage({ type: "status", status: "loading_runtime" });
      importScripts(INDEX_URL + "pyodide.js");
      pyodidePromise = loadPyodide({ indexURL: INDEX_URL });
    }
    const py = await pyodidePromise;
    self.postMessage({ type: "status", status: "running" });
    py.globals.set("__matu_user_code", code);
    const rawResult = await py.runPythonAsync(EXEC_WRAPPER);
    py.globals.delete("__matu_user_code");
    const parsed = JSON.parse(String(rawResult));
    self.postMessage({ type: "result", runId, ...parsed });
  } catch (err) {
    pyodidePromise = null;
    self.postMessage({
      type: "result",
      runId,
      ok: false,
      stdout: "",
      stderr: "",
      error: err && err.message ? String(err.message) : String(err),
    });
  }
};
`;

interface PythonWorkerResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  error?: string;
}

let workerInstance: Worker | null = null;
let workerBlobUrl: string | null = null;
let runtimeReady = false;
let runInFlight = false;

function disposeWorker(): void {
  if (workerInstance) {
    workerInstance.terminate();
    workerInstance = null;
  }
  if (workerBlobUrl) {
    URL.revokeObjectURL(workerBlobUrl);
    workerBlobUrl = null;
  }
  runtimeReady = false;
  runInFlight = false;
}

function ensureWorker(): Worker {
  if (workerInstance) return workerInstance;
  workerBlobUrl = URL.createObjectURL(
    new Blob([WORKER_SOURCE], { type: "text/javascript" })
  );
  workerInstance = new Worker(workerBlobUrl);
  return workerInstance;
}

/**
 * 在独立 Worker 线程中按需懒加载 Pyodide（需联网访问 CDN）并运行 Python：
 * - 用户代码与主页面完全隔离，无法触达 window / Storage
 * - 加载 25s / 执行 15s 超时后 terminate 强停，死循环不会卡死页签
 */
export async function runPythonInSandbox(
  code: string,
  onStatus?: (status: PythonRunnerStatus) => void
): Promise<PythonExecutionResult> {
  if (typeof window === "undefined" || typeof Worker === "undefined") {
    return {
      ok: false,
      stdout: "",
      stderr: "",
      error: "Python WASM 仅支持在浏览器环境运行。",
      elapsedMs: 0,
    };
  }

  const trimmed = code.trim();
  if (!trimmed) {
    return {
      ok: false,
      stdout: "",
      stderr: "",
      error: "请先输入 Python 代码后再点击运行。",
      elapsedMs: 0,
    };
  }

  if (runInFlight) {
    return {
      ok: false,
      stdout: "",
      stderr: "",
      error: "上一次 Python 运行尚未结束，请稍候。",
      elapsedMs: 0,
    };
  }

  const startedAt = performance.now();
  runInFlight = true;

  return new Promise<PythonExecutionResult>((resolve) => {
    const worker = ensureWorker();
    const runId = `pyrun-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    let settled = false;

    const finish = (result: PythonExecutionResult, nextStatus: PythonRunnerStatus) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      worker.onmessage = null;
      worker.onerror = null;
      runInFlight = false;
      onStatus?.(nextStatus);
      resolve(result);
    };

    const fail = (message: string, timedOut = false) => {
      disposeWorker();
      finish(
        {
          ok: false,
          stdout: "",
          stderr: "",
          error: message,
          elapsedMs: Number((performance.now() - startedAt).toFixed(1)),
          ...(timedOut ? { timedOut: true } : {}),
        },
        "idle"
      );
    };

    const timer = window.setTimeout(() => {
      fail(
        runtimeReady
          ? `Python 执行超时（>${EXEC_TIMEOUT_MS}ms），可能存在死循环，沙盒已强制中止；下次运行将重新加载运行时。`
          : "加载 Pyodide WASM 运行时超时，请检查网络连接或改用「把代码发给导师推演」。",
        true
      );
    }, runtimeReady ? EXEC_TIMEOUT_MS : LOAD_TIMEOUT_MS);

    worker.onmessage = (event: MessageEvent) => {
      const data = event.data as
        | { type: "status"; status: PythonRunnerStatus }
        | { type: "result"; runId: string } & PythonWorkerResult;
      if (!data) return;

      if (data.type === "status") {
        if (data.status === "running") runtimeReady = true;
        onStatus?.(data.status);
        return;
      }

      if (data.type === "result" && data.runId === runId) {
        finish(
          {
            ok: Boolean(data.ok),
            stdout: typeof data.stdout === "string" ? data.stdout : "",
            stderr: typeof data.stderr === "string" ? data.stderr : "",
            error: data.ok ? undefined : data.error || data.stderr || "Python 运行报错",
            elapsedMs: Number((performance.now() - startedAt).toFixed(1)),
          },
          data.ok || runtimeReady ? "ready" : "idle"
        );
      }
    };

    worker.onerror = (event: ErrorEvent) => {
      fail(event.message || "Python 沙盒 Worker 启动失败。");
    };

    worker.postMessage({ runId, code: trimmed });
  });
}