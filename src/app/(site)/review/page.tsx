"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Inbox,
  KeyRound,
  Lightbulb,
  Loader2,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Textarea } from "@/components/ui/Field";
import { PageContainer, PageHeader } from "@/components/ui/PageContainer";
import { QuestionText } from "@/components/ui/QuestionText";
import type { ActiveReviewState } from "@/lib/state/client-adapter";
import { buildReviewSampleAnswer } from "@/lib/review-sample-answers";
import { IS_DEMO_MODE } from "@/lib/state/demo-config";
import { useDemoControls, useIsHydrated, useLearnState, useReviewState } from "@/lib/state/hooks";
import type { UserLlmProvider } from "@/lib/types";
import { cn } from "@/lib/utils";

const REVIEW_STAGES = [
  { days: 1, label: "次日" },
  { days: 3, label: "3 天" },
  { days: 7, label: "7 天" },
  { days: 14, label: "14 天" },
];

function ReviewVerdictBadge({ review }: { review: ActiveReviewState }) {
  if (review.verdict === "pass") {
    return (
      <Badge tone="success" mono>
        <CheckCircle2 aria-hidden="true" className="h-3 w-3" />
        PASS · 已消除
      </Badge>
    );
  }
  if (review.verdict === "fail") {
    return (
      <Badge tone="danger" mono>
        <XCircle aria-hidden="true" className="h-3 w-3" />
        FAIL · 未消除
      </Badge>
    );
  }
  return (
    <Badge tone="warning" mono>
      <XCircle aria-hidden="true" className="h-3 w-3" />
      证据不足 · 次日再来
    </Badge>
  );
}

