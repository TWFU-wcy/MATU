"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CalendarCheck2, CheckCircle2, Inbox, RotateCcw, Sparkles, XCircle } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Textarea } from "@/components/ui/Field";
import { PageContainer, PageHeader } from "@/components/ui/PageContainer";
import { QuestionText } from "@/components/ui/QuestionText";
import { IS_DEMO_MODE } from "@/lib/state/demo-config";
import { useDemoControls, useReviewState, useWalletState } from "@/lib/state/hooks";
import { cn } from "@/lib/utils";

const REVIEW_STAGES = [
  { days: 1, label: "次日" },
  { days: 3, label: "3 天" },
  { days: 7, label: "7 天" },
  { days: 14, label: "14 天" },
];

export default function ReviewPage() {
  const { balances } = useWalletState();
  const { misconceptions, checkedInToday, performDailyCheckin, submitReviewAttempt } = useReviewState();
  const { toggleSampleDueMisconception } = useDemoControls();

  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const reviewBal = balances.find((b) => b.kind === "review")?.available ?? 0;
  const dueList = misconceptions.filter((m) => m.isDueToday);

  const handleCheckin = () => {
    const res = performDailyCheckin();
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handleAnswer = (id: string, pass: boolean) => {
    const res = submitReviewAttempt(id, pass, draftAnswers[id]);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setDraftAnswers((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  };

  return (
    <PageContainer width="narrow" className="space-y-6">
      <PageHeader
        eyebrow={
          <>
            <span>SPACED REVIEW</span>
            <span aria-hidden="true">/</span>
            <span>上海时间每日校准</span>
          </>
        }
        title="盲区复习中心"
        description="存在到期旧盲区时，每日签到最多领取 3 轮专用 review 额度（当日 24:00 失效，不累计，不可开启新课）。"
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

      {dueList.length === 0 ? (
        <EmptyState
          title="今日暂无到期旧盲区"
          icon={<Inbox aria-hidden="true" className="h-6 w-6" />}
          description={
            <>
              无到期盲区时不发放 3 轮 review 额度，也不会消耗今日签到资格。你可以前往工作台学习触发误区，
              {IS_DEMO_MODE ? "或用页头的演示按钮注入一条样本进行演练。" : "后续出现误区记录时会在此按到期日提醒复习。"}
            </>
          }
          action={
            <Link href="/learn" className={buttonClass({ variant: "inverse", size: "md" })}>
              <span>回到学习工作台</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          }
        />
      ) : (
        <ul className="space-y-4">
          {dueList.map((item) => {
            const answerValue = draftAnswers[item.id] ?? "";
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
                      <label htmlFor={`review-input-${item.id}`} className="block text-[12px] font-medium text-ink-muted">
                        我的复习作答（Stage 4 将直连服务端多轮追问评估）
                      </label>
                      <Textarea
                        id={`review-input-${item.id}`}
                        rows={2}
                        maxLength={4000}
                        value={answerValue}
                        onChange={(e) =>
                          setDraftAnswers((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        placeholder="写下你的判断依据或修正后的 SQL..."
                        className="matu-autogrow bg-canvas"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                      <span className="text-[12px] text-ink-subtle">
                        消耗顺序：review → trial → pack（无 review 时使用通用额度）
                      </span>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleAnswer(item.id, true)}
                          className={buttonClass({ variant: "success", size: "sm" })}
                        >
                          <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                          <span>独立答对（推进间隔）</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAnswer(item.id, false)}
                          className={buttonClass({ variant: "danger", size: "sm" })}
                        >
                          <XCircle aria-hidden="true" className="h-3.5 w-3.5" />
                          <span>答错（重置次日）</span>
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
