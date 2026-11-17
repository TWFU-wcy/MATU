"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertCircle,
  Bot,
  Eye,
  FlaskConical,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Tabs } from "@/components/ui/Tabs";
import { MOCK_QUESTIONS_BY_NODE } from "@/lib/mock-curriculum";
import { useMockState } from "@/lib/mock-state";
import { MESSAGE_STATUS } from "@/lib/status-presentation";
import { MockChatOutcome } from "@/lib/types";
import { cn } from "@/lib/utils";

const OUTCOME_OPTIONS: { value: MockChatOutcome; label: string }[] = [
  { value: "pass_step", label: "通过当前检查点" },
  { value: "misconception_stuck", label: "暴露误区 → stuck & 盲区" },
  { value: "need_tier2_or_tier3", label: "无进展 → 升级 Hint Tier" },
  { value: "invalid_schema_release", label: "评估异常 → 释放预占" },
  { value: "stream_disconnect", label: "断流挂起 → 测试恢复/取消" },
  { value: "insufficient_quota", label: "402 额度不足拦截" },
];

const TIER_LABELS: Record<number, string> = {
  0: "Tier 0 · 概念唤醒",
  1: "Tier 1 · 矛盾定位",
  2: "Tier 2 · 结构脚手架",
  3: "Tier 3 · 核心解析",
};

const CHECK_LABELS: Record<string, string> = {
  concept: "概念解释 · 30分",
  boundary: "边界判断 · 30分",
  application: "变式应用 · 40分",
};

const CHECK_TONE: Record<string, "brand" | "info" | "warning"> = {
  concept: "brand",
  boundary: "info",
  application: "warning",
};

