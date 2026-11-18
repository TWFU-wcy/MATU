"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Eye, Loader2, RefreshCw } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { QuestionText } from "@/components/ui/QuestionText";
import { Tabs } from "@/components/ui/Tabs";
import { MOCK_QUESTIONS_BY_NODE, SQL_CURRICULUM_NODES } from "@/lib/mock-curriculum";
import { useDemoControls, useLearnState } from "@/lib/state/hooks";
import { MESSAGE_STATUS } from "@/lib/status-presentation";
import type { NodeQuestionPrompt, PublicCourseNode } from "@/lib/types";
import { cn } from "@/lib/utils";

const CHECK_LABELS = ["概念", "边界", "应用", "变式"];

const CHECK_TYPE_LABEL: Record<string, string> = {
  concept: "概念",
  boundary: "边界",
  application: "应用",
};

export function SocraticChatPane({
  nodes = SQL_CURRICULUM_NODES,
  questionsByNode = MOCK_QUESTIONS_BY_NODE,
}: {
  nodes?: PublicCourseNode[];
  questionsByNode?: Record<string, NodeQuestionPrompt[]>;
} = {}) {
  const {
    activeNodeCode,
    activeQuestionIndex,
    setActiveQuestionIndex,
    currentHintTier,
    messages,
    activeRequest,
    nodeProgress,
    sendLearnMessage,
    recoverInFlightRequest,
    cancelInFlightRequest,
    confirmViewTier3,
  } = useLearnState();
  const { simulatedChatOutcome } = useDemoControls();

  const [input, setInput] = useState("");
  const [errorBanner, setErrorBanner] = useState<{ code?: number; text: string } | null>(null);
  const [showTier3Modal, setShowTier3Modal] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const readingPane = useRef<HTMLDivElement>(null);
  const bottomSentinel = useRef<HTMLDivElement>(null);
  const scrollBtnRef = useRef<HTMLButtonElement>(null);
  const isAtBottomRef = useRef(true);

  const node = nodes.find((item) => item.code === activeNodeCode);
  const questions = questionsByNode[activeNodeCode] ?? [];
  const currentQuestion = questions[activeQuestionIndex] ?? questions[0];
  const needsIndependentCheck = nodeProgress[activeNodeCode]?.needsIndependentCheck;
  const canSend = !activeRequest && input.trim().length > 0;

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

  const handleSend = (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSend) return;
    const result = sendLearnMessage(input, simulatedChatOutcome);
    if (!result.ok) {
      setErrorBanner({ code: result.code, text: result.message ?? "发送失败" });
      return;
    }

    setErrorBanner(null);
    setInput("");
    isAtBottomRef.current = true;
    setIsAtBottom(true);
  };

  return (
    <section aria-label="习题与对话" className="flex h-full min-h-0 flex-col overflow-hidden rounded-panel border border-line bg-surface shadow-card">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-5 gap-y-3 border-b border-line px-4 py-3.5 sm:px-7">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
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
              label: CHECK_LABELS[index] ?? question.checkType,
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
          <div className="mx-auto w-full max-w-3xl px-4 sm:px-7 lg:px-9">
            <section
              key={currentQuestion?.questionId ?? activeNodeCode}
              className="matu-enter border-b border-line py-5 sm:py-7"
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
              <div className="text-base leading-[1.8] break-words whitespace-pre-line text-ink sm:text-[17px]">
                <QuestionText text={currentQuestion?.promptToStudent ?? ""} />
              </div>
              {needsIndependentCheck && (
                <p className="mt-3 text-sm leading-relaxed text-warning">
                  需要在低级别提示（Tier 0–1）下独立通过变式题。
                </p>
              )}
            </section>

            <div role="log" aria-relevant="additions text" aria-label="对话记录" className="space-y-5 py-5 sm:py-6">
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
                      "matu-enter max-w-[96%] space-y-1.5 transition-opacity duration-200 sm:max-w-[90%]",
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
                    <div className="text-base leading-[1.7] break-words whitespace-pre-wrap text-ink">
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
            "absolute right-5 bottom-4 inline-flex items-center gap-1.5 rounded-pill border border-line bg-surface/95 px-3 py-1.5 text-xs font-medium text-ink shadow-pop backdrop-blur-sm transition-[opacity,transform,visibility] duration-200 hover:border-brand-line hover:text-brand-ink",
            isAtBottom
              ? "pointer-events-none invisible translate-y-2 opacity-0"
              : "visible translate-y-0 opacity-100"
          )}
        >
          <ArrowDown aria-hidden="true" className="size-3.5" />
          <span>回到底部</span>
        </button>
      </div>

      <form onSubmit={handleSend} className="shrink-0 border-t border-line bg-surface px-4 py-3.5 sm:px-7">
        <div className="mx-auto max-w-3xl space-y-2.5">
          {activeRequest && (
            <div className="matu-enter flex flex-wrap items-center justify-between gap-2 rounded-control border border-info-line bg-info-soft px-3 py-2 text-xs text-info sm:text-sm">
              <span role="status" className="flex items-center gap-2">
                <Loader2 aria-hidden="true" className="size-4 shrink-0 animate-spin" />
                <span>
                  {simulatedChatOutcome === "stream_disconnect"
                    ? `在途请求 ${activeRequest.requestId}（预占 1 轮）：连接中断或页面恢复中`
                    : "正在生成回复（预占 1 轮，完成事件前暂不推进进度）"}
                </span>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {simulatedChatOutcome === "stream_disconnect" && (
                  <>
                    <button
                      type="button"
                      onClick={() => recoverInFlightRequest(true)}
                      className="inline-flex items-center gap-1 font-medium text-brand-ink hover:underline"
                    >
                      <RefreshCw aria-hidden="true" className="size-3.5" />
                      查询并恢复完成
                    </button>
                    <button
                      type="button"
                      onClick={() => recoverInFlightRequest(false)}
                      className="font-medium text-ink-muted hover:underline"
                    >
                      模拟失败释放
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={cancelInFlightRequest}
                  className="font-medium text-brand-ink hover:underline"
                >
                  取消请求
                </button>
              </div>
            </div>
          )}

          {errorBanner && (
            <Alert tone="danger" role="alert">
              {errorBanner.text}
              {errorBanner.code === 402 && (
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
                  <Link href="/billing" className="font-medium underline underline-offset-4">
                    查看算力额度
                  </Link>
                  <Link href="/review" className="font-medium underline underline-offset-4">
                    去盲区复习
                  </Link>
                </div>
              )}
            </Alert>
          )}

          <label htmlFor="chat-input" className="block text-sm font-semibold text-ink">
            我的回答
          </label>
          <textarea
            id="chat-input"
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
                handleSend(event);
              }
            }}
            placeholder="写下你的判断依据，或用 SQL 表达思路"
            className="matu-autogrow block w-full resize-y rounded-control border border-line bg-canvas px-3.5 py-2.5 text-base leading-relaxed text-ink placeholder:text-ink-subtle transition-colors duration-150 focus:border-brand focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={Boolean(activeRequest)}
              onClick={() => setShowTier3Modal(true)}
              className={buttonClass({ variant: "ghost", size: "sm", className: "-ml-2" })}
            >
              <Eye aria-hidden="true" className="size-4" />
              查看解析
            </button>
            <div className="flex items-center gap-3">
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
          title="查看核心解析？"
          description="查看解析后，将清除当前题型通过证据，并需要独立通过一道变式题才能恢复掌握认证。"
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
                  confirmViewTier3();
                  setShowTier3Modal(false);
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
