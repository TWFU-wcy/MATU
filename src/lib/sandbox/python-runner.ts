export interface PythonExecutionResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  error?: string;
  elapsedMs: number;
}

export type PythonRunnerStatus = "idle" | "loading_runtime" | "running" | "ready";

interface PyodideLike {
  runPythonAsync: (code: string) => Promise<unknown>;
  globals: {
    set: (key: string, value: unknown) => void;
    delete: (key: string) => void;
  };
}

declare global {
  interface Window {
    loadPyodide?: (config?: { indexURL?: string }) => Promise<PyodideLike>;
  }
}

const PYODIDE_INDEX_URL = "https://cdn.jsdelivr.net/pyodide/v0.27.5/full/";
const PYODIDE_SCRIPT_URL = `${PYODIDE_INDEX_URL}pyodide.js`;

let pyodideInstancePromise: Promise<PyodideLike> | null = null;

function loadPyodideScript(timeoutMs = 25_000): Promise<void> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return Promise.reject(new Error("Python WASM 仅支持在浏览器环境运行。"));
  }
  if (typeof window.loadPyodide === "function") {
    return Promise.resolve();
  }

  return new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${PYODIDE_SCRIPT_URL}"]`
    );
    const timer = window.setTimeout(() => {
      reject(new Error("加载 Pyodide WASM 运行时超时，请检查网络连接或改用「把代码发给导师推演」。"));
    }, timeoutMs);

    const onReady = () => {
      window.clearTimeout(timer);
      if (typeof window.loadPyodide === "function") {
        resolve();
      } else {
        reject(new Error("Pyodide 脚本加载完成但未暴露 loadPyodide 接口。"));
      }
    };

    const onFail = () => {
      window.clearTimeout(timer);
      reject(new Error("无法加载 Pyodide WASM 运行时，可能受当前网络限制；可直接点击「把代码和问题发给导师」。"));
    };

    if (existing) {
      existing.addEventListener("load", onReady, { once: true });
      existing.addEventListener("error", onFail, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = PYODIDE_SCRIPT_URL;
    script.async = true;
    script.onload = onReady;
    script.onerror = onFail;
    document.head.appendChild(script);
  });
}

async function getPyodide(onStatus?: (status: PythonRunnerStatus) => void): Promise<PyodideLike> {
  if (!pyodideInstancePromise) {
    onStatus?.("loading_runtime");
    pyodideInstancePromise = (async () => {
      await loadPyodideScript();
      const loader = window.loadPyodide;
      if (!loader) {
        throw new Error("Pyodide 初始化失败。");
      }
      return loader({ indexURL: PYODIDE_INDEX_URL });
    })();
  }

  try {
    const py = await pyodideInstancePromise;
    onStatus?.("ready");
    return py;
  } catch (err) {
    pyodideInstancePromise = null;
    throw err;
  }
}

/**
 * 按需懒加载 Pyodide WASM 运行 Python 代码，捕获 stdout 与 Traceback。
 */
export async function runPythonInSandbox(
  code: string,
  onStatus?: (status: PythonRunnerStatus) => void
): Promise<PythonExecutionResult> {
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

  const startedAt = performance.now();
  try {
    const py = await getPyodide(onStatus);
    onStatus?.("running");

    py.globals.set("__matu_user_code", trimmed);
    const rawResult = await py.runPythonAsync(`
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
`);
    py.globals.delete("__matu_user_code");

    const parsed = JSON.parse(String(rawResult)) as {
      ok: boolean;
      stdout: string;
      stderr: string;
      error: string;
    };
    const elapsedMs = Number((performance.now() - startedAt).toFixed(1));
    onStatus?.("ready");

    return {
      ok: parsed.ok,
      stdout: parsed.stdout,
      stderr: parsed.stderr,
      error: parsed.ok ? undefined : parsed.error || parsed.stderr || "Python 运行报错",
      elapsedMs,
    };
  } catch (err) {
    onStatus?.("idle");
    return {
      ok: false,
      stdout: "",
      stderr: "",
      error: err instanceof Error ? err.message : String(err),
      elapsedMs: Number((performance.now() - startedAt).toFixed(1)),
    };
  }
}
