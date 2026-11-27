"use client";

import Link from "next/link";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { ArrowDown, ArrowUp, Eye, KeyRound, Loader2, Sparkles } from "lucide-react";
import type { SendCodeToTutorPayload } from "@/components/learn/CodeSandboxPanel";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { QuestionText } from "@/components/ui/QuestionText";
import { Tabs } from "@/components/ui/Tabs";
import { getJudgeAnswerPreset } from "@/lib/sandbox/judge-answer-presets";
import { useLearnState } from "@/lib/state/hooks";
import { MESSAGE_STATUS } from "@/lib/status-presentation";
import type {
  CodeSandboxPayload,
  NodeQuestionPrompt,
  PublicCourseNode,
  UserLlmProvider,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const CHECK_LABELS = ["概念", "边界", "应用", "变式"];

const CHECK_TYPE_LABEL: Record<string, string> = {
  concept: "概念",
  boundary: "边界",
  application: "应用",
};

export interface SocraticChatPaneHandle {
  receiveCodePayload: (payload: SendCodeToTutorPayload) => void;
}

export function SocraticChatPane({
  ref,
  nodes,
  questionsByNode,
}: {
  ref?: Ref<SocraticChatPaneHandle>;
  nodes: PublicCourseNode[];
  questionsByNode: Record<string, NodeQuestionPrompt[]>;
}) {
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
    setUserApiKey,
    clearUserApiKey,
    sendLearnMessage,
    cancelInFlightRequest,
    confirmViewTier3,
  } = useLearnState();

  const [input, setInput] = useState("");
  const [attachedCodeContext, setAttachedCodeContext] = useState<CodeSandboxPayload | undefined>(
    undefined
  );
  const [localError, setLocalError] = useState<{ code?: number; text: string } | null>(null);
  const [showTier3Modal, setShowTier3Modal] = useState(false);
  const [byokInput, setByokInput] = useState("");
  const [byokProvider, setByokProvider] = useState<UserLlmProvider>(userProvider);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const readingPane = useRef<HTMLDivElement>(null);
  const bottomSentinel = useRef<HTMLDivElement>(null);
  const scrollBtnRef = useRef<HTMLButtonElement>(null);
  const isAtBottomRef = useRef(true);

  const node = nodes.find((item) => item.code === activeNodeCode);
  const questions = questionsByNode[activeNodeCode] ?? [];
  const currentQuestion = questions[activeQuestionIndex] ?? questions[0];
  const needsIndependentCheck = nodeProgress[activeNodeCode]?.needsIndependentCheck;
  const remainingTurns = Math.max(0, guestMaxTurns - guestTurnsUsed);
  const canSend = !activeRequest && input.trim().length > 0;

  const judgePreset = getJudgeAnswerPreset({
    questionId: currentQuestion?.questionId,
    checkType: currentQuestion?.checkType,
    nodeTitle: node?.title,
    questionPrompt: currentQuestion?.promptToStudent,
  });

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
            setLocalError({ code: result.code, text: result.message ?? "发送失败，请重试。" });
          }
        });
      } else {
        setInput(draftPrompt);
        setAttachedCodeContext(codeContext);
      }
    },
  }));

  // 监测是否接近底部，避免流式输出时强行抢走用户正在回看的滚动位置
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
    if (pane && messages.length > 1 && isAtBottomRef.current) {
      pane.scrollTo({ top: pane.scrollHeight, behavior: "smooth" });
    }
  }, [messages]);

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
      setLocalError({ code: result.code, text: result.message ?? "发送失败，请重试。" });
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
  };

  return (
    <section aria-label="习题与对话" className="matu-glass-strong flex h-full min-h-0 flex-col overflow-hidden rounded-panel border border-line/90 shadow-card">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-line px-4 py-3 sm:px-5">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="font-mono text-xs font-medium text-brand-ink">{activeNodeCode}</span>
          <h2 className="text-base font-semibold tracking-tight text-ink">{node?.title}</h2>
        </div>
        <fieldset disabled={Boolean(activeRequest)} className="min-w-0 disabled:opacity-70">
          <Tabs
            label="题型"
            size="sm"
            value={String(activeQuestionIndex)}
            onChange={(next) => setActiveQuestionIndex(Number(next))}
            items={questions.map((question, index) => ({
              value: String(index),
              label: CHECK_LABELS[index] ?? CHECK_TYPE_LABEL[question.checkType] ?? question.checkType,
              hint: question.questionId,
            }))}
          />
        </fieldset>
      </div>

      <div className="relative min-h-0 flex-1">
        <div
          ref={readingPane}
          tabIndex={-1}
          className="slim-scroll h-full overflow-y-auto outline-none"
        >
          <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
            <section
              key={currentQuestion?.questionId ?? activeNodeCode}
              className="matu-enter border-b border-line py-4 sm:py-5"
              aria-labelledby="current-question-heading"
            >
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 id="current-question-heading" className="text-sm font-semibold text-brand-ink">
                    当前问题
                  </h3>
                  {currentQuestion && (
                    <Badge tone="neutral" mono>
                      {currentQuestion.questionId}
                    </Badge>
                  )}
                </div>
                {currentHintTier > 0 && (
                  <span className="text-xs text-ink-muted">提示级别 Tier {currentHintTier}</span>
                )}
              </div>
              <div className="text-sm leading-[1.8] break-words whitespace-pre-line text-ink sm:text-base">
                <QuestionText text={currentQuestion?.promptToStudent ?? ""} />
              </div>
              {needsIndependentCheck && (
                <p className="mt-2.5 text-xs leading-relaxed text-warning sm:text-sm">
                  需要在低级别提示（Tier 0–1）下独立通过变式题。
                </p>
              )}
            </section>

            <div role="log" aria-relevant="additions text" aria-label="对话记录" className="space-y-4 py-4 sm:py-5">
              {messages.map((message) => {
                const isUser = message.role === "user";
                const isDraft = message.status === "streaming_draft";
                const belongsToOtherQuestion =
                  Boolean(message.questionId) &&
                  Boolean(currentQuestion?.questionId) &&
                  message.questionId !== currentQuestion?.questionId;

                return (
                  <div
                    key={message.id}
                    className={cn(
                      "matu-enter max-w-[96%] space-y-1.5 transition-opacity duration-200 sm:max-w-[92%]",
                      isUser ? "ml-auto rounded-card bg-brand-soft px-4 py-3" : "border-l-2 border-line pl-4",
                      belongsToOtherQuestion && "opacity-65"
                    )}
                  >
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                      <span className="text-xs font-semibold text-brand-ink">
                        {isUser ? "我的回答" : "导师"}
                      </span>
                      {message.checkType && (
                        <span className="font-mono text-[11px] text-ink-subtle">
                          {CHECK_TYPE_LABEL[message.checkType] ?? message.checkType}
                        </span>
                      )}
                      {message.status !== "completed" && (
                        <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                          <span>{MESSAGE_STATUS[message.status].label}</span>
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
                    <div className="text-sm leading-[1.7] break-words whitespace-pre-wrap text-ink sm:text-[15px]">
                      <QuestionText text={message.content} />
                      {isDraft && <span className="stream-caret" aria-hidden="true" />}
                    </div>
                  </div>
                );
              })}
            </div>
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
            "absolute right-4 bottom-3 inline-flex items-center gap-1.5 rounded-pill border border-line bg-surface/95 px-3 py-1.5 text-xs font-medium text-ink shadow-pop backdrop-blur-sm transition-[opacity,transform,visibility] duration-200 hover:border-brand-line hover:text-brand-ink",
            isAtBottom
              ? "pointer-events-none invisible translate-y-2 opacity-0"
              : "visible translate-y-0 opacity-100"
          )}
        >
          <ArrowDown aria-hidden="true" className="size-3.5" />
          <span>回到底部</span>
        </button>
      </div>

      <form onSubmit={handleSend} className="shrink-0 border-t border-line bg-surface px-4 py-3 sm:px-6">
        <div className="mx-auto max-w-3xl space-y-2">
          {activeRequest && (
            <div className="matu-enter flex flex-wrap items-center justify-between gap-2 rounded-control border border-info-line bg-info-soft px-3 py-2 text-xs text-info">
              <span role="status" className="flex items-center gap-2">
                <Loader2 aria-hidden="true" className="size-3.5 shrink-0 animate-spin" />
                <span>正在评估思路并流式生成苏格拉底追问（完成确认前暂不推进进度）</span>
              </span>
              <button
                type="button"
                onClick={cancelInFlightRequest}
                className="font-medium text-brand-ink hover:underline"
              >
                取消请求
              </button>
            </div>
          )}

          {displayedError && (
            <Alert tone="danger" role="alert">
              <p>{displayedError.text}</p>
              {displayedError.code === 402 && (
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs">
                  <Link href="/review" prefetch={false} className="font-medium underline underline-offset-4">
                    去盲区复习中心
                  </Link>
                </div>
              )}
            </Alert>
          )}

          {/* 评委快捷填入示范回答胶囊 + 剩余体验轮次 */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-subtle">
                <Sparkles aria-hidden="true" className="size-3 text-brand-ink" />
                快捷示范回答：
              </span>
              <button
                type="button"
                disabled={Boolean(activeRequest)}
                onClick={() => {
                  setInput(judgePreset.misconceptionAnswer);
                  setAttachedCodeContext(undefined);
                }}
                className="rounded-pill border border-warning-line bg-warning-soft px-2.5 py-1 text-[11px] font-medium text-warning transition-opacity hover:opacity-85 disabled:opacity-50"
              >
                {judgePreset.misconceptionLabel}
              </button>
              <button
                type="button"
                disabled={Boolean(activeRequest)}
                onClick={() => {
                  setInput(judgePreset.correctAnswer);
                  setAttachedCodeContext(undefined);
                }}
                className="rounded-pill border border-success-line bg-success-soft px-2.5 py-1 text-[11px] font-medium text-success transition-opacity hover:opacity-85 disabled:opacity-50"
              >
                {judgePreset.correctLabel}
              </button>
            </div>
            <span className="num font-mono text-[11px] text-ink-muted">
              {hasUserApiKey ? "自备 Key 模式" : `剩余 ${remainingTurns} / ${guestMaxTurns} 轮`}
            </span>
          </div>

          <textarea
            id="chat-input"
            aria-label="我的回答"
            rows={2}
            value={input}
            maxLength={4000}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (
                (event.metaKey || event.ctrlKey) &&
                event.key === "Enter" &&
                !event.nativeEvent.isComposing &&
                event.keyCode !== 229
              ) {
                event.preventDefault();
                void handleSend(event);
              }
            }}
            placeholder="写下你的判断依据、边界分析，或直接点击上方示范胶囊 / 右侧代码台联动发送"
            className="matu-autogrow block w-full resize-y rounded-control border border-line bg-canvas px-3.5 py-2 text-sm leading-relaxed text-ink placeholder:text-ink-subtle transition-colors duration-150 focus:border-brand focus:outline-none sm:text-base"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={Boolean(activeRequest)}
                onClick={() => setShowTier3Modal(true)}
                className={buttonClass({ variant: "ghost", size: "sm", className: "-ml-2" })}
              >
                <Eye aria-hidden="true" className="size-4" />
                查看解析
              </button>
              <details
                open={shouldHighlightByok}
                className="inline-block"
              >
                <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded-control px-2 py-1 text-xs font-medium text-ink-muted hover:text-brand-ink [&::-webkit-details-marker]:hidden">
                  <KeyRound aria-hidden="true" className="size-3.5" />
                  {hasUserApiKey ? "已启自备 Key" : "自备 API Key"}
                </summary>
                <div className="mt-2 flex flex-wrap items-center gap-2 rounded-control border border-line bg-surface-muted/80 p-2.5">
                  <select
                    aria-label="模型服务商"
                    value={byokProvider}
                    onChange={(e) => setByokProvider(e.target.value as UserLlmProvider)}
                    className="h-8 rounded-control border border-line bg-surface px-2 text-xs text-ink"
                  >
                    <option value="dashscope">阿里云百炼</option>
                    <option value="deepseek">DeepSeek</option>
                  </select>
                  <input
                    type="password"
                    value={byokInput}
                    onChange={(e) => setByokInput(e.target.value)}
                    placeholder="sk-...（仅存内存，不落盘）"
                    className="h-8 w-full min-w-0 rounded-control border border-line bg-surface px-2.5 font-mono text-xs text-ink sm:w-auto sm:min-w-[11rem] sm:flex-1"
                  />
                  <button
                    type="button"
                    onClick={handleSaveByok}
                    disabled={!byokInput.trim()}
                    className={buttonClass({ size: "sm" })}
                  >
                    启用
                  </button>
                  {hasUserApiKey && (
                    <button
                      type="button"
                      onClick={clearUserApiKey}
                      className={buttonClass({ variant: "ghost", size: "sm" })}
                    >
                      清除
                    </button>
                  )}
                </div>
              </details>
            </div>

            <div className="flex items-center gap-2.5">
              {input.length >= 3800 && (
                <span className="num font-mono text-xs text-ink-muted">{input.length} / 4000</span>
              )}
              <kbd className="hidden rounded-chip border border-line bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] text-ink-subtle sm:inline-block">
                Ctrl/⌘ + Enter
              </kbd>
              <button type="submit" disabled={!canSend} className={buttonClass({ size: "sm" })}>
                发送回答
                <ArrowUp aria-hidden="true" className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </form>

      {showTier3Modal && (
        <Dialog
          open
          onClose={() => setShowTier3Modal(false)}
          title="查看 Tier 3 核心解析？"
          description="确认后将请求 AI 拆解本题核心结论，同时清除当前题型通过证据；需在低级别提示下独立通过一道变式题才能恢复掌握认证。"
          footer={
            <>
              <button
                type="button"
                onClick={() => setShowTier3Modal(false)}
                className={buttonClass({ variant: "secondary" })}
              >
                再想一想
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowTier3Modal(false);
                  void confirmViewTier3();
                }}
                className={buttonClass()}
              >
                确认查看解析
              </button>
            </>
          }
        />
      )}
    </section>
  );
}
