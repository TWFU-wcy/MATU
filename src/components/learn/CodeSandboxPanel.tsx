"use client";

import { useEffect, useMemo, useState } from "react";
import CodeMirror, { EditorView, type Extension } from "@uiw/react-codemirror";
import { cpp } from "@codemirror/lang-cpp";
import { go } from "@codemirror/lang-go";
import { java } from "@codemirror/lang-java";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { rust } from "@codemirror/lang-rust";
import { sql } from "@codemirror/lang-sql";
import {
  AlertCircle,
  CheckCircle2,
  Code2,
  Loader2,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Table2,
  Terminal,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { runJsInSandbox, type JsExecutionResult } from "@/lib/sandbox/js-runner";
import {
  runPythonInSandbox,
  type PythonExecutionResult,
  type PythonRunnerStatus,
} from "@/lib/sandbox/python-runner";
import {
  formatSqlResultForTutor,
  runSqlInSandbox,
  type SqlExecutionResult,
} from "@/lib/sandbox/sql-runner";
import {
  getSqlSandboxPreset,
  resolveRunnableSqlStarter,
} from "@/lib/sql-sandbox-presets";
import { useLearnState } from "@/lib/state/hooks";
import type { CodeSandboxPayload, SandboxMode } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface SendCodeToTutorPayload {
  draftPrompt: string;
  codeContext: CodeSandboxPayload;
  sendImmediately: boolean;
}

const SANDBOX_BADGE: Record<
  SandboxMode,
  { label: string; tone: "success" | "info" | "warning" }
> = {
  sql: { label: "SQLite WASM 本地实时运行", tone: "success" },
  python: { label: "Python WASM 本地运行", tone: "info" },
  js: { label: "JS 沙盒隔离运行", tone: "info" },
  "ai-dry-run": { label: "AI 沙盒推演模式", tone: "warning" },
};

const CODE_EDITOR_TYPOGRAPHY = EditorView.theme({
  "&": {
    fontSize: "15px",
  },
  ".cm-content": {
    lineHeight: "1.65",
    padding: "8px 0",
  },
  ".cm-gutters": {
    fontSize: "13.5px",
    lineHeight: "1.65",
  },
});

function getCodeMirrorExtensions(language: string, mode: SandboxMode): Extension[] {
  const lang = language.toLowerCase();
  const langExt: Extension =
    mode === "sql" || lang === "sql" || lang === "sqlite" || lang === "postgresql"
      ? sql()
      : mode === "python" || lang === "python" || lang === "py"
        ? python()
        : mode === "js" || lang === "javascript" || lang === "js"
          ? javascript()
          : lang === "typescript" || lang === "ts" || lang === "tsx"
            ? javascript({ typescript: true, jsx: lang === "tsx" })
            : lang === "go" || lang === "golang"
              ? go()
              : lang === "java"
                ? java()
                : lang === "cpp" || lang === "c++" || lang === "c"
                  ? cpp()
                  : lang === "rust" || lang === "rs"
                    ? rust()
                    : javascript();
  return [EditorView.lineWrapping, CODE_EDITOR_TYPOGRAPHY, langExt];
}

function getFallbackStarterCode(
  mode: SandboxMode,
  language: string,
  nodeCode: string,
  nodeTitle: string
): string {
  if (mode === "sql") {
    return getSqlSandboxPreset(nodeCode).starterSql;
  }
  if (mode === "python") {
    return `# ${nodeCode} ${nodeTitle} — Python 实时沙盒\ndef solve():\n    items = [1, 2, 3]\n    print("输出:", items)\n\nsolve()\n`;
  }
  if (mode === "js") {
    return `// ${nodeCode} ${nodeTitle} — JS 隔离沙盒\nconsole.log("开始验证:", "${nodeCode}");\n`;
  }
  return `// ${nodeCode} ${nodeTitle}（${language}）\n// 写下你的代码片段，点击下方按钮请 AI 导师逐行推演运行结果与边界隐患\n`;
}

export function CodeSandboxPanel({
  onSendCodeToTutor,
  className,
}: {
  onSendCodeToTutor: (payload: SendCodeToTutorPayload) => void;
  className?: string;
}) {
  const {
    activeNodeCode,
    nodes,
    sandboxMode,
    sandboxLanguage,
    starterCodeByNode,
    activeRequest,
  } = useLearnState();

  const currentNode = nodes.find((n) => n.code === activeNodeCode);
  const sqlPreset = sandboxMode === "sql" ? getSqlSandboxPreset(activeNodeCode) : null;

  const initialTemplate = useMemo(() => {
    const dynamicStarter = starterCodeByNode[activeNodeCode]?.trim();
    if (sandboxMode === "sql" && sqlPreset) {
      return resolveRunnableSqlStarter(dynamicStarter, sqlPreset);
    }
    if (dynamicStarter) return dynamicStarter;
    return getFallbackStarterCode(
      sandboxMode,
      sandboxLanguage,
      activeNodeCode,
      currentNode?.title ?? activeNodeCode
    );
  }, [activeNodeCode, currentNode?.title, sandboxLanguage, sandboxMode, sqlPreset, starterCodeByNode]);

  const [codeByNode, setCodeByNode] = useState<Record<string, string>>({});
  const [isDarkTheme, setIsDarkTheme] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [pyStatus, setPyStatus] = useState<PythonRunnerStatus>("idle");
  const scopeKey = `${activeNodeCode}:${sandboxMode}`;
  const [runOutput, setRunOutput] = useState<{
    scopeKey: string;
    sql?: SqlExecutionResult;
    js?: JsExecutionResult;
    py?: PythonExecutionResult;
  } | null>(null);

  const sqlResult = runOutput?.scopeKey === scopeKey ? (runOutput.sql ?? null) : null;
  const jsResult = runOutput?.scopeKey === scopeKey ? (runOutput.js ?? null) : null;
  const pyResult = runOutput?.scopeKey === scopeKey ? (runOutput.py ?? null) : null;

  const code = codeByNode[activeNodeCode] ?? initialTemplate;
  const setCode = (next: string) => {
    setCodeByNode((prev) => ({ ...prev, [activeNodeCode]: next }));
  };

  // Follow MATU data-theme="dark" / light mode automatically
  useEffect(() => {
    const syncTheme = () => {
      setIsDarkTheme(document.documentElement.getAttribute("data-theme") === "dark");
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  const extensions = useMemo(
    () => getCodeMirrorExtensions(sandboxLanguage, sandboxMode),
    [sandboxLanguage, sandboxMode]
  );

  const badge = SANDBOX_BADGE[sandboxMode];

  const handleReset = () => {
    setCode(initialTemplate);
    setRunOutput(null);
  };

  const handleRun = async () => {
    if (isRunning) return;
    if (sandboxMode === "ai-dry-run") {
      handleDispatchToTutor(true);
      return;
    }

    setIsRunning(true);
    try {
      if (sandboxMode === "sql") {
        const res = await runSqlInSandbox({
          setupSql: sqlPreset?.setupSql ?? "",
          userSql: code,
        });
        setRunOutput({ scopeKey, sql: res });
      } else if (sandboxMode === "js") {
        const res = await runJsInSandbox(code, 2_000);
        setRunOutput({ scopeKey, js: res });
      } else if (sandboxMode === "python") {
        const res = await runPythonInSandbox(code, setPyStatus);
        setRunOutput({ scopeKey, py: res });
      }
    } finally {
      setIsRunning(false);
    }
  };

  const buildTutorPayload = (): { draftPrompt: string; codeContext: CodeSandboxPayload } => {
    const trimmedCode = code.trim();
    const langTag = sandboxLanguage || sandboxMode;
    let output: string | undefined;
    let error: string | undefined;

    if (sandboxMode === "sql" && sqlResult) {
      const formatted = formatSqlResultForTutor(sqlResult);
      output = formatted.output;
      error = formatted.error;
    } else if (sandboxMode === "js" && jsResult) {
      if (jsResult.ok) {
        const lines = [...jsResult.logs];
        if (jsResult.returnValue !== undefined) {
          lines.push(`=> ${jsResult.returnValue}`);
        }
        output = lines.length > 0 ? lines.join("\n") : "执行成功（无 console 输出）";
      } else {
        error = jsResult.error ?? "JS 运行异常";
      }
    } else if (sandboxMode === "python" && pyResult) {
      if (pyResult.ok) {
        output = pyResult.stdout.trim() || "执行成功（无 stdout 输出）";
      } else {
        error = pyResult.error ?? "Python 运行异常";
      }
    }

    const parts: string[] = [];
    if (sandboxMode === "ai-dry-run") {
      parts.push(`这是我在代码台写的 ${langTag} 代码，请帮我逐行推演运行结果并指出潜在边界问题（先追问引导，不要直接贴完整答案）：`);
    } else if (error) {
      parts.push("我在实时代码台运行了下面这段代码并遇到报错，请帮我定位思路盲区：");
    } else if (output) {
      parts.push("我在实时代码台运行了下面这段代码并得到了实际结果，请帮我检验思路是否完整：");
    } else {
      parts.push("这是我在代码台写的代码草稿，请帮我做苏格拉底式点评与边界检查：");
    }

    parts.push(`\`\`\`${langTag}\n${trimmedCode}\n\`\`\``);
    if (output) {
      parts.push(`实际运行输出：\n${output}`);
    }
    if (error) {
      parts.push(`运行报错：\n${error}`);
    }

    return {
      draftPrompt: parts.join("\n\n"),
      codeContext: {
        language: langTag,
        code: trimmedCode,
        output,
        error,
      },
    };
  };

  const handleDispatchToTutor = (sendImmediately: boolean) => {
    if (!code.trim()) return;
    const payload = buildTutorPayload();
    onSendCodeToTutor({ ...payload, sendImmediately });
  };

  return (
    <section
      aria-label="实时代码练手台"
      className={cn(
        "matu-glass-strong flex h-full min-h-0 flex-col overflow-hidden rounded-panel border border-line/90 shadow-card",
        className
      )}
    >
      {/* 顶部模式徽标与运行控制栏 */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Code2 aria-hidden="true" className="size-4 shrink-0 text-brand-ink" />
          <h2 className="whitespace-nowrap text-sm font-semibold text-ink">实时代码台</h2>
          <Badge tone={badge.tone}>{badge.label}</Badge>
          <span className="font-mono text-[11px] uppercase text-ink-subtle">{sandboxLanguage}</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleReset}
            disabled={isRunning}
            className={buttonClass({ variant: "ghost", size: "sm", className: "whitespace-nowrap" })}
          >
            <RotateCcw aria-hidden="true" className="size-3.5" />
            重置模板
          </button>
          <button
            type="button"
            onClick={() => void handleRun()}
            disabled={isRunning || !code.trim() || (sandboxMode === "ai-dry-run" && Boolean(activeRequest))}
            className={buttonClass({ size: "sm", className: "whitespace-nowrap" })}
          >
            {isRunning ? (
              <>
                <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
                {sandboxMode === "python" && pyStatus === "loading_runtime"
                  ? "加载 Pyodide..."
                  : "运行中..."}
              </>
            ) : sandboxMode === "ai-dry-run" ? (
              <>
                <Sparkles aria-hidden="true" className="size-3.5" />
                AI 推演运行
              </>
            ) : (
              <>
                <Play aria-hidden="true" className="size-3.5" />
                运行代码
              </>
            )}
          </button>
        </div>
      </div>

      {/* SQL 预设表结构提示条 */}
      {sqlPreset && (
        <div className="shrink-0 border-b border-line bg-surface-muted/60 px-4 py-2 text-xs break-words text-ink-muted">
          <span className="font-semibold text-ink">当前内存表：</span>
          <span className="font-mono text-[11px]">{sqlPreset.tableSummary}</span>
        </div>
      )}

      {/* CodeMirror 6 编辑器 */}
      <div className="min-h-[10rem] flex-1 overflow-auto border-b border-line bg-canvas text-[15px]">
        <CodeMirror
          value={code}
          height="100%"
          minHeight="176px"
          theme={isDarkTheme ? "dark" : "light"}
          extensions={extensions}
          onChange={(val) => setCode(val)}
          basicSetup={{
            lineNumbers: true,
            highlightActiveLineGutter: true,
            foldGutter: false,
            dropCursor: false,
            autocompletion: true,
            bracketMatching: true,
            indentOnInput: true,
          }}
        />
      </div>

      {/* 表格 / 终端双态输出区 */}
      <div className="slim-scroll max-h-56 min-h-[7.5rem] shrink-0 overflow-auto bg-surface-sunken/40 p-3.5">
        {sandboxMode === "sql" && sqlResult && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                {sqlResult.ok ? (
                  <>
                    <Table2 aria-hidden="true" className="size-3.5 text-success" />
                    <span>查询结果（{sqlResult.rowCount} 行）</span>
                  </>
                ) : (
                  <>
                    <AlertCircle aria-hidden="true" className="size-3.5 text-danger" />
                    <span className="text-danger">SQL 执行报错</span>
                  </>
                )}
              </span>
              <span className="num font-mono text-[11px] text-ink-subtle">
                {sqlResult.elapsedMs} ms
              </span>
            </div>

            {!sqlResult.ok && (
              <pre className="whitespace-pre-wrap rounded-control border border-danger-line bg-danger-soft px-3 py-2 font-mono text-xs text-danger">
                {sqlResult.error}
              </pre>
            )}

            {sqlResult.ok && sqlResult.columns.length > 0 && (
              <div className="overflow-x-auto rounded-control border border-line bg-surface">
                <table className="w-full border-collapse text-left font-mono text-xs">
                  <thead>
                    <tr className="border-b border-line bg-surface-muted/80">
                      {sqlResult.columns.map((col, idx) => (
                        <th key={`${col}-${idx}`} className="px-2.5 py-1.5 font-semibold text-ink">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {sqlResult.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-surface-muted/40">
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-2.5 py-1.5 text-ink">
                            {cell === null ? (
                              <span className="rounded-chip border border-warning-line bg-warning-soft px-1.5 py-0.5 text-[10px] font-semibold text-warning">
                                NULL
                              </span>
                            ) : cell === "" ? (
                              <span className="text-ink-subtle">&apos;&apos;</span>
                            ) : (
                              String(cell)
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {sqlResult.ok && sqlResult.columns.length === 0 && (
              <p className="rounded-control border border-success-line bg-success-soft px-3 py-2 text-xs text-success">
                {sqlResult.notice}
              </p>
            )}
          </div>
        )}

        {sandboxMode === "js" && jsResult && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <Terminal aria-hidden="true" className="size-3.5 text-brand-ink" />
                {jsResult.ok ? "JS 隔离沙盒输出" : "JS 执行异常"}
              </span>
              <span className="num font-mono text-[11px] text-ink-subtle">
                {jsResult.elapsedMs} ms
              </span>
            </div>
            <pre className="whitespace-pre-wrap rounded-control border border-code-line bg-code px-3 py-2.5 font-mono text-xs leading-relaxed text-code-ink">
              {jsResult.logs.length > 0 ? `${jsResult.logs.join("\n")}\n` : ""}
              {jsResult.returnValue !== undefined ? `=> ${jsResult.returnValue}\n` : ""}
              {jsResult.error ? `[Error] ${jsResult.error}` : jsResult.logs.length === 0 && jsResult.returnValue === undefined ? "(执行成功，无输出)" : ""}
            </pre>
          </div>
        )}

        {sandboxMode === "python" && pyResult && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <Terminal aria-hidden="true" className="size-3.5 text-brand-ink" />
                {pyResult.ok ? "Python WASM 终端输出" : "Python Traceback"}
              </span>
              <span className="num font-mono text-[11px] text-ink-subtle">
                {pyResult.elapsedMs} ms
              </span>
            </div>
            <pre className="whitespace-pre-wrap rounded-control border border-code-line bg-code px-3 py-2.5 font-mono text-xs leading-relaxed text-code-ink">
              {pyResult.stdout}
              {pyResult.error ? `\n${pyResult.error}` : !pyResult.stdout ? "(执行成功，无 stdout 输出)" : ""}
            </pre>
          </div>
        )}

        {sandboxMode === "python" && isRunning && pyStatus === "loading_runtime" && (
          <div className="flex items-center gap-2 rounded-control border border-info-line bg-info-soft px-3 py-2.5 text-xs text-info">
            <Loader2 aria-hidden="true" className="size-4 shrink-0 animate-spin" />
            <span>首次使用 Python 真跑沙盒：正在按需懒加载 Pyodide WASM 运行时，加载完成后自动执行...</span>
          </div>
        )}

        {!sqlResult && !jsResult && !pyResult && !(sandboxMode === "python" && isRunning) && (
          <div className="flex items-start gap-2.5 text-xs leading-relaxed text-ink-muted">
            <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand-ink" />
            <div>
              {sandboxMode === "sql" && (
                <p>
                  点击右上角 <strong>运行代码</strong> 在浏览器 SQLite WASM 中毫秒级验证查询，结果会显式高亮 <code className="rounded bg-warning-soft px-1 font-mono text-warning">NULL</code>；验证后可一键发给导师追问。
                </p>
              )}
              {sandboxMode === "js" && (
                <p>
                  代码在隔离的 <code className="font-mono">iframe sandbox</code> 中运行（2 秒超时强停保护），点击 <strong>运行代码</strong> 查看 <code className="font-mono">console.log</code> 与异常堆栈。
                </p>
              )}
              {sandboxMode === "python" && (
                <p>
                  点击 <strong>运行代码</strong> 按需加载 Pyodide WASM 真实执行 Python，捕获完整 <code className="font-mono">stdout</code> 与 Traceback。
                </p>
              )}
              {sandboxMode === "ai-dry-run" && (
                <p>
                  当前领域采用 <strong>代码编辑 + AI 导师逐行推演模式</strong>：写好代码片段后点击下方按钮，AI 导师会模拟逐行执行状态并针对潜在 Bug 发起苏格拉底追问。
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 底部苏格拉底联动栏：主按钮靠左并预留右下角安全边距，避开平台右下角浮标 */}
      <div className="flex shrink-0 flex-wrap items-center justify-start gap-2.5 border-t border-line bg-surface/95 px-4 pt-2.5 pb-14 lg:pb-3 lg:pr-36">
        <button
          type="button"
          disabled={!code.trim() || Boolean(activeRequest)}
          onClick={() => handleDispatchToTutor(true)}
          className={buttonClass({ size: "sm", className: "whitespace-nowrap" })}
        >
          <Send aria-hidden="true" className="size-3.5" />
          {sandboxMode === "ai-dry-run" ? "请导师推演并追问" : "把代码和运行结果发给导师"}
        </button>
        <button
          type="button"
          disabled={!code.trim()}
          onClick={() => handleDispatchToTutor(false)}
          className={buttonClass({ variant: "secondary", size: "sm", className: "whitespace-nowrap" })}
        >
          填入对话输入框
        </button>
      </div>
    </section>
  );
}