export default function ReviewPage() {
  const isHydrated = useIsHydrated();
  const {
    guestMaxTurns,
    guestTurnsUsed,
    hasUserApiKey,
    userProvider,
    setUserApiKey,
    clearUserApiKey,
  } = useLearnState();
  const { misconceptions, activeReview, seedSampleMisconception, submitReviewWithAI } =
    useReviewState();
  const { toggleSampleDueMisconception } = useDemoControls();

  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string; code?: number } | null>(
    null
  );
  const [byokOpen, setByokOpen] = useState(false);
  const [byokInput, setByokInput] = useState("");
  const [byokProvider, setByokProvider] = useState<UserLlmProvider>(userProvider);

  const remainingTurns = Math.max(0, guestMaxTurns - guestTurnsUsed);
  const dueList = misconceptions.filter((m) => m.isDueToday);
  const isReviewing = activeReview?.status === "running";
  const shouldHighlightByok =
    feedback?.ok === false &&
    (feedback.code === 402 || feedback.code === 429 || feedback.code === 503);

  const handleSeedSample = () => {
    const res = seedSampleMisconception();
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handleSaveByok = () => {
    if (!byokInput.trim()) return;
    setUserApiKey(byokInput.trim(), byokProvider);
    setByokInput("");
    setFeedback({ ok: true, text: "已启用自备 API Key（仅存当前内存，刷新页面即失效）。" });
  };

  const handleFillSample = (item: {
    id: string;
    mistakeKey: string;
    summary: string;
    questionPrompt?: string;
  }) => {
    setDraftAnswers((prev) => ({ ...prev, [item.id]: buildReviewSampleAnswer(item).text }));
  };

  const handleSubmit = async (item: { id: string }) => {
    setFeedback(null);
    const res = await submitReviewWithAI(item.id, draftAnswers[item.id] ?? "");
    if (!res.ok) {
      const isPreflight =
        res.code === 402 ||
        res.code === 409 ||
        res.code === 422 ||
        res.code === 429 ||
        res.code === 503 ||
        res.code === 404;
      if (isPreflight) {
        setFeedback({ ok: false, code: res.code, text: res.message ?? "提交失败，请稍后重试。" });
        if (res.code === 402 || res.code === 429 || res.code === 503) {
          setByokOpen(true);
        }
      }
      return;
    }
    setDraftAnswers((prev) => {
      const next = { ...prev };
      delete next[item.id];
      return next;
    });
  };

  return (
    <PageContainer width="narrow" className="space-y-6">
      <PageHeader
        title="盲区复习中心"
        description="写出修正后的判断，AI 复查通过后自动按 1 → 3 → 7 → 14 天推进复习节奏。"
        actions={
          IS_DEMO_MODE && (
            <button
              type="button"
              onClick={toggleSampleDueMisconception}
              className={buttonClass({ variant: "ghost", size: "md" })}
              title="演示用：切换到期盲区样本"
            >
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              <span>{misconceptions.length > 0 ? "清空盲区（测空态）" : "注入 1 条到期盲区"}</span>
              <span className="rounded-chip border border-line px-1 font-mono text-[12px] text-ink-subtle">
                DEMO
              </span>
            </button>
          )
        }
        meta={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ol
              aria-label="复习间隔阶梯"
              className="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted"
            >
              <span className="mr-1 font-medium text-ink-muted">复习节奏：</span>
              {REVIEW_STAGES.map((stage, idx) => (
                <li key={stage.days} className="flex items-center gap-1.5">
                  <span className="num rounded-pill border border-line-strong/55 bg-surface px-2.5 py-0.5 font-mono text-xs font-medium text-ink shadow-xs">
                    {stage.label}
                  </span>
                  {idx < REVIEW_STAGES.length - 1 && (
                    <span aria-hidden="true" className="font-medium text-ink-muted">→</span>
                  )}
                </li>
              ))}
            </ol>

            <button
              type="button"
              onClick={() => setByokOpen((prev) => !prev)}
              className={cn(
                "inline-flex items-center gap-1.5 text-xs font-medium transition-colors",
                shouldHighlightByok
                  ? "text-warning"
                  : hasUserApiKey
                    ? "text-success"
                    : "text-ink-subtle hover:text-brand-ink"
              )}
            >
              <KeyRound aria-hidden="true" className="h-3.5 w-3.5" />
              <span>{hasUserApiKey ? "自备 Key 已启用" : "自备 API Key"}</span>
            </button>
          </div>
        }
      />

      {feedback && (
        <Alert tone={feedback.ok ? "success" : "warning"} role="status">
          {feedback.text}
        </Alert>
      )}

      {byokOpen && (
        <div
          className={cn(
            "matu-enter matu-glass-strong rounded-card border px-4 py-3 shadow-card",
            shouldHighlightByok ? "border-warning-line" : "border-line/90"
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
            <span>仅存当前浏览器内存，刷新即失效</span>
            <button
              type="button"
              onClick={() => setByokOpen(false)}
              className="text-ink-subtle hover:text-ink"
            >
              收起
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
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
            aria-label="自备 API Key"
            value={byokInput}
            onChange={(e) => setByokInput(e.target.value)}
            placeholder="sk-...（仅存内存，不落盘）"
            className="h-8 w-full min-w-0 rounded-control border border-line bg-surface px-2.5 font-mono text-xs text-ink sm:w-auto sm:min-w-[12rem] sm:flex-1"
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
        </div>
      )}

      {activeReview?.status === "completed" && (
        <Card padding="none" className="matu-enter overflow-hidden border-brand-line">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface-muted/50 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-chip bg-brand px-2 py-0.5 font-mono text-[12px] font-semibold text-on-brand">
                {activeReview.nodeCode}
              </span>
              <span className="text-[14px] font-semibold text-ink">{activeReview.nodeTitle}</span>
              <span className="text-[12px] text-ink-subtle">AI 复查结果</span>
            </div>
            <ReviewVerdictBadge review={activeReview} />
          </div>
          <div className="space-y-3 px-4 py-4">
            {activeReview.rationale && (
              <p className="text-[13px] leading-relaxed text-ink-muted">
                <span className="font-medium text-ink">判定依据：</span>
                {activeReview.rationale}
              </p>
            )}
            <div className="rounded-control border-l-2 border-brand bg-surface-muted/70 px-3 py-2.5 text-[13px] leading-relaxed text-ink">
              <div className="mb-1 flex items-center gap-1.5 font-mono text-[12px] uppercase tracking-[0.12em] text-ink-subtle">
                <Sparkles aria-hidden="true" className="h-3 w-3" />
                <span>AI 导师复查反馈</span>
              </div>
              <div className="whitespace-pre-line">
                <QuestionText text={activeReview.draftText} />
              </div>
            </div>
            <p className="text-[12px] text-ink-subtle">
              {activeReview.verdict === "pass"
                ? `已确认消除该误区，复习间隔自动推进至 ${activeReview.nextReviewDate ?? "下一阶梯"}。`
                : `本次未确认消除误区，复习节奏已重置（下次：${activeReview.nextReviewDate ?? "次日"}），建议先回学习工作台巩固再来。`}
            </p>
          </div>
        </Card>
      )}

      {!isHydrated ? (
        <div className="matu-glass-strong flex min-h-48 items-center justify-center rounded-card border border-line/90 p-8 shadow-card">
          <p className="text-sm text-ink-muted">正在加载复习队列…</p>
        </div>
      ) : dueList.length === 0 ? (
        <EmptyState
          title="今日暂无到期旧盲区"
          icon={<Inbox aria-hidden="true" className="h-6 w-6" />}
          description={
            <>
              今日无到期盲区时不会消耗共享体验额度。你可以前往工作台学习触发误区，
              {IS_DEMO_MODE
                ? "或用下方按钮注入一条样本，直接体验真实 AI 复查。"
                : "或先用「NULL = NULL」典型样本体验一次真 AI 复查。"}
            </>
          }
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Link
                href="/learn"
                prefetch={false}
                className={buttonClass({ variant: "inverse", size: "md" })}
              >
                <span>去工作台答题触发误区</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={handleSeedSample}
                className={buttonClass({ variant: "secondary", size: "md" })}
              >
                <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
                <span>一键体验典型盲区复查（NULL = NULL）</span>
              </button>
            </div>
          }
        />
      ) : (
        <ul className="space-y-4">
          {dueList.map((item) => {
            const answerValue = draftAnswers[item.id] ?? "";
            const runningThis = activeReview?.status === "running" && activeReview.misconceptionId === item.id;
            const failedThis = activeReview?.status === "failed" && activeReview.misconceptionId === item.id;
            return (
              <li key={item.id}>
                <Card padding="none" className="matu-enter overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface-muted/50 px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-chip bg-brand px-2 py-0.5 font-mono text-[12px] font-semibold text-on-brand">
                        {item.nodeCode}
                      </span>
                      <span className="text-[14px] font-semibold text-ink">{item.nodeTitle}</span>
                      <Badge tone="danger" mono>
                        误区 {item.mistakeKey}
                      </Badge>
                    </div>
                    <span className="num rounded-control border border-line px-2 py-0.5 text-[12px] text-ink-muted">
                      当前阶梯 {item.reviewStage} 天 · {item.nextReviewDate}
                    </span>
                  </div>

                  <div className="space-y-4 px-4 py-4">
                    <p className="text-[13px] leading-relaxed text-ink-muted">
                      <span className="font-medium text-ink">历史卡点：</span>
                      {item.summary}
                    </p>

                    <div className="rounded-control border-l-2 border-brand bg-surface-muted/70 px-3 py-2.5 text-[13px] leading-relaxed text-ink">
                      <div className="mb-1 flex items-center gap-1.5 font-mono text-[12px] uppercase tracking-[0.12em] text-ink-subtle">
                        <Sparkles aria-hidden="true" className="h-3 w-3" />
                        <span>独立变式抽查题</span>
                      </div>
                      <div className="whitespace-pre-line">
                        <QuestionText text={item.questionPrompt} />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor={`review-input-${item.id}`}
                        className="block text-[12px] font-medium text-ink-muted"
                      >
                        我的复习作答（提交后由服务端 AI 评估是否真正消除误区）
                      </label>
                      <Textarea
                        id={`review-input-${item.id}`}
                        rows={3}
                        maxLength={4000}
                        value={answerValue}
                        onChange={(e) =>
                          setDraftAnswers((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        placeholder="写出你的判断依据、逐行推导或修正后的 SQL..."
                        disabled={isReviewing}
                        className="matu-autogrow bg-canvas"
                      />
                    </div>

                    {runningThis && (
                      <div className="rounded-control border border-info-line bg-info-soft px-3 py-2.5 text-[13px] leading-relaxed text-info">
                        <div className="mb-1 flex items-center gap-1.5 font-mono text-[12px] uppercase tracking-[0.12em]">
                          <Loader2 aria-hidden="true" className="h-3 w-3 animate-spin" />
                          <span>AI 导师正在复查…</span>
                        </div>
                        <div className="whitespace-pre-line">
                          <QuestionText
                            text={activeReview?.draftText || "正在研读你的作答并评估是否真正消除该盲区…"}
                          />
                        </div>
                      </div>
                    )}

                    {failedThis && (
                      <Alert tone="danger" role="alert">
                        {activeReview?.error ?? "复查未完成，预占额度已释放，请重试。"}
                      </Alert>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                      <span className="text-[12px] text-ink-subtle">
                        {hasUserApiKey
                          ? "自备 Key 模式：本次复查不消耗共享体验额度"
                          : `本次复查消耗 1 轮共享体验额度（剩余 ${remainingTurns} / ${guestMaxTurns}）`}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleFillSample(item)}
                          disabled={isReviewing}
                          className={buttonClass({ variant: "ghost", size: "sm" })}
                        >
                          <Lightbulb aria-hidden="true" className="h-3.5 w-3.5" />
                          <span>
                            {buildReviewSampleAnswer(item).isExactMatch ? "填入示例回答" : "填入作答框架"}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSubmit(item)}
                          disabled={isReviewing || !answerValue.trim()}
                          className={buttonClass({ variant: "primary", size: "sm" })}
                        >
                          {runningThis ? (
                            <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
                          )}
                          <span>{runningThis ? "AI 复查中…" : "提交给 AI 复查"}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </PageContainer>
  );
}