"use client";

import Link from "next/link";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  Code2,
  Eye,
  KeyRound,
  Lightbulb,
  Loader2,
  MessageSquareText,
  PanelLeft,
  Paperclip,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import type { SendCodeToTutorPayload } from "@/components/learn/CodeSandboxPanel";
import { Alert } from "@/components/ui/Alert";
import { T } from "@/components/ui/T";
import { buttonClass } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { QuestionText } from "@/components/ui/QuestionText";
import { Tabs } from "@/components/ui/Tabs";
import {
  localizeCoreObjectives,
  localizeNodeTitle,
  localizeQuestion,
} from "@/lib/curriculum-en";
import { useLocale } from "@/lib/i18n/locale";
import { formatModelName } from "@/lib/model-display";
import { useIsHydrated, useLearnState } from "@/lib/state/hooks";
import { MESSAGE_STATUS } from "@/lib/status-presentation";
import type {
  ChatMessageItem,
  CodeSandboxPayload,
  NodeQuestionPrompt,
  PublicCourseNode,
  UserLlmProvider,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const WELCOME_TEXT = {
  zh: "先写下你的判断，再用题目中的一个具体细节说明理由。",
  en: "Write down your judgment first, then justify it with one concrete detail from the question.",
};

const TIER3_NOTICE_TEXT = {
  zh: "【已记录查看核心解析】当前剩余体验轮次为 0，暂无法调用模型生成详细解析。填入自备 API Key 后即可继续请求解析，且需独立通过一道变式题恢复掌握认证。",
  en: "[Core explanation recorded] Your trial turns are used up, so the model can't generate a detailed explanation right now. Add your own API key to request explanations again; mastery still requires passing an independent variant question.",
};

const SWITCH_NOTICE_TEXT = {
  zh: (code: string) =>
    `已切换到节点 **${code}**。先写下你的判断，并用题目中的关键边界说明理由；你也可以直接在代码台先实验再发给我。`,
  en: (code: string) =>
    `Switched to node **${code}**. Write down your judgment first and justify it with a key boundary from the question; you can also experiment in the sandbox before sending.`,
};

/**
 * 应用自产消息按当前界面语言渲染；旧快照没有 bilingual 字段时按已知 id/文案兜底。
 * AI 导师回复仍保留生成时语言，无法无损迁移。
 */
function resolveAssistantText(message: ChatMessageItem, en: boolean): string {
  if (message.bilingual) return en ? message.bilingual.en : message.bilingual.zh;
  if (message.id === "msg-welcome") return en ? WELCOME_TEXT.en : WELCOME_TEXT.zh;
  if (message.id.startsWith("msg-switch")) {
    const code = message.content.match(/\*\*([^*]+)\*\*/)?.[1];
    if (code) return en ? SWITCH_NOTICE_TEXT.en(code) : SWITCH_NOTICE_TEXT.zh(code);
  }
  if (message.id.startsWith("tier3")) return en ? TIER3_NOTICE_TEXT.en : TIER3_NOTICE_TEXT.zh;
  if (message.status === "cancelled" && /已取消|Cancelled/.test(message.content)) {
    return en
      ? "[Cancelled] The request was stopped and the reserved turn refunded."
      : "【已取消】请求已中止并退回预占额度。";
  }
  if (message.status === "cancelled" && /已中断|Interrupted/.test(message.content)) {
    return en
      ? "[Interrupted] The reply stopped because the page refreshed. The reserved turn was refunded; please send again."
      : "【已中断】页面刷新导致回复中断，预占额度已退还，请重新发送。";
  }
  return message.content;
}

const CHECK_LABELS_ZH = ["概念", "边界", "应用", "变式"];
const CHECK_LABELS_EN = ["Concept", "Boundary", "Apply", "Variant"];

const CHECK_TYPE_LABEL_ZH: Record<string, string> = {
  concept: "概念",
  boundary: "边界",
  application: "应用",
};

const CHECK_TYPE_LABEL_EN: Record<string, string> = {
  concept: "Concept",
  boundary: "Boundary",
  application: "Apply",
};

const CHECK_TONE_CLASS: Record<string, string> = {
  concept: "border-brand-line bg-brand-soft text-brand-ink",
  boundary: "border-teal-line bg-teal-soft text-teal",
  application: "border-violet-line bg-violet-soft text-violet",
};

const CHECK_ACTIVE_TAB_CLASS: Record<string, string> = {
  concept: "text-brand-ink",
  boundary: "text-teal",
  application: "text-violet",
};

const HINT_LEVEL_LABEL: Record<number, { zh: string; en: string }> = {
  1: { zh: "概念轻提示", en: "light concept hint" },
  2: { zh: "思路拆解", en: "reasoning breakdown" },
  3: { zh: "核心解析", en: "worked explanation" },
};

const NON_PENALTY_SCAFFOLD: Record<string, { zh: string; en: string }> = {
  concept: {
    zh: "先写清核心机制或定义，再说明它和相近概念最容易混淆的区别。",
    en: "State the core mechanism or definition, then explain the distinction from the closest related concept.",
  },
  boundary: {
    zh: "重点检查空值（NULL/None）、0/空集或顺序冲突下会发生什么，别只写正常路径。",
    en: "Focus on NULL/None, zero or empty sets, and ordering conflicts — do not describe only the happy path.",
  },
  application: {
    zh: "先明确写出关键条件或写法，再用 1 句话解释为什么它能满足题设约束（推荐去代码台跑一遍）。",
    en: "Write the key condition or statement, then explain in one sentence why it satisfies the constraints (better yet, run it in the code pane).",
  },
};

export interface SocraticChatPaneHandle {
  receiveCodePayload: (payload: SendCodeToTutorPayload) => void;
}

export function SocraticChatPane({
  ref,
  nodes,
  questionsByNode,
  wide = false,
  showSandboxDesktop = true,
  onToggleSandboxDesktop,
  lgDrawerOpen = false,
  onToggleLgDrawer,
}: {
  ref?: Ref<SocraticChatPaneHandle>;
  nodes: PublicCourseNode[];
  questionsByNode: Record<string, NodeQuestionPrompt[]>;
  wide?: boolean;
  showSandboxDesktop?: boolean;
  onToggleSandboxDesktop?: () => void;
  lgDrawerOpen?: boolean;
  onToggleLgDrawer?: () => void;
}) {
  const isHydrated = useIsHydrated();
  const {
    activeNodeCode,
    activeQuestionIndex,
    setActiveQuestionIndex,
    currentHintTier,
    messages,
    activeRequest,
    nodeProgress,
    lastApiError,
    clearLastApiError,
    guestMaxTurns,
    guestTurnsUsed,
    hasUserApiKey,
    userProvider,
    activeModel,
    setUserApiKey,
    clearUserApiKey,
    sendLearnMessage,
    cancelInFlightRequest,
    confirmViewTier3,
    selectNode,
  } = useLearnState();

  const locale = useLocale();
  const en = locale === "en";
  const tx = (zh: string, enText: string) => (en ? enText : zh);
  const [input, setInput] = useState("");
  const [attachedCodeContext, setAttachedCodeContext] = useState<CodeSandboxPayload | undefined>(
    undefined
  );
  const [localError, setLocalError] = useState<{ code?: number; text: string } | null>(null);
  const [showTier3Modal, setShowTier3Modal] = useState(false);
  const [showLightHint, setShowLightHint] = useState(false);
  const [stemCollapsedMobile, setStemCollapsedMobile] = useState(false);
  const [byokOpen, setByokOpen] = useState(false);
  const [byokInput, setByokInput] = useState("");
  const [byokProvider, setByokProvider] = useState<UserLlmProvider>(userProvider);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const readingPane = useRef<HTMLDivElement>(null);
  const bottomSentinel = useRef<HTMLDivElement>(null);
  const scrollBtnRef = useRef<HTMLButtonElement>(null);
  const isAtBottomRef = useRef(true);

  const node = nodes.find((item) => item.code === activeNodeCode);
  const nodeTitle = node ? localizeNodeTitle(node.code, node.title, en) : "";
  const coreObjectives = node
    ? localizeCoreObjectives(node.code, node.coreObjectives, en)
    : [];
  const questions = (questionsByNode[activeNodeCode] ?? []).map((q) =>
    localizeQuestion(q, en)
  );
  const currentQuestion = questions[activeQuestionIndex] ?? questions[0];
  const currentProgress = nodeProgress[activeNodeCode];
  const needsIndependentCheck = currentProgress?.needsIndependentCheck;
  const isNodeMastered = currentProgress?.status === "mastered";
  const currentNodeIndex = nodes.findIndex((item) => item.code === activeNodeCode);
  const nextNodeInOrder = currentNodeIndex >= 0 ? nodes[currentNodeIndex + 1] : undefined;
  const isLastNode = currentNodeIndex >= 0 && currentNodeIndex === nodes.length - 1;
  const nextUnlockedNode = nextNodeInOrder
    ? (nodeProgress[nextNodeInOrder.code]?.status ?? "locked") !== "locked"
      ? nextNodeInOrder
      : nodes
          .slice(currentNodeIndex + 1)
          .find((item) => (nodeProgress[item.code]?.status ?? "locked") !== "locked")
    : undefined;
  const canGoNextNode = Boolean(isNodeMastered && nextUnlockedNode && !activeRequest);
  const allNodesMastered =
    nodes.length > 0 && nodes.every((item) => nodeProgress[item.code]?.status === "mastered");
  const remainingTurns = Math.max(0, guestMaxTurns - guestTurnsUsed);
  const canSend = !activeRequest && input.trim().length > 0;

  const thinkingPlaceholder = (() => {
    if (isNodeMastered) {
      return tx(
        "本节已掌握，可点击上方「下一关」，或继续输入向导师追问…",
        "Node mastered — click “Next” above, or keep asking the tutor…"
      );
    }
    switch (currentQuestion?.checkType) {
      case "concept":
        return tx(
          "写下你的判断结论，并用 1~2 句话说明背后的核心原理…",
          "State your conclusion and explain the core principle in 1–2 sentences…"
        );
      case "boundary":
        return tx(
          "分析空值、极值或边界输入下会发生什么，以及如何规避…",
          "Explain what happens with NULLs, extremes or boundary inputs, and how to avoid it…"
        );
      case "application":
        return tx(
          "写出针对本题场景的方案或语句，说明关键条件如何满足约束…",
          "Write the statement or approach for this scenario and explain how it satisfies the constraints…"
        );
      default:
        return tx(
          "写下你的判断依据与边界分析，或在代码台运行验证后发送给导师…",
          "Explain your reasoning and boundary analysis, or run it in the code pane and send the result…"
        );
    }
  })();

  const displayedError = localError
    ? localError
    : lastApiError
      ? { code: lastApiError.code, text: lastApiError.message }
      : null;

  const shouldHighlightByok =
    displayedError?.code === 402 ||
    displayedError?.code === 429 ||
    displayedError?.code === 503;

  useImperativeHandle(ref, () => ({
    receiveCodePayload: ({ draftPrompt, codeContext, sendImmediately }) => {
      if (sendImmediately && !activeRequest) {
        setLocalError(null);
        clearLastApiError();
        isAtBottomRef.current = true;
        setIsAtBottom(true);
        void sendLearnMessage(draftPrompt, { codeContext }).then((result) => {
          if (!result.ok && result.code !== 499) {
            setLocalError({ code: result.code, text: result.message ?? tx("发送失败，请重试。", "Send failed, please try again.") });
            if (result.code === 402 || result.code === 429 || result.code === 503) {
              setByokOpen(true);
            }
          }
        });
      } else {
        setInput(draftPrompt);
        setAttachedCodeContext(codeContext);
      }
    },
  }));

  useEffect(() => {
    const pane = readingPane.current;
    const sentinel = bottomSentinel.current;
    if (!pane || !sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        isAtBottomRef.current = visible;
        setIsAtBottom(visible);
        if (visible && document.activeElement === scrollBtnRef.current) {
          pane.focus({ preventScroll: true });
        }
      },
      { root: pane, rootMargin: "0px 0px 48px 0px", threshold: 0 }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const pane = readingPane.current;
    if (pane && (messages.length > 1 || isNodeMastered) && isAtBottomRef.current) {
      pane.scrollTo({ top: pane.scrollHeight, behavior: "smooth" });
    }
  }, [messages, isNodeMastered]);

  useEffect(() => {
    const pane = readingPane.current;
    if (pane) pane.scrollTop = 0;
  }, [activeNodeCode]);

  const scrollToBottom = () => {
    const pane = readingPane.current;
    if (!pane) return;
    pane.scrollTo({ top: pane.scrollHeight, behavior: "smooth" });
  };

  const handleSend = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSend) return;
    const textToSend = input;
    const codeCtxToSend = attachedCodeContext;
    setLocalError(null);
    clearLastApiError();
    setInput("");
    setAttachedCodeContext(undefined);
    isAtBottomRef.current = true;
    setIsAtBottom(true);

    const result = await sendLearnMessage(textToSend, { codeContext: codeCtxToSend });
    if (!result.ok && result.code !== 499) {
      setLocalError({ code: result.code, text: result.message ?? tx("发送失败，请重试。", "Send failed, please try again.") });
      if (result.code === 402 || result.code === 429 || result.code === 503) {
        setByokOpen(true);
      }
      if (result.code === 422 || result.code === 402 || result.code === 429) {
        setInput(textToSend);
        setAttachedCodeContext(codeCtxToSend);
      }
    }
  };

  const handleSaveByok = () => {
    if (!byokInput.trim()) return;
    setUserApiKey(byokInput.trim(), byokProvider);
    setByokInput("");
    setLocalError(null);
    setByokOpen(false);
  };

  const isDimensionPassed = (index: number): boolean => {
    if (!currentProgress) return false;
    const q = questions[index];
    if (!q) return false;
    if (index === 3) return !currentProgress.needsIndependentCheck && currentProgress.status === "mastered";
    if (q.checkType === "concept") return currentProgress.conceptPassed;
    if (q.checkType === "boundary") return currentProgress.boundaryPassed;
    if (q.checkType === "application") return currentProgress.applicationPassed;
    return false;
  };

  const tabPanelId = `question-tabpanel-${activeNodeCode}`;
  const activeTabId = `question-tab-${activeNodeCode}-${activeQuestionIndex}`;
  const isByokExpanded = byokOpen || shouldHighlightByok;
  const modelLabel = isHydrated ? formatModelName(activeModel) : null;
  const isStreaming = messages.some((message) => message.status === "streaming_draft");
  const questionTone = currentQuestion
    ? (CHECK_TONE_CLASS[currentQuestion.checkType] ?? CHECK_TONE_CLASS.concept)
    : "border-brand-line bg-brand-soft/40";

  return (
    <section
      aria-label={tx("习题与对话", "Questions and conversation")}
      className="@container flex h-full min-h-0 min-w-0 flex-col overflow-hidden"
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-line px-3.5 py-2.5 sm:px-5 lg:min-h-14 lg:py-0 lg:@max-[600px]:py-2">
        <div className="flex w-full min-w-0 items-center gap-x-2.5 lg:w-auto lg:flex-1 lg:@max-[600px]:basis-full">
          {onToggleLgDrawer && (
            <button
              id="lg-drawer-trigger"
              type="button"
              aria-expanded={lgDrawerOpen}
              onClick={onToggleLgDrawer}
              className={buttonClass({
                variant: "secondary",
                size: "sm",
                className: "hidden min-h-8 whitespace-nowrap lg:inline-flex xl:hidden",
              })}
            >
              <PanelLeft aria-hidden="true" className="size-3.5" />
              <span>
                <T zh="目录" en="Contents" />
              </span>
            </button>
          )}
          <span
            aria-hidden="true"
            className="hidden size-8 shrink-0 items-center justify-center rounded-lg border border-brand-line bg-brand-soft text-brand-ink sm:flex"
          >
            <MessageSquareText className="size-4" />
          </span>
          <span className="shrink-0 font-mono text-xs font-semibold text-brand-ink">{activeNodeCode}</span>
          <h2 className="truncate text-[15px] font-bold tracking-tight text-ink sm:text-base">
            {nodeTitle}
          </h2>
        </div>
        <div className="flex w-full flex-nowrap items-center justify-between gap-2 lg:w-auto lg:justify-start lg:@max-[600px]:w-full lg:@max-[600px]:justify-between">
          <fieldset disabled={Boolean(activeRequest)} className="min-w-0 shrink disabled:opacity-70">
            <Tabs
              label={tx("题型", "Question type")}
              size="sm"
              value={String(activeQuestionIndex)}
              onChange={(next) => setActiveQuestionIndex(Number(next))}
              items={questions.map((question, index) => {
                const passed = isDimensionPassed(index);
                const baseLabel =
                  (en ? CHECK_LABELS_EN[index] : CHECK_LABELS_ZH[index]) ??
                  (en ? CHECK_TYPE_LABEL_EN[question.checkType] : CHECK_TYPE_LABEL_ZH[question.checkType]) ??
                  question.checkType;
                return {
                  value: String(index),
                  id: `question-tab-${activeNodeCode}-${index}`,
                  controlsId: tabPanelId,
                  hint: `${baseLabel}${passed ? tx("（已通过）", " (passed)") : ""}`,
                  activeClassName: CHECK_ACTIVE_TAB_CLASS[question.checkType],
                  label: (
                    <span className="inline-flex items-center gap-1">
                      {passed && <Check aria-hidden="true" className="size-3 text-success" />}
                      <span>{baseLabel}</span>
                    </span>
                  ),
                };
              })}
            />
          </fieldset>
          {onToggleSandboxDesktop && (
            <button
              type="button"
              onClick={onToggleSandboxDesktop}
              aria-pressed={showSandboxDesktop}
              title={tx(
                showSandboxDesktop ? "收起代码台以拓宽对话区" : "展开右侧代码台",
                showSandboxDesktop ? "Hide the code pane to widen chat" : "Show the code pane"
              )}
              aria-label={tx(
                showSandboxDesktop ? "收起代码台以拓宽对话区" : "展开右侧代码台",
                showSandboxDesktop ? "Hide the code pane to widen chat" : "Show the code pane"
              )}
              className={buttonClass({
                variant: "secondary",
                size: "sm",
                className: "hidden size-9 shrink-0 p-0 lg:inline-flex",
              })}
            >
              <Code2 aria-hidden="true" className="size-4" />
            </button>
          )}
          {isLastNode && isNodeMastered ? (
            <Link
              href="/setup"
              prefetch={false}
              className={buttonClass({
                variant: "primary",
                size: "sm",
                className: "min-h-9 whitespace-nowrap",
              })}
            >
              <T zh="路线总览" en="Path overview" />
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          ) : (
            <button
              type="button"
              disabled={!canGoNextNode}
              title={
                canGoNextNode && nextUnlockedNode
                  ? tx(
                      `进入下一节：${nextUnlockedNode.code} ${nextUnlockedNode.title}`,
                      `Go to next node: ${nextUnlockedNode.code} ${nextUnlockedNode.title}`
                    )
                  : isLastNode
                    ? tx(
                        "当前为路线最后一节，掌握本节即完成整条路线",
                        "This is the last node; mastering it completes the path"
                      )
                    : tx(
                        "完成本节掌握（100/100）后解锁下一关",
                        "Reach 100/100 to unlock the next node"
                      )
              }
              onClick={() => {
                if (nextUnlockedNode) selectNode(nextUnlockedNode.code);
              }}
              className={buttonClass({
                variant: canGoNextNode ? "primary" : "secondary",
                size: "sm",
                className: "min-h-9 whitespace-nowrap",
              })}
            >
              <T zh="下一关" en="Next" />
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      <div
        id={tabPanelId}
        role="tabpanel"
        aria-labelledby={activeTabId}
        className="relative min-h-0 flex-1"
      >
        <div ref={readingPane} tabIndex={-1} className="slim-scroll h-full overflow-y-auto outline-none">
          <div className={cn("mx-auto w-full px-3 py-3 sm:px-5 sm:py-4", wide ? "max-w-5xl" : "max-w-3xl")}>
            <section
              key={currentQuestion?.questionId ?? activeNodeCode}
              aria-labelledby="current-question-heading"
              className={cn(
                "matu-enter rounded-2xl border px-4 py-3 sm:px-5 sm:py-4",
                questionTone
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <h3
                    id="current-question-heading"
                    className="font-mono text-[10px] font-semibold tracking-[0.16em] uppercase"
                  >
                    {tx("当前题目", "Current question")} ·{" "}
                    {(en
                      ? CHECK_TYPE_LABEL_EN[currentQuestion?.checkType ?? ""]
                      : CHECK_TYPE_LABEL_ZH[currentQuestion?.checkType ?? ""]) ?? tx("练习", "Practice")}
                  </h3>
                  {currentHintTier > 0 && (
                    <span className="rounded-pill border border-line/80 bg-surface/80 px-2 py-0.5 text-[11px] font-medium text-ink-muted">
                      {en
                        ? (HINT_LEVEL_LABEL[currentHintTier]?.en ?? `hint level ${currentHintTier}`)
                        : (HINT_LEVEL_LABEL[currentHintTier]?.zh ?? `提示层级 ${currentHintTier}`)}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  aria-expanded={!stemCollapsedMobile}
                  onClick={() => setStemCollapsedMobile((prev) => !prev)}
                  className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-control px-2 text-xs font-medium text-ink-muted hover:bg-surface/80 hover:text-ink lg:hidden"
                >
                  <span>
                    {stemCollapsedMobile ? <T zh="展开题干" en="Show prompt" /> : <T zh="收起题干" en="Hide prompt" />}
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={cn("size-3.5 transition-transform", !stemCollapsedMobile && "rotate-180")}
                  />
                </button>
              </div>

              {stemCollapsedMobile ? (
                <p className="mt-1.5 truncate text-sm text-ink-muted lg:hidden">
                  {currentQuestion?.promptToStudent ?? ""}
                </p>
              ) : null}

              <div
                className={cn(
                  "mt-2 font-display text-base leading-[1.8] font-semibold tracking-tight break-words text-ink sm:text-[17px]",
                  stemCollapsedMobile && "hidden lg:block"
                )}
              >
                <QuestionText text={currentQuestion?.promptToStudent ?? ""} />
              </div>

              {needsIndependentCheck && (
                <p className="mt-2.5 text-xs leading-relaxed text-warning sm:text-[13px]">
                  <T
                    zh="由于刚才查看过核心解析，需独立完成一道变式题（不使用重度提示）才能恢复掌握认证。"
                    en="You viewed the full explanation, so solve one independent variant without heavy hints to restore mastery."
                  />
                </p>
              )}
            </section>

            <div
              role="log"
              aria-relevant="additions text"
              aria-label={tx("对话记录", "Conversation log")}
              className="space-y-3 px-0.5 pt-4 pb-8 sm:space-y-4 sm:pt-5 sm:pb-10"
            >
              {messages.map((message) => {
                const isUser = message.role === "user";
                const isDraft = message.status === "streaming_draft";
                const belongsToOtherQuestion =
                  Boolean(message.questionId) &&
                  Boolean(currentQuestion?.questionId) &&
                  message.questionId !== currentQuestion?.questionId;
                const checkLabel = message.checkType
                  ? ((en
                      ? CHECK_TYPE_LABEL_EN[message.checkType]
                      : CHECK_TYPE_LABEL_ZH[message.checkType]) ?? message.checkType)
                  : null;

                return (
                  <div
                    key={message.id}
                    className={cn(
                      "matu-enter max-w-[96%] space-y-1.5 transition-opacity duration-200 sm:max-w-[92%]",
                      isUser
                        ? "ml-auto rounded-2xl rounded-br-md bg-brand-soft px-4 py-3"
                        : "border-l-2 border-brand-line/70 pl-4 sm:pl-5",
                      belongsToOtherQuestion && "opacity-65"
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span
                        className={cn(
                          "text-xs font-semibold",
                          isUser ? "text-brand-ink" : "font-display text-[13px] text-ink"
                        )}
                      >
                        {isUser ? tx("我的回答", "My answer") : tx("码途导师", "MATU tutor")}
                      </span>
                      {checkLabel && (
                        <span
                          className={cn(
                            "rounded-pill border px-1.5 py-0.5 text-[11px] font-medium",
                            CHECK_TONE_CLASS[message.checkType ?? ""] ?? CHECK_TONE_CLASS.concept
                          )}
                        >
                          {checkLabel}
                        </span>
                      )}
                      {message.status !== "completed" && (
                        <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                          <span>
                            {locale === "en"
                              ? MESSAGE_STATUS[message.status].labelEn
                              : MESSAGE_STATUS[message.status].labelZh}
                          </span>
                          {isDraft && (
                            <span className="matu-typing-dots inline-flex items-center gap-0.5" aria-hidden="true">
                              <span className="size-1 rounded-full bg-brand" />
                              <span className="size-1 rounded-full bg-brand" />
                              <span className="size-1 rounded-full bg-brand" />
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                    <div
                      className={cn(
                        "break-words whitespace-pre-wrap text-ink",
                        isUser ? "text-sm leading-[1.7]" : "text-sm leading-[1.65] sm:text-[15px] sm:leading-[1.7]"
                      )}
                    >
                      <QuestionText
                        text={
                          isUser
                            ? message.content
                            : resolveAssistantText(message, en).replace(/\n{3,}/g, "\n\n")
                        }
                      />
                      {isDraft && <span className="stream-caret" aria-hidden="true" />}
                    </div>
                  </div>
                );
              })}
            </div>

            {isNodeMastered && (
              <section
                role="status"
                aria-label={
                  isLastNode || allNodesMastered
                    ? tx("路线完成提示", "Path completed")
                    : tx("本节完成反馈", "Node completion feedback")
                }
                className="matu-enter mb-4 rounded-2xl border border-success-line bg-success-soft/75 p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-success">
                    {isLastNode || allNodesMastered ? (
                      <Trophy aria-hidden="true" className="size-5 shrink-0" />
                    ) : (
                      <CheckCircle2 aria-hidden="true" className="size-5 shrink-0" />
                    )}
                    <h3 className="text-sm font-semibold sm:text-base">
                      {isLastNode || allNodesMastered
                        ? tx("恭喜完成整条学习路线！", "You completed the whole learning path!")
                        : tx(
                            `恭喜掌握本节：${node?.code ?? activeNodeCode} ${node?.title ?? ""}`,
                            `Node mastered: ${node?.code ?? activeNodeCode} ${nodeTitle}`
                          )}
                    </h3>
                  </div>
                  <span className="num rounded-pill border border-success-line bg-surface px-2.5 py-0.5 font-mono text-xs font-semibold text-success">
                    100 / 100
                  </span>
                </div>

                <div className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-ink sm:text-sm">
                  {coreObjectives.length > 0 ? (
                    <>
                      <p className="font-medium text-ink">
                        <T zh="本节已掌握要点：" en="What you mastered here:" />
                      </p>
                      <ul className="list-disc space-y-1 pl-5 text-ink-muted">
                        {coreObjectives.map((objective) => (
                          <li key={objective}>{objective}</li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <p className="text-ink-muted">
                      <T
                        zh="你已独立通过本节的概念、边界与应用三维掌握验证。"
                        en="You independently passed the concept, boundary and application checks for this node."
                      />
                    </p>
                  )}
                  <p className="pt-1 text-xs text-ink-subtle">
                    <T
                      zh="本节已通关，导师不会继续自动追问；如有延伸问题，仍可在下方主动输入提问。"
                      en="This node is complete, so the tutor will not auto-prompt further; you can still ask follow-up questions below."
                    />
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  {!isLastNode && nextUnlockedNode ? (
                    <button
                      type="button"
                      disabled={Boolean(activeRequest)}
                      onClick={() => selectNode(nextUnlockedNode.code)}
                      className={buttonClass({ variant: "primary", size: "sm" })}
                    >
                      {tx("进入下一节：", "Next node: ")}
                      {nextUnlockedNode.code} {nextUnlockedNode.title}
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </button>
                  ) : (
                    <>
                      <Link
                        href="/setup"
                        prefetch={false}
                        className={buttonClass({ variant: "primary", size: "sm" })}
                      >
                        <T zh="回到路线总览" en="Back to path overview" />
                        <ArrowRight aria-hidden="true" className="size-4" />
                      </Link>
                      <Link
                        href="/review"
                        prefetch={false}
                        className={buttonClass({ variant: "secondary", size: "sm" })}
                      >
                        <T zh="去盲区复习" en="Review blind spots" />
                      </Link>
                    </>
                  )}
                </div>
              </section>
            )}

            <div ref={bottomSentinel} className="h-px w-full" aria-hidden="true" />
          </div>
        </div>

        <button
          ref={scrollBtnRef}
          type="button"
          onClick={scrollToBottom}
          aria-hidden={isAtBottom}
          tabIndex={isAtBottom ? -1 : 0}
          className={cn(
            "absolute right-4 bottom-3 inline-flex min-h-9 items-center gap-1.5 rounded-pill border border-line bg-surface/95 px-3 py-1.5 text-xs font-medium text-ink shadow-pop backdrop-blur-sm transition-[opacity,transform,visibility] duration-200 hover:border-brand-line hover:text-brand-ink",
            isAtBottom
              ? "pointer-events-none invisible translate-y-2 opacity-0"
              : "visible translate-y-0 opacity-100"
          )}
        >
          <ArrowDown aria-hidden="true" className="size-3.5" />
          <span>
            <T zh="回到底部" en="Jump to latest" />
          </span>
        </button>
      </div>

      <form
        onSubmit={handleSend}
        className={cn(
          "shrink-0 px-3 pt-2 pb-2 sm:px-5 sm:pt-2.5 sm:pb-3",
          wide && "lg:pr-36"
        )}
      >
        <div className={cn("mx-auto space-y-2", wide ? "max-w-5xl" : "max-w-3xl")}>
          {activeRequest && (
            <div className="matu-enter flex flex-wrap items-center justify-between gap-2 rounded-control border border-info-line bg-info-soft px-3 py-2 text-xs text-info">
              <span role="status" className="flex items-center gap-2">
                <Loader2 aria-hidden="true" className="size-3.5 shrink-0 animate-spin" />
                <span>
                  <T
                    zh="正在评估思路并流式生成苏格拉底追问（完成确认前暂不推进进度）"
                    en="Evaluating your reasoning and streaming a Socratic follow-up (progress advances after confirmation)"
                  />
                </span>
              </span>
              <button
                type="button"
                onClick={cancelInFlightRequest}
                className="font-medium text-brand-ink hover:underline"
              >
                <T zh="取消请求" en="Cancel request" />
              </button>
            </div>
          )}

          {displayedError && (
            <Alert tone="danger" role="alert">
              <p>{displayedError.text}</p>
              {displayedError.code === 402 && (
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs">
                  <Link href="/review" prefetch={false} className="font-medium underline underline-offset-4">
                    <T zh="去盲区复习中心" en="Open review center" />
                  </Link>
                </div>
              )}
            </Alert>
          )}

          {/* 不扣分的轻提示卡片 */}
          {showLightHint && (
            <div className="matu-enter flex items-start justify-between gap-3 rounded-2xl border border-teal-line bg-teal-soft/55 px-3.5 py-2.5 text-xs text-ink">
              <div className="space-y-1">
                <p className="font-semibold text-teal">
                  <T
                    zh="答题思路支架（不消耗轮次 · 不影响掌握认证）"
                    en="Answer scaffold (no turn cost · no effect on mastery)"
                  />
                </p>
                <p className="text-ink-muted">
                  {(en
                    ? NON_PENALTY_SCAFFOLD[currentQuestion?.checkType ?? "concept"]?.en
                    : NON_PENALTY_SCAFFOLD[currentQuestion?.checkType ?? "concept"]?.zh) ??
                    (en ? NON_PENALTY_SCAFFOLD.concept.en : NON_PENALTY_SCAFFOLD.concept.zh)}
                </p>
                {coreObjectives.length > 0 && (
                  <p className="text-ink-subtle">
                    {tx("本节核心要点：", "Key points: ")}
                    {coreObjectives.slice(0, 2).join(en ? "; " : "；")}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowLightHint(false)}
                aria-label={tx("收起小提示", "Hide tip")}
                className="rounded p-1 text-ink-subtle hover:bg-surface hover:text-ink"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            </div>
          )}

          {/* 可关闭代码与结果附件芯片 */}
          {attachedCodeContext && (
            <div className="flex items-center justify-between gap-2 rounded-control border border-brand-line bg-brand-soft/65 px-3 py-1.5 text-xs text-brand-ink">
              <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-medium">
                <Paperclip aria-hidden="true" className="size-3.5 shrink-0" />
                <span className="truncate">
                  {tx("已附带", "Attached ")}
                  {attachedCodeContext.language}
                  {tx(" 代码", " code")}
                  {attachedCodeContext.output || attachedCodeContext.error
                    ? tx("与运行结果", " and output")
                    : ""}
                </span>
              </span>
              <button
                type="button"
                aria-label={tx("移除附带的代码上下文", "Remove attached code context")}
                onClick={() => setAttachedCodeContext(undefined)}
                className="shrink-0 rounded p-0.5 text-brand-ink hover:bg-surface"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            </div>
          )}

          <div className="rounded-2xl border border-line bg-surface shadow-card transition-colors duration-150 focus-within:border-brand">
            <textarea
              id="chat-input"
              aria-label={tx("我的回答", "My answer")}
              rows={2}
              value={input}
              maxLength={4000}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (
                  event.key !== "Enter" ||
                  event.nativeEvent.isComposing ||
                  event.keyCode === 229
                ) {
                  return;
                }
                if (event.ctrlKey || event.metaKey) {
                  event.preventDefault();
                  const el = event.currentTarget;
                  const start = el.selectionStart;
                  const end = el.selectionEnd;
                  const next = `${input.slice(0, start)}\n${input.slice(end)}`;
                  if (next.length > 4000) return;
                  setInput(next);
                  requestAnimationFrame(() => {
                    el.selectionStart = el.selectionEnd = start + 1;
                  });
                } else if (!event.shiftKey && !event.altKey) {
                  event.preventDefault();
                  void handleSend(event);
                }
              }}
              placeholder={thinkingPlaceholder}
              className="matu-autogrow block w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-sm leading-relaxed break-words text-ink placeholder:text-ink-subtle focus:outline-none sm:text-base"
            />

            <div className="flex flex-nowrap items-center justify-between gap-1.5 px-2 pt-1.5 pb-2 sm:gap-2">
              <div className="flex min-w-0 items-center gap-0.5 sm:gap-1">
                <button
                  type="button"
                  onClick={() => setShowLightHint((prev) => !prev)}
                  aria-expanded={showLightHint}
                  className={buttonClass({
                    variant: "ghost",
                    size: "sm",
                    className: "min-h-9 px-2 text-teal hover:bg-teal-soft/50 sm:px-3",
                  })}
                >
                  <Lightbulb aria-hidden="true" className="size-3.5 shrink-0" />
                  <span className="sm:hidden">
                    <T zh="提示" en="Hint" />
                  </span>
                  <span className="hidden sm:inline">
                    <T zh="给点小提示" en="Small hint" />
                  </span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(activeRequest)}
                  onClick={() => setShowTier3Modal(true)}
                  className={buttonClass({ variant: "ghost", size: "sm", className: "min-h-9 px-2 sm:px-3" })}
                >
                  <Eye aria-hidden="true" className="size-3.5 shrink-0" />
                  <span className="sm:hidden">
                    <T zh="解析" en="Explain" />
                  </span>
                  <span className="hidden sm:inline">
                    <T zh="查看解析" en="View explanation" />
                  </span>
                </button>
                <button
                  type="button"
                  aria-expanded={isByokExpanded}
                  onClick={() => setByokOpen((prev) => !prev)}
                  className={buttonClass({
                    variant: "ghost",
                    size: "sm",
                    className: cn(
                      "min-h-9 px-2 sm:px-3",
                      hasUserApiKey ? "text-success" : "text-ink-muted"
                    ),
                  })}
                >
                  <KeyRound aria-hidden="true" className="size-3.5 shrink-0" />
                  <span className="sm:hidden">{hasUserApiKey ? "Key✓" : "Key"}</span>
                  <span className="hidden sm:inline">
                    {hasUserApiKey ? (
                      <T zh="自备 Key 已启用" en="Own key active" />
                    ) : (
                      <T zh="自备 Key" en="Own key" />
                    )}
                  </span>
                </button>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {input.length >= 3800 && (
                  <span className="num font-mono text-xs text-ink-muted">{input.length} / 4000</span>
                )}
                <button
                  type="submit"
                  disabled={!canSend}
                  className={buttonClass({ size: "sm", className: "min-h-9 shrink-0 whitespace-nowrap px-3 sm:px-3.5" })}
                >
                  <T zh="发送回答" en="Send answer" />
                  <ArrowUp aria-hidden="true" className="size-4" />
                </button>
              </div>
            </div>

            {/* 独立全宽自备 Key 折叠面板（绝不挤压发送按钮行） */}
            {isByokExpanded && (
              <div className="matu-enter mx-2 mb-2 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface-muted/85 p-2.5">
                <select
                  aria-label={tx("模型服务商", "Model provider")}
                  value={byokProvider}
                  onChange={(e) => setByokProvider(e.target.value as UserLlmProvider)}
                  className="h-9 rounded-control border border-line bg-surface px-2.5 text-xs text-ink"
                >
                  <option value="dashscope">
                    {tx("阿里云百炼", "Alibaba Cloud Bailian")}
                  </option>
                  <option value="deepseek">DeepSeek</option>
                </select>
                <input
                  type="password"
                  aria-label={tx("自备 API Key", "Your API key")}
                  value={byokInput}
                  onChange={(e) => setByokInput(e.target.value)}
                  placeholder={tx("sk-...（仅存内存，刷新即失效）", "sk-... (memory only, gone on refresh)")}
                  className="h-9 w-full min-w-0 rounded-control border border-line bg-surface px-3 font-mono text-xs text-ink sm:w-auto sm:min-w-[12rem] sm:flex-1"
                />
                <button
                  type="button"
                  onClick={handleSaveByok}
                  disabled={!byokInput.trim()}
                  className={buttonClass({ size: "sm", className: "min-h-9" })}
                >
                  <T zh="启用" en="Apply" />
                </button>
                {hasUserApiKey && (
                  <button
                    type="button"
                    onClick={clearUserApiKey}
                    className={buttonClass({ variant: "ghost", size: "sm", className: "min-h-9" })}
                  >
                    <T zh="清除" en="Clear" />
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-1 text-[11px] text-ink-subtle">
            <span className="min-w-0 break-words">
              <T
                zh="写出自己的分析思路，导师会结合你的判断逐步追问引导"
                en="Write your reasoning; the tutor follows your thinking with step-by-step questions"
              />
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              {modelLabel && (
                <span
                  title={activeModel ?? undefined}
                  data-testid="active-model"
                  className={cn(
                    "inline-flex min-w-0 max-w-48 items-center gap-1.5 rounded-pill border px-2 py-0.5 sm:max-w-none",
                    hasUserApiKey
                      ? "border-success-line bg-success-soft text-success"
                      : "border-line bg-surface-muted text-ink-muted"
                  )}
                >
                  {hasUserApiKey ? (
                    <KeyRound aria-hidden="true" className="size-3 shrink-0" />
                  ) : (
                    <Sparkles
                      aria-hidden="true"
                      className={cn("size-3 shrink-0 text-brand-ink", isStreaming && "animate-pulse")}
                    />
                  )}
                  <span className="truncate font-mono">
                    {hasUserApiKey ? tx("自备 Key · ", "Own key · ") : tx("当前模型 · ", "Model · ")}
                    {modelLabel}
                  </span>
                </span>
              )}
              <span className="num font-mono">
                {isHydrated && hasUserApiKey
                  ? tx("自备 Key", "Own key")
                  : tx(
                      `余 ${isHydrated ? remainingTurns : "—"}/${guestMaxTurns} 轮`,
                      `${isHydrated ? remainingTurns : "—"}/${guestMaxTurns} turns left`
                    )}
              </span>
            </span>
          </div>
        </div>
      </form>

      {showTier3Modal && (
        <Dialog
          open
          onClose={() => setShowTier3Modal(false)}
          title={tx("查看核心思路与解析？", "View the core explanation?")}
          description={tx(
            "确认后将请求 AI 拆解本题核心结论，同时清除当前题型通过证据；需在不使用重度提示的情况下独立通过一道变式题才能恢复掌握认证。",
            "This asks AI to break down the key idea and clears this dimension's evidence. Solve one independent variant without heavy hints to restore mastery."
          )}
          footer={
            <>
              <button
                type="button"
                onClick={() => setShowTier3Modal(false)}
                className={buttonClass({ variant: "secondary" })}
              >
                <T zh="再想一想" en="Think again" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowTier3Modal(false);
                  void confirmViewTier3();
                }}
                className={buttonClass()}
              >
                <T zh="确认查看解析" en="Show explanation" />
              </button>
            </>
          }
        />
      )}
    </section>
  );
}
