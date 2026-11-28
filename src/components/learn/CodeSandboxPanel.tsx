"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
  ChevronDown,
  Code2,
  Loader2,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Table2,
  Terminal,
  Undo2,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { T } from "@/components/ui/T";
import { buttonClass } from "@/components/ui/Button";
import { QuestionText } from "@/components/ui/QuestionText";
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
  localizeSqlStarterSql,
  localizeSqlTableSummary,
  resolveRunnableSqlStarter,
} from "@/lib/sql-sandbox-presets";
import { localizeNodeTitle } from "@/lib/curriculum-en";
import { useLocale } from "@/lib/i18n/locale";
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
  { labelZh: string; labelEn: string; tone: "success" | "info" | "warning" }
> = {
  sql: { labelZh: "SQLite 真跑", labelEn: "Real SQLite", tone: "success" },
  python: { labelZh: "Python 真跑", labelEn: "Real Python", tone: "info" },
  js: { labelZh: "JS 沙盒真跑", labelEn: "Real JS sandbox", tone: "info" },
  "ai-dry-run": { labelZh: "AI 推演模式", labelEn: "AI reasoning mode", tone: "warning" },
};

const CODE_EDITOR_THEME = EditorView.theme({
  "&": {
    fontSize: "14.5px",
    height: "100%",
    minHeight: "176px",
    backgroundColor: "transparent",
  },
  ".cm-scroller": {
    overflow: "auto",
    minHeight: "100%",
  },
  ".cm-content": {
    lineHeight: "1.65",
    padding: "10px 0",
  },
  ".cm-gutters": {
    fontSize: "13px",
    lineHeight: "1.65",
    backgroundColor: "transparent",
    borderRight: "1px solid var(--matu-line)",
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
  return [EditorView.lineWrapping, CODE_EDITOR_THEME, langExt];
}

function getFallbackStarterCode(
  mode: SandboxMode,
  language: string,
  nodeCode: string,
  nodeTitle: string,
  en: boolean
): string {
  if (mode === "sql") {
    return localizeSqlStarterSql(getSqlSandboxPreset(nodeCode).starterSql, nodeCode, en);
  }
  if (mode === "python") {
    return en
      ? `# ${nodeCode} ${nodeTitle} — live Python sandbox\ndef solve():\n    items = [1, 2, 3]\n    print("output:", items)\n\nsolve()\n`
      : `# ${nodeCode} ${nodeTitle} — Python 实时沙盒\ndef solve():\n    items = [1, 2, 3]\n    print("输出:", items)\n\nsolve()\n`;
  }
  if (mode === "js") {
    return en
      ? `// ${nodeCode} ${nodeTitle} — isolated JS sandbox\nconsole.log("check:", "${nodeCode}");\n`
      : `// ${nodeCode} ${nodeTitle} — JS 隔离沙盒\nconsole.log("开始验证:", "${nodeCode}");\n`;
  }
  return en
    ? `// ${nodeCode} ${nodeTitle} (${language})\n// Write a snippet, then ask the AI tutor to reason through the result and boundary risks\n`
    : `// ${nodeCode} ${nodeTitle}（${language}）\n// 写下你的代码片段，点击下方按钮请 AI 导师逐行推演运行结果与边界隐患\n`;
}

export function CodeSandboxPanel({
  onSendCodeToTutor,
  currentQuestionPrompt,
  className,
}: {
  onSendCodeToTutor: (payload: SendCodeToTutorPayload) => void;
  currentQuestionPrompt?: string;
  className?: string;
}) {
  const {
    track,
    activeNodeCode,
    nodes,
    sandboxMode,
    sandboxLanguage,
    starterCodeByNode,
    activeRequest,
  } = useLearnState();
  const locale = useLocale();
  const en = locale === "en";
  const tx = (zh: string, enText: string) => (en ? enText : zh);

  const storageKey = `matu.sandbox.code.v1:${track.slug || "default"}`;
  const currentNode = nodes.find((n) => n.code === activeNodeCode);
  const sqlPreset = sandboxMode === "sql" ? getSqlSandboxPreset(activeNodeCode) : null;

  const initialTemplate = useMemo(() => {
    const dynamicStarter = starterCodeByNode[activeNodeCode]?.trim();
    if (sandboxMode === "sql" && sqlPreset) {
      return localizeSqlStarterSql(
        resolveRunnableSqlStarter(dynamicStarter, sqlPreset),
        activeNodeCode,
        en
      );
    }
    if (dynamicStarter) return dynamicStarter;
    return getFallbackStarterCode(
      sandboxMode,
      sandboxLanguage,
      activeNodeCode,
      localizeNodeTitle(activeNodeCode, currentNode?.title ?? activeNodeCode, en),
      en
    );
  }, [activeNodeCode, currentNode?.title, en, sandboxLanguage, sandboxMode, sqlPreset, starterCodeByNode]);

  const [codeByNode, setCodeByNode] = useState<Record<string, string>>({});
  const [isDarkTheme, setIsDarkTheme] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [pyStatus, setPyStatus] = useState<PythonRunnerStatus>("idle");
  const [mobileStemOpen, setMobileStemOpen] = useState(false);
  const [undoSnapshot, setUndoSnapshot] = useState<{
    nodeCode: string;
    previousCode: string;
  } | null>(null);
  const undoTimerRef = useRef<number | null>(null);
  const codeRestoredForKeyRef = useRef<string | null>(null);
  const prevEnRef = useRef(en);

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

  // 从 localStorage 恢复当前路线的代码草稿
  useEffect(() => {
    codeRestoredForKeyRef.current = null;
    const rafId = window.requestAnimationFrame(() => {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw) as Record<string, string>;
          if (parsed && typeof parsed === "object") {
            setCodeByNode(parsed);
          }
        } else {
          setCodeByNode({});
        }
      } catch {
        setCodeByNode({});
      } finally {
        codeRestoredForKeyRef.current = storageKey;
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [storageKey]);

  // 节流保存当前路线的代码草稿
  useEffect(() => {
    if (codeRestoredForKeyRef.current !== storageKey) return;
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(codeByNode));
      } catch {
        /* 隐私模式忽略 */
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [codeByNode, storageKey]);

  // 切换界面语言时，若当前 SQL 代码仍是另一语言的原始模板（未编辑），同步替换注释文案
  useEffect(() => {
    const wasEn = prevEnRef.current;
    prevEnRef.current = en;
    if (wasEn === en || sandboxMode !== "sql" || !sqlPreset) return;
    setCodeByNode((prev) => {
      const current = prev[activeNodeCode];
      if (!current) return prev;
      const dynamic = starterCodeByNode[activeNodeCode]?.trim();
      const resolved = resolveRunnableSqlStarter(dynamic, sqlPreset);
      const previousTemplate = localizeSqlStarterSql(resolved, activeNodeCode, wasEn);
      if (current.trim() !== previousTemplate.trim()) return prev;
      return {
        ...prev,
        [activeNodeCode]: localizeSqlStarterSql(resolved, activeNodeCode, en),
      };
    });
  }, [activeNodeCode, en, sandboxMode, sqlPreset, starterCodeByNode]);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
      }
    };
  }, []);

  const code = codeByNode[activeNodeCode] ?? initialTemplate;
  const isDirty = code !== initialTemplate;

  const setCode = (next: string) => {
    setCodeByNode((prev) => ({ ...prev, [activeNodeCode]: next }));
  };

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
    if (!isDirty) return;
    setUndoSnapshot({ nodeCode: activeNodeCode, previousCode: code });
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
    }
    undoTimerRef.current = window.setTimeout(() => {
      setUndoSnapshot(null);
      undoTimerRef.current = null;
    }, 5000);
    setCode(initialTemplate);
    setRunOutput(null);
  };

  const handleUndoReset = () => {
    if (!undoSnapshot) return;
    setCodeByNode((prev) => ({
      ...prev,
      [undoSnapshot.nodeCode]: undoSnapshot.previousCode,
    }));
    setUndoSnapshot(null);
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
  };

  const handleRun = async () => {
    if (isRunning || !code.trim()) return;
    if (sandboxMode === "ai-dry-run") {
      if (!activeRequest) handleDispatchToTutor(true);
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
        output =
          lines.length > 0
            ? lines.join("\n")
            : tx("执行成功（无 console 输出）", "Succeeded (no console output)");
      } else {
        error = jsResult.error ?? tx("JS 运行异常", "JS execution error");
      }
    } else if (sandboxMode === "python" && pyResult) {
      if (pyResult.ok) {
        output = pyResult.stdout.trim() || tx("执行成功（无 stdout 输出）", "Succeeded (no stdout)");
      } else {
        error = pyResult.error ?? tx("Python 运行异常", "Python execution error");
      }
    }

    const parts: string[] = [];
    if (sandboxMode === "ai-dry-run") {
      parts.push(
        tx(
          `这是我在代码台写的 ${langTag} 代码，请帮我逐行推演运行结果并指出潜在边界问题（先追问引导，不要直接贴完整答案）：`,
          `This is my ${langTag} code from the code bench. Walk through the result line by line and point out boundary risks (guide with questions first, do not paste the full answer):`
        )
      );
    } else if (error) {
      parts.push(
        tx(
          "我在实时代码台运行了下面这段代码并遇到报错，请帮我定位思路盲区：",
          "I ran this in the live sandbox and hit an error. Help me locate the blind spot:"
        )
      );
    } else if (output) {
      parts.push(
        tx(
          "我在实时代码台运行了下面这段代码并得到了实际结果，请帮我检验思路是否完整：",
          "I ran this in the live sandbox and got this result. Check whether my reasoning is complete:"
        )
      );
    } else {
      parts.push(
        tx(
          "这是我在代码台写的代码草稿，请帮我做苏格拉底式点评与边界检查：",
          "This is my code draft. Give a Socratic review and boundary check:"
        )
      );
    }

    parts.push(`\`\`\`${langTag}\n${trimmedCode}\n\`\`\``);
    if (output) parts.push(tx(`实际运行输出：\n${output}`, `Actual output:\n${output}`));
    if (error) parts.push(tx(`运行报错：\n${error}`, `Error:\n${error}`));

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
      aria-label={tx("实时代码练手台", "Live code bench")}
      className={cn(
        "@container flex h-full min-h-0 min-w-0 flex-col overflow-hidden",
        className
      )}
    >
      {/* 顶部模式徽标与运行控制栏 */}
      <div className="flex shrink-0 flex-nowrap items-center justify-between gap-2 border-b border-line px-3 py-2.5 sm:px-4 lg:h-14 lg:py-0">
        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          <span
            aria-hidden="true"
            className="hidden size-8 shrink-0 items-center justify-center rounded-lg border border-brand-line bg-brand-soft text-brand-ink sm:flex"
          >
            <Code2 className="size-4" />
          </span>
          <h2 className="shrink-0 whitespace-nowrap text-[15px] font-bold tracking-tight text-ink sm:text-base">
            <T zh="代码台" en="Code bench" />
          </h2>
          <Badge tone={badge.tone} className="min-w-0 shrink whitespace-nowrap">
            <T zh={badge.labelZh} en={badge.labelEn} />
          </Badge>
          <span className="hidden font-mono text-[11px] uppercase text-ink-subtle sm:inline @max-[520px]:hidden">
            {sandboxLanguage}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          {undoSnapshot && undoSnapshot.nodeCode === activeNodeCode ? (
            <button
              type="button"
              onClick={handleUndoReset}
              className={buttonClass({
                variant: "secondary",
                size: "sm",
                className: "min-h-9 whitespace-nowrap border-warning-line bg-warning-soft px-2.5 text-warning sm:px-3",
              })}
            >
              <Undo2 aria-hidden="true" className="size-3.5" />
              <T zh="撤销" en="Undo" />
              <span className="hidden sm:inline @max-[520px]:hidden">
                <T zh="重置" en=" reset" />
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleReset}
              disabled={isRunning || !isDirty}
              className={buttonClass({
                variant: "ghost",
                size: "sm",
                className: "min-h-9 whitespace-nowrap px-2 sm:px-3",
              })}
            >
              <RotateCcw aria-hidden="true" className="size-3.5" />
              <T zh="重置" en="Reset" />
              <span className="hidden sm:inline @max-[520px]:hidden">
                <T zh="模板" en=" template" />
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleRun()}
            disabled={isRunning || !code.trim() || (sandboxMode === "ai-dry-run" && Boolean(activeRequest))}
            title={tx(
              sandboxMode === "ai-dry-run" ? "请 AI 推演" : "运行代码",
              sandboxMode === "ai-dry-run" ? "Ask AI to reason" : "Run code"
            )}
            className={buttonClass({ size: "sm", className: "min-h-9 whitespace-nowrap px-2.5 sm:px-3.5" })}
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
                <T zh="AI 推演" en="AI reason" />
              </>
            ) : (
              <>
                <Play aria-hidden="true" className="size-3.5" />
                <T zh="运行" en="Run" />
              <span className="hidden sm:inline">
                <T zh="代码" en=" code" />
              </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 移动端顶部可折叠题干条，写代码时不必切回答题 Tab */}
      {currentQuestionPrompt && (
        <div className="shrink-0 border-b border-line bg-surface-muted/50 px-4 py-1.5 lg:hidden">
          <button
            type="button"
            aria-expanded={mobileStemOpen}
            onClick={() => setMobileStemOpen((prev) => !prev)}
            className="flex min-h-8 w-full items-center justify-between gap-2 text-left text-xs font-medium text-brand-ink"
          >
            <span>查看本题题干</span>
            <ChevronDown
              aria-hidden="true"
              className={cn("size-3.5 transition-transform", mobileStemOpen && "rotate-180")}
            />
          </button>
          {mobileStemOpen && (
            <div className="mt-1.5 max-h-32 overflow-y-auto border-t border-line/70 pt-2 text-xs leading-relaxed text-ink">
              <QuestionText text={currentQuestionPrompt} />
            </div>
          )}
        </div>
      )}

      {/* SQL 预设表结构提示条 */}
      {sqlPreset && (
        <div className="shrink-0 border-b border-line bg-surface-muted/60 px-4 py-2 text-[13px] break-words text-ink-muted">
          <span className="font-semibold text-ink">{tx("当前内存表：", "In-memory tables: ")}</span>
          <span className="font-mono text-xs">
            {localizeSqlTableSummary(sqlPreset.tableSummary, en)}
          </span>
        </div>
      )}

      {/* CodeMirror 6 编辑器（统一底色消除深色下半截断层；仅点击按钮运行，避免快捷键误触） */}
      <div className="min-h-[10rem] flex-1 overflow-auto border-b border-line bg-surface text-[14.5px] dark:bg-code">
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
      <div className="slim-scroll max-h-48 min-h-[6.5rem] shrink-0 overflow-auto bg-surface-sunken/40 p-3.5">
        {sandboxMode === "sql" && sqlResult && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                {sqlResult.ok ? (
                  <>
                    <Table2 aria-hidden="true" className="size-3.5 text-success" />
                    <span>
                    {tx(`查询结果（${sqlResult.rowCount} 行）`, `Result (${sqlResult.rowCount} rows)`)}
                  </span>
                  </>
                ) : (
                  <>
                    <AlertCircle aria-hidden="true" className="size-3.5 text-danger" />
                    <span className="text-danger">
                    <T zh="SQL 执行报错" en="SQL error" />
                  </span>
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
                {jsResult.ok ? tx("JS 隔离沙盒输出", "JS sandbox output") : tx("JS 执行异常", "JS execution error")}
              </span>
              <span className="num font-mono text-[11px] text-ink-subtle">
                {jsResult.elapsedMs} ms
              </span>
            </div>
            <pre className="whitespace-pre-wrap rounded-control border border-code-line bg-code px-3 py-2.5 font-mono text-xs leading-relaxed text-code-ink">
              {jsResult.logs.length > 0 ? `${jsResult.logs.join("\n")}\n` : ""}
              {jsResult.returnValue !== undefined ? `=> ${jsResult.returnValue}\n` : ""}
              {jsResult.error
                        ? `[Error] ${jsResult.error}`
                        : jsResult.logs.length === 0 && jsResult.returnValue === undefined
                          ? tx("(执行成功，无输出)", "(succeeded, no output)")
                          : ""}
            </pre>
          </div>
        )}

        {sandboxMode === "python" && pyResult && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <Terminal aria-hidden="true" className="size-3.5 text-brand-ink" />
                {pyResult.ok ? tx("Python WASM 终端输出", "Python WASM output") : "Python Traceback"}
              </span>
              <span className="num font-mono text-[11px] text-ink-subtle">
                {pyResult.elapsedMs} ms
              </span>
            </div>
            <pre className="whitespace-pre-wrap rounded-control border border-code-line bg-code px-3 py-2.5 font-mono text-xs leading-relaxed text-code-ink">
              {pyResult.stdout}
              {pyResult.error
                        ? `\n${pyResult.error}`
                        : !pyResult.stdout
                          ? tx("(执行成功，无 stdout 输出)", "(succeeded, no stdout)")
                          : ""}
            </pre>
          </div>
        )}

        {sandboxMode === "python" && isRunning && pyStatus === "loading_runtime" && (
          <div className="flex items-center gap-2 rounded-control border border-info-line bg-info-soft px-3 py-2.5 text-xs text-info">
            <Loader2 aria-hidden="true" className="size-4 shrink-0 animate-spin" />
            <span>首次使用 Python 真跑沙盒：正在联网按需加载 Pyodide WASM 运行时，加载完成后自动执行...</span>
          </div>
        )}

        {!sqlResult && !jsResult && !pyResult && !(sandboxMode === "python" && isRunning) && (
          <div className="flex items-start gap-2.5 text-[13px] leading-relaxed text-ink-muted">
            <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand-ink" />
            <div>
              {sandboxMode === "sql" && (
                <p>
                  <T
                zh={
                  <>
                    点击 <strong>运行代码</strong> 在浏览器 SQLite WASM 中毫秒级验证，结果显式高亮{" "}
                    <code className="rounded bg-warning-soft px-1 font-mono text-warning">NULL</code>。
                  </>
                }
                en={
                  <>
                    Click <strong>Run</strong> to verify instantly in browser SQLite WASM;{" "}
                    <code className="rounded bg-warning-soft px-1 font-mono text-warning">NULL</code>{" "}
                    values are highlighted.
                  </>
                }
              />
                </p>
              )}
              {sandboxMode === "js" && (
                <p>
                  <T
                zh={
                  <>
                    代码在独立 <code className="font-mono">Worker</code> 线程中隔离运行（2 秒超时强停，不含页面 DOM），点击{" "}
                    <strong>运行代码</strong> 查看 <code className="font-mono">console.log</code>。
                  </>
                }
                en={
                  <>
                    Code runs in an isolated <code className="font-mono">Worker</code> (2s timeout, no DOM access). Click{" "}
                    <strong>Run</strong> to see <code className="font-mono">console.log</code>.
                  </>
                }
              />
                </p>
              )}
              {sandboxMode === "python" && (
                <p>
                  <T
                zh={
                  <>
                    点击 <strong>运行代码</strong> 联网按需加载 Pyodide WASM，在隔离线程中真实执行 Python（15 秒超时保护）。
                  </>
                }
                en={
                  <>
                    Click <strong>Run</strong> to load Pyodide WASM on demand and execute real Python in an isolated thread (15s timeout).
                  </>
                }
              />
                </p>
              )}
              {sandboxMode === "ai-dry-run" && (
                <p>
                  <T
                zh={
                  <>
                    当前领域采用 <strong>代码编辑 + AI 导师逐行推演模式</strong>：写好片段后点击 <strong>AI 推演</strong> 请导师诊断追问。
                  </>
                }
                en={
                  <>
                    This domain uses <strong>code editing + AI reasoning</strong>: write a snippet and click{" "}
                    <strong>AI reason</strong> for diagnosis and questions.
                  </>
                }
              />
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 底部苏格拉底联动栏 */}
      <div className="flex shrink-0 flex-wrap items-center justify-start gap-2 border-t border-line bg-surface-muted/50 px-3 py-2.5 sm:px-4 lg:py-3 lg:pr-36">
        <button
          type="button"
          disabled={!code.trim() || Boolean(activeRequest)}
          onClick={() => handleDispatchToTutor(true)}
          className={buttonClass({ size: "sm", className: "min-h-10 whitespace-nowrap lg:min-h-8" })}
        >
          <Send aria-hidden="true" className="size-3.5" />
          {sandboxMode === "ai-dry-run"
            ? tx("请导师推演并追问", "Ask the tutor to reason it through")
            : tx("把代码和结果发给导师", "Send code and results to the tutor")}
        </button>
        <button
          type="button"
          disabled={!code.trim()}
          onClick={() => handleDispatchToTutor(false)}
          className={buttonClass({
            variant: "secondary",
            size: "sm",
            className: "min-h-10 whitespace-nowrap lg:min-h-8",
          })}
        >
          {tx("填入对话输入框", "Insert into chat input")}
        </button>
      </div>
    </section>
  );
}
