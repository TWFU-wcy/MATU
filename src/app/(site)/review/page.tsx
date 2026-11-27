"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Inbox,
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
import { IS_DEMO_MODE } from "@/lib/state/demo-config";
import { useDemoControls, useReviewState, useWalletState } from "@/lib/state/hooks";
import { cn } from "@/lib/utils";

const REVIEW_STAGES = [
  { days: 1, label: "次日" },
  { days: 3, label: "3 天" },
  { days: 7, label: "7 天" },
  { days: 14, label: "14 天" },
];

function buildSampleAnswer(item: { mistakeKey: string; summary: string }): string {
  if (item.mistakeKey === "null_equals_null") {
    return [
      "关键点：NULL 表示“未知”，任何与 NULL 的比较（包括 NULL = NULL、status <> 'online'）结果都是 UNKNOWN 而非 TRUE。WHERE 只保留条件为 TRUE 的行，所以直接用 = / <> 比较会漏掉 NULL 行。",
      "正确写法：SELECT id FROM devices WHERE status <> 'online' OR status IS NULL;",
      "逐行推导：id=1(offline) 保留；id=2(online) 排除；id=3(NULL) 由 IS NULL 命中保留；id=4(offline) 保留。最终返回 1、3、4。",
    ].join("\n");
  }
  return `我过去卡在：${item.summary}。现在我会先拆解题目中的关键概念与边界条件，再用具体数据逐行推导，避免把未知值或特殊值当作普通值处理。`;
}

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
  const { balances } = useWalletState();
  const {
    misconceptions,
    checkedInToday,
    activeReview,
    performDailyCheckin,
    seedSampleMisconception,
    submitReviewWithAI,
  } = useReviewState();
  const { toggleSampleDueMisconception } = useDemoControls();

  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const reviewBal = balances.find((b) => b.kind === "review")?.available ?? 0;
  const dueList = misconceptions.filter((m) => m.isDueToday);
  const isReviewing = activeReview?.status === "running";

  const handleCheckin = () => {
    const res = performDailyCheckin();
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handleSeedSample = () => {
    const res = seedSampleMisconception();
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handleFillSample = (item: { id: string; mistakeKey: string; summary: string }) => {
    setDraftAnswers((prev) => ({ ...prev, [item.id]: buildSampleAnswer(item) }));
  };

  const handleSubmit = async (item: { id: string }) => {
    setFeedback(null);
    const res = await submitReviewWithAI(item.id, draftAnswers[item.id] ?? "");
    if (!res.ok) {
      const isPreflight =
        res.code === 402 || res.code === 409 || res.code === 422 || res.code === 404;
      if (isPreflight) {
        setFeedback({ ok: false, text: res.message ?? "提交失败，请稍后重试。" });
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
        eyebrow={
          <>
            <span>SPACED REVIEW</span>
            <span aria-hidden="true">/</span>
            <span>真 AI 复查判定</span>
          </>
        }
        title="盲区复习中心"
        description="在到期旧盲区卡片中写下修正后的判断，服务端会真实调用苏格拉底引擎复查是否真正消除误区，并由判定结果自动推进 1 → 3 → 7 → 14 天复习节奏。"
        actions={
          <>
            {IS_DEMO_MODE && (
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
            )}

            <button
              type="button"
              onClick={handleCheckin}
              disabled={checkedInToday}
              aria-disabled={checkedInToday}
              className={buttonClass({
                variant: checkedInToday ? "secondary" : "primary",
                size: "md",
              })}
            >
              <CalendarCheck2 aria-hidden="true" className="h-4 w-4" />
              <span>{checkedInToday ? "今日已签到" : "每日签到领 3 轮"}</span>
            </button>
          </>
        }
        meta={
          <div className="grid gap-4 md:grid-cols-12 md:items-center">
            <div className="min-w-0 md:col-span-7">
              <div className="mb-2 font-mono text-[12px] uppercase tracking-[0.12em] text-ink-subtle">
                复习阶梯 · 1 → 3 → 7 → 14 天
              </div>
              <ol className="flex flex-wrap items-center gap-1.5">
                {REVIEW_STAGES.map((stage, idx) => (
                  <li key={stage.days} className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-surface px-2.5 py-1 text-[12px] font-medium text-ink-muted">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          idx === 0 ? "bg-brand" : "bg-line-strong/50"
                        )}
                      />
                      <span className="num font-mono">{stage.days}</span>
                      <span className="text-ink-subtle">{stage.label}</span>
                    </span>
                    {idx < REVIEW_STAGES.length - 1 && (
                      <span aria-hidden="true" className="h-px w-4 bg-line-strong/40" />
                    )}
                  </li>
                ))}
              </ol>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-card border border-line bg-surface px-4 py-2.5 md:col-span-5 md:min-w-0">
              <span className="text-[12px] text-ink-muted">今日可用 review 额度</span>
              <span className="num font-mono text-xl font-semibold text-brand-ink">
                {reviewBal}
                <span className="ml-0.5 text-[12px] font-normal text-ink-subtle">轮</span>
              </span>
            </div>
          </div>
        }
      />

      {feedback && (
        <Alert tone={feedback.ok ? "success" : "warning"} role="status">
          {feedback.text}
        </Alert>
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

      {dueList.length === 0 ? (
        <EmptyState
          title="今日暂无到期旧盲区"
          icon={<Inbox aria-hidden="true" className="h-6 w-6" />}
          description={
            <>
              无到期盲区时不发放 3 轮 review 额度，也不会消耗今日签到资格。你可以前往工作台学习触发误区，
              {IS_DEMO_MODE
                ? "或用下方按钮注入一条样本，直接体验真实 AI 复查。"
                : "或先用「NULL = NULL」典型样本体验一次真 AI 复查。"}
            </>
          }
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Link href="/learn" className={buttonClass({ variant: "inverse", size: "md" })}>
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
                        消耗顺序：review → trial → pack（无 review 时使用通用额度）
                      </span>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleFillSample(item)}
                          disabled={isReviewing}
                          className={buttonClass({ variant: "ghost", size: "sm" })}
                        >
                          <Lightbulb aria-hidden="true" className="h-3.5 w-3.5" />
                          <span>填入示例回答</span>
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