export function SocraticChatPane({
  externalError,
  onClearExternalError,
}: {
  externalError: string;
  onClearExternalError: () => void;
}) {
  const {
    activeNodeCode,
    activeQuestionIndex,
    setActiveQuestionIndex,
    currentHintTier,
    noProgressCount,
    messages,
    activeRequest,
    nodeProgress,
    sendLearnMessage,
    recoverInFlightRequest,
    cancelInFlightRequest,
    confirmViewTier3,
  } = useMockState();

  const [input, setInput] = useState("");
  const [outcome, setOutcome] = useState<MockChatOutcome>("pass_step");
  const [errorBanner, setErrorBanner] = useState<{ code?: number; text: string } | null>(null);
  const [showTier3Modal, setShowTier3Modal] = useState(false);

  const questions = MOCK_QUESTIONS_BY_NODE[activeNodeCode] ?? [];
  const currentQuestion = questions[activeQuestionIndex] ?? questions[0];
  const curProg = nodeProgress[activeNodeCode];
  const canSend = input.trim().length > 0 && input.length <= 4000;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    onClearExternalError();
    const res = sendLearnMessage(input, outcome);
    if (!res.ok) {
      setErrorBanner({ code: res.code, text: res.message ?? "发送失败" });
      return;
    }
    setErrorBanner(res.message ? { text: res.message } : null);
    setInput("");
  };

  const questionTabs = questions.map((q, idx) => ({
    value: String(idx),
    label:
      q.checkType === "concept"
        ? "概念"
        : q.checkType === "boundary"
          ? "边界"
          : idx === 2
            ? "应用1"
            : "变式2",
  }));

  return (
    <section className="flex h-full min-h-[520px] flex-col overflow-hidden rounded-card border border-line bg-surface">
      <div className="shrink-0 space-y-2.5 border-b border-line bg-surface-muted/50 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-chip bg-brand px-2 py-0.5 font-mono text-[12px] font-semibold text-on-brand">
              {currentQuestion?.questionId}
            </span>
            <Badge tone={CHECK_TONE[currentQuestion?.checkType ?? "concept"]}>
              {CHECK_LABELS[currentQuestion?.checkType ?? "concept"]}
            </Badge>
            <Badge tone="warning">
              {TIER_LABELS[currentHintTier]}
              <span className="num opacity-80">无进展 {noProgressCount}</span>
            </Badge>
          </div>

          <Tabs
            label="检查点"
            size="sm"
            value={String(activeQuestionIndex)}
            onChange={(next) => setActiveQuestionIndex(Number(next))}
            items={questionTabs}
          />
        </div>

        <div className="rounded-control border border-line bg-surface px-3.5 py-2.5 text-[13px] leading-relaxed text-ink">
          <div className="mb-1 flex items-center gap-1.5 font-mono text-[12px] uppercase tracking-[0.12em] text-ink-subtle">
            <Sparkles aria-hidden="true" className="h-3 w-3" />
            <span>当前挑战题面</span>
          </div>
          {currentQuestion?.promptToStudent}
        </div>

        {curProg?.needsIndependentCheck && (
          <div className="rounded-control border-l-2 border-warning bg-warning-soft px-3 py-2 text-[12px] leading-relaxed text-warning">
            提示依赖提醒：你此前查看过 Tier 2/3 解析，需在 <strong>Tier 0/1</strong> 下独立答对{" "}
            <span className="font-mono font-semibold">{questions[3]?.questionId}</span>
            ，方可清除依赖并点亮 mastered。
          </div>
        )}
      </div>

      {activeRequest && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-warning-line bg-warning-soft px-4 py-2 text-[12px] text-warning">
          <div className="flex items-center gap-2">
            <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
            <span>
              请求 <span className="font-mono">{activeRequest.requestId}</span> 处理中（已原子预占{" "}
              <strong className="font-mono">{activeRequest.sourceKind}</strong> 1 轮，等待服务端确认）
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => recoverInFlightRequest(true)}
              className={buttonClass({ variant: "success", size: "sm" })}
            >
              <RefreshCw aria-hidden="true" className="h-3 w-3" />
              恢复（已结算）
            </button>
            <button
              type="button"
              onClick={() => recoverInFlightRequest(false)}
              className={buttonClass({ variant: "secondary", size: "sm" })}
            >
              恢复（过期释放）
            </button>
            <button
              type="button"
              onClick={cancelInFlightRequest}
              className={buttonClass({ variant: "danger", size: "sm" })}
            >
              <XCircle aria-hidden="true" className="h-3 w-3" />
              取消并退回
            </button>
          </div>
        </div>
      )}

      <div
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-label="对话记录"
        className="slim-scroll flex-1 space-y-3.5 overflow-y-auto px-4 py-4"
      >
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          const statusMeta = MESSAGE_STATUS[msg.status];
          const isDraft = msg.status === "streaming_draft";
          const isFailed = msg.status === "failed" || msg.status === "cancelled";

          return (
            <div key={msg.id} className={cn("flex flex-col gap-1", isUser ? "items-end" : "items-start")}>
              <div className={cn("flex max-w-[90%] items-start gap-2", isUser && "flex-row-reverse")}>
                {!isUser && (
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line bg-surface-muted text-ink-muted">
                    <Bot aria-hidden="true" className="h-3.5 w-3.5" />
                  </span>
                )}
                <div
                  className={cn(
                    "rounded-card px-3.5 py-2.5 text-[13px] leading-relaxed",
                    isUser
                      ? "border border-brand-line bg-brand-soft text-ink"
                      : isDraft
                        ? "border border-info-line bg-info-soft text-ink"
                        : isFailed
                          ? "border border-danger-line bg-danger-soft text-ink"
                          : "border border-line bg-surface text-ink"
                  )}
                >
                  {msg.content}
                  {isDraft && <span className="stream-caret" aria-hidden="true" />}
                </div>
              </div>
              <span className={cn("px-8 text-[12px] text-ink-subtle", isUser && "pr-1")}>
                <span className="num">{msg.createdAt}</span>
                {" · "}
                {statusMeta.label}
              </span>
            </div>
          );
        })}
      </div>

      {(errorBanner || externalError) && (
        <div
          role="alert"
          className="mx-4 mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-control border border-danger-line border-l-2 border-l-danger bg-danger-soft px-3 py-2 text-[12px] text-danger"
        >
          <div className="flex items-center gap-2">
            <AlertCircle aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span>{externalError || errorBanner?.text}</span>
          </div>
          {errorBanner?.code === 402 && (
            <div className="flex gap-1.5">
              <Link href="/billing" className={buttonClass({ size: "sm" })}>
                购买 ¥9.9 算力包
              </Link>
              <Link href="/review" className={buttonClass({ variant: "secondary", size: "sm" })}>
                去盲区复习
              </Link>
            </div>
          )}
        </div>
      )}

      <form onSubmit={handleSend} className="shrink-0 space-y-2.5 border-t border-line bg-surface-muted/50 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 rounded-control border border-line bg-surface px-2 py-1 text-[12px] text-ink-subtle">
            <FlaskConical aria-hidden="true" className="h-3 w-3 text-ink-subtle" />
            <label htmlFor="mock-outcome">Mock 响应</label>
            <select
              id="mock-outcome"
              value={outcome}
              onChange={(e) => setOutcome(e.target.value as MockChatOutcome)}
              className="cursor-pointer bg-transparent font-medium text-ink focus:outline-none"
            >
              {OUTCOME_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="num font-mono text-[12px] text-ink-subtle">{input.length} / 4000</span>
            <button
              type="button"
              onClick={() => setShowTier3Modal(true)}
              className={buttonClass({ variant: "secondary", size: "sm" })}
            >
              <Eye aria-hidden="true" className="h-3.5 w-3.5" />
              <span>查看核心解析（Tier 3）</span>
            </button>
          </div>
        </div>

        <div className="flex gap-2">
          <label htmlFor="chat-input" className="sr-only">
            你的回答
          </label>
          <textarea
            id="chat-input"
            rows={2}
            value={input}
            maxLength={4000}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && canSend) {
                e.preventDefault();
                handleSend(e);
              }
            }}
            placeholder="用自己的话写出你的判断依据或 SQL 表达式（留空提交可测试 422 校验）…"
            className="flex-1 resize-none rounded-control border border-line-strong/70 bg-surface px-3.5 py-2.5 text-[13px] text-ink placeholder:text-ink-subtle transition-colors duration-150 hover:border-line-strong focus:border-brand focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand"
          />
          <button
            type="submit"
            disabled={!canSend}
            className={buttonClass({ className: "self-end", size: "lg" })}
          >
            <Send aria-hidden="true" className="h-4 w-4" />
            <span>发送</span>
          </button>
        </div>
        <p className="text-[12px] text-ink-subtle">⌘ / Ctrl + Enter 快速发送；单次上限 4000 字。</p>
      </form>

      <Dialog
        open={showTier3Modal}
        onClose={() => setShowTier3Modal(false)}
        title="确认查看核心解析（Tier 3）？"
        description="查看解析后系统会记录提示依赖，当前节点暂不点亮为 mastered。"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowTier3Modal(false)}
              className={buttonClass({ variant: "secondary", size: "md" })}
            >
              我再想想
            </button>
            <button
              type="button"
              onClick={() => {
                confirmViewTier3();
                setShowTier3Modal(false);
              }}
              className={buttonClass({ size: "md" })}
            >
              确认查看解析
            </button>
          </>
        }
      >
        <p className="text-[13px] leading-relaxed text-ink-muted">
          系统会记录{" "}
          <code className="rounded-chip bg-surface-muted px-1.5 py-0.5 font-mono text-[12px]">
            needs_independent_check=true
          </code>
          ，当前节点暂不点亮为{" "}
          <code className="rounded-chip bg-surface-muted px-1.5 py-0.5 font-mono text-[12px]">
            mastered
          </code>
          ，需在 Tier 0/1 下独立答对新变式题才算掌握。
        </p>
      </Dialog>
    </section>
  );
}