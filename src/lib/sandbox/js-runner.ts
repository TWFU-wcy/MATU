export interface JsExecutionResult {
  ok: boolean;
  logs: string[];
  returnValue?: string;
  error?: string;
  elapsedMs: number;
  timedOut?: boolean;
}

const DEFAULT_TIMEOUT_MS = 2_000;

const WORKER_SOURCE = `
self.onmessage = async (event) => {
  const { runId, code } = event.data || {};
  const logs = [];
  const formatVal = (v) => {
    if (typeof v === "string") return v;
    if (v === undefined) return "undefined";
    if (v === null) return "null";
    try { return JSON.stringify(v); } catch { return String(v); }
  };
  const pushLog = (prefix, args) => {
    if (logs.length >= 100) return;
    const text = Array.from(args).map(formatVal).join(" ");
    logs.push(prefix ? prefix + " " + text : text);
  };
  console.log = (...a) => pushLog("", a);
  console.info = (...a) => pushLog("[info]", a);
  console.warn = (...a) => pushLog("[warn]", a);
  console.error = (...a) => pushLog("[error]", a);

  let finished = false;
  const done = (payload) => {
    if (finished) return;
    finished = true;
    self.postMessage({ runId, logs, ...payload });
  };

  self.addEventListener("error", (ev) => {
    done({ ok: false, error: ev.message || String(ev.error || "Runtime Error") });
  });
  self.addEventListener("unhandledrejection", (ev) => {
    done({ ok: false, error: "UnhandledPromiseRejection: " + formatVal(ev.reason) });
  });

  try {
    const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
    const fn = new AsyncFunction(code);
    const ret = await fn();
    // 等一个宏任务节拍，让 setTimeout(..., 0) 与微任务先落地
    await new Promise((r) => setTimeout(r, 40));
    done({ ok: true, returnValue: ret === undefined ? undefined : formatVal(ret) });
  } catch (err) {
    done({
      ok: false,
      error: err && err.stack ? String(err.stack).split("\\n").slice(0, 4).join("\\n") : String(err),
    });
  }
};
`;

const DOM_REFERENCE_PATTERN = /\b(document|window|navigator|localStorage|sessionStorage|alert|prompt)\b/;

/**
 * 基于独立 Worker 线程 + 2s 超时 terminate 的 JS 运行器：
 * - Worker 无 DOM / Cookie / Storage 访问面，天然隔离主页面
 * - 同步死循环也能被主线程定时器准时强停（terminate 立即回收线程）
 */
export function runJsInSandbox(
  code: string,
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<JsExecutionResult> {
  if (typeof window === "undefined" || typeof Worker === "undefined") {
    return Promise.resolve({
      ok: false,
      logs: [],
      error: "JS 沙盒仅可在浏览器环境中运行。",
      elapsedMs: 0,
    });
  }

  const trimmed = code.trim();
  if (!trimmed) {
    return Promise.resolve({
      ok: false,
      logs: [],
      error: "请先输入 JavaScript 代码后再点击运行。",
      elapsedMs: 0,
    });
  }

  const startedAt = performance.now();
  const runId = `jsrun-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return new Promise<JsExecutionResult>((resolve) => {
    const blobUrl = URL.createObjectURL(
      new Blob([WORKER_SOURCE], { type: "text/javascript" })
    );
    const worker = new Worker(blobUrl);
    let settled = false;

    const cleanup = () => {
      window.clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(blobUrl);
    };

    const finish = (result: JsExecutionResult) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(result);
    };

    const timer = window.setTimeout(() => {
      finish({
        ok: false,
        logs: [],
        timedOut: true,
        elapsedMs: Number((performance.now() - startedAt).toFixed(1)),
        error: `执行超时（>${timeoutMs}ms），可能存在死循环或未结束的阻塞逻辑，沙盒已强制中止。`,
      });
    }, timeoutMs);

    worker.onmessage = (event: MessageEvent) => {
      const data = event.data as {
        runId?: string;
        ok?: boolean;
        logs?: string[];
        returnValue?: string;
        error?: string;
      } | null;
      if (!data || data.runId !== runId) return;

      let error = data.error;
      if (!data.ok && error && DOM_REFERENCE_PATTERN.test(error)) {
        error += "\n提示：JS 沙盒是纯逻辑运行环境（不含页面 DOM）。涉及 document / window 的代码可点击「把代码和运行结果发给导师」做推演分析。";
      }

      finish({
        ok: Boolean(data.ok),
        logs: Array.isArray(data.logs) ? data.logs.slice(0, 100) : [],
        returnValue: data.returnValue,
        error,
        elapsedMs: Number((performance.now() - startedAt).toFixed(1)),
      });
    };

    worker.onerror = (event: ErrorEvent) => {
      finish({
        ok: false,
        logs: [],
        error: event.message || "JS 沙盒 Worker 启动失败。",
        elapsedMs: Number((performance.now() - startedAt).toFixed(1)),
      });
    };

    worker.postMessage({ runId, code: trimmed });
  });
}