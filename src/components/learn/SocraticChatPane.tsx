"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Eye, Loader2 } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { buttonClass } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { QuestionText } from "@/components/ui/QuestionText";
import { Tabs } from "@/components/ui/Tabs";
import { MOCK_QUESTIONS_BY_NODE, SQL_CURRICULUM_NODES } from "@/lib/mock-curriculum";
import { useMockState } from "@/lib/mock-state";
import { MESSAGE_STATUS } from "@/lib/status-presentation";
import { cn } from "@/lib/utils";

const CHECK_LABELS = ["概念", "边界", "应用", "变式"];

export function SocraticChatPane() {
  const {
    activeNodeCode,
    activeQuestionIndex,
    setActiveQuestionIndex,
    currentHintTier,
    messages,
    activeRequest,
    simulatedChatOutcome,
    nodeProgress,
    sendLearnMessage,
    cancelInFlightRequest,
    confirmViewTier3,
  } = useMockState();

  const [input, setInput] = useState("");
  const [errorBanner, setErrorBanner] = useState<{ code?: number; text: string } | null>(null);
  const [showTier3Modal, setShowTier3Modal] = useState(false);
  const readingPane = useRef<HTMLDivElement>(null);

  const node = SQL_CURRICULUM_NODES.find((item) => item.code === activeNodeCode);
  const questions = MOCK_QUESTIONS_BY_NODE[activeNodeCode] ?? [];
  const currentQuestion = questions[activeQuestionIndex] ?? questions[0];
  const needsIndependentCheck = nodeProgress[activeNodeCode]?.needsIndependentCheck;
  const canSend = !activeRequest && input.trim().length > 0;

  useEffect(() => {
    const pane = readingPane.current;
    if (pane && messages.length > 1) pane.scrollTop = pane.scrollHeight;
  }, [messages]);

  useEffect(() => {
    const pane = readingPane.current;
    if (pane) pane.scrollTop = 0;
  }, [activeNodeCode, activeQuestionIndex]);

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
            }))}
          />
        </fieldset>
      </div>

      <div ref={readingPane} className="slim-scroll min-h-0 flex-1 lg:overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl px-4 sm:px-7 lg:px-9">
          <section className="border-b border-line py-5 sm:py-7" aria-labelledby="current-question-heading">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <h3 id="current-question-heading" className="text-sm font-semibold text-brand-ink">当前问题</h3>
              {currentHintTier > 0 && <span className="text-xs text-ink-muted">提示级别 {currentHintTier}</span>}
            </div>
            <div className="text-base leading-[1.8] break-words whitespace-pre-line text-ink sm:text-[17px]">
              <QuestionText text={currentQuestion?.promptToStudent ?? ""} />
            </div>
            {needsIndependentCheck && (
              <p className="mt-3 text-sm leading-relaxed text-warning">需要在低级别提示（Tier 0–1）下独立通过变式题。</p>
            )}
          </section>

          <div role="log" aria-relevant="additions text" aria-label="对话记录" className="space-y-5 py-5 sm:py-6">
            {messages.map((message) => {
              const isUser = message.role === "user";
              const isDraft = message.status === "streaming_draft";
              return (
                <div
                  key={message.id}
                  className={cn(
                    "max-w-[96%] space-y-1.5 sm:max-w-[90%]",
                    isUser ? "ml-auto rounded-card bg-brand-soft px-4 py-3" : "border-l-2 border-line pl-4"
                  )}
                >
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                    <span className="text-xs font-semibold text-brand-ink">{isUser ? "我的回答" : "导师"}</span>
                    {message.status !== "completed" && (
                      <span className="text-xs text-ink-muted">{MESSAGE_STATUS[message.status].label}</span>
                    )}
                  </div>
                  <p className="text-base leading-[1.7] break-words whitespace-pre-wrap text-ink">
                    {message.content}
                    {isDraft && <span className="stream-caret" aria-hidden="true" />}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <form onSubmit={handleSend} className="shrink-0 border-t border-line bg-surface px-4 py-3.5 sm:px-7">
        <div className="mx-auto max-w-3xl space-y-2.5">
          {activeRequest && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-muted">
              <span role="status" className="flex items-center gap-2">
                <Loader2 aria-hidden="true" className="size-4 animate-spin text-brand" />
                {simulatedChatOutcome === "stream_disconnect" ? "连接已中断，可在演示面板模拟恢复。" : "正在生成回复"}
              </span>
              <button type="button" onClick={cancelInFlightRequest} className="font-medium text-brand-ink hover:underline">
                取消请求
              </button>
            </div>
          )}

          {errorBanner && (
            <Alert tone="danger" role="alert">
              {errorBanner.text}
              {errorBanner.code === 402 && (
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
                  <Link href="/billing" className="font-medium underline underline-offset-4">查看算力额度</Link>
                  <Link href="/review" className="font-medium underline underline-offset-4">去盲区复习</Link>
                </div>
              )}
            </Alert>
          )}

          <label htmlFor="chat-input" className="block text-sm font-semibold text-ink">我的回答</label>
          <textarea
            id="chat-input"
            rows={2}
            value={input}
            maxLength={4000}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === "Enter" && !event.nativeEvent.isComposing) {
                handleSend(event);
              }
            }}
            placeholder="写下你的判断依据，或用 SQL 表达思路"
            className="block w-full resize-y rounded-control border border-line bg-canvas px-3.5 py-2.5 text-base leading-relaxed text-ink placeholder:text-ink-subtle"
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
              {input.length >= 3800 && <span className="num font-mono text-xs text-ink-muted">{input.length} / 4000</span>}
              <button type="submit" disabled={!canSend} className={buttonClass({ size: "sm" })} title="Ctrl / ⌘ + Enter">
                发送回答
                <ArrowUp aria-hidden="true" className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </form>

      <Dialog
        open={showTier3Modal}
        onClose={() => setShowTier3Modal(false)}
        title="查看核心解析？"
        description="查看解析后，需要独立通过一道变式题才能取得掌握证据。"
        footer={
          <>
            <button type="button" onClick={() => setShowTier3Modal(false)} className={buttonClass({ variant: "secondary" })}>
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
    </section>
  );
}
