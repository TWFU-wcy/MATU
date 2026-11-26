export interface JsExecutionResult {
  ok: boolean;
  logs: string[];
  returnValue?: string;
  error?: string;
  elapsedMs: number;
  timedOut?: boolean;
}

const DEFAULT_TIMEOUT_MS = 2_000;

/**
 * 基于浏览器隔离 <iframe sandbox="allow-scripts"> + postMessage + 2s 超时强停的 JS 运行器：
 * - 不开启 allow-same-origin，隔离主页面 DOM / Cookie / Storage
 * - 捕获 console.log/warn/error、同步/异步异常与最终表达式结果
 */
export function runJsInSandbox(
  code: string,
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<JsExecutionResult> {
  if (typeof window === "undefined" || typeof document === "undefined") {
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
    const iframe = document.createElement("iframe");
    iframe.setAttribute("sandbox", "allow-scripts");
    iframe.style.display = "none";
    iframe.setAttribute("aria-hidden", "true");

    let settled = false;

    const cleanup = () => {
      window.removeEventListener("message", onMessage);
      window.clearTimeout(timer);
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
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

    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframe.contentWindow) return;
      const data = event.data as {
        runId?: string;
        ok?: boolean;
        logs?: string[];
        returnValue?: string;
        error?: string;
      } | null;
      if (!data || data.runId !== runId) return;

      finish({
        ok: Boolean(data.ok),
        logs: Array.isArray(data.logs) ? data.logs.slice(0, 100) : [],
        returnValue: data.returnValue,
        error: data.error,
        elapsedMs: Number((performance.now() - startedAt).toFixed(1)),
      });
    };

    window.addEventListener("message", onMessage);

    const encodedCode = JSON.stringify(trimmed);
    const encodedRunId = JSON.stringify(runId);

    iframe.srcdoc = `<!doctype html>
<html>
<head><meta charset="utf-8"></head>
<body>
<script>
(async () => {
  const runId = ${encodedRunId};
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
    parent.postMessage({ runId, logs, ...payload }, "*");
  };

  window.addEventListener("error", (ev) => {
    done({ ok: false, error: ev.message || String(ev.error || "Runtime Error") });
  });
  window.addEventListener("unhandledrejection", (ev) => {
    done({ ok: false, error: "UnhandledPromiseRejection: " + formatVal(ev.reason) });
  });

  try {
    const userSource = ${encodedCode};
    const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
    const fn = new AsyncFunction(userSource);
    const ret = await fn();
    // Wait a tiny macrotask tick so setTimeout(..., 0) & microtasks flush cleanly
    await new Promise((r) => setTimeout(r, 40));
    done({
      ok: true,
      returnValue: ret === undefined ? undefined : formatVal(ret),
    });
  } catch (err) {
    done({
      ok: false,
      error: err && err.stack ? String(err.stack).split("\\n").slice(0, 4).join("\\n") : String(err),
    });
  }
})();
</script>
</body>
</html>`;

    document.body.appendChild(iframe);
  });
}
