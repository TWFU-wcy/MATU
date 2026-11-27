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
import { IS_DEMO_MODE } from "@/lib/state/demo-config";
import { useDemoControls, useLearnState, useReviewState } from "@/lib/state/hooks";
import type { UserLlmProvider } from "@/lib/types";
import { cn } from "@/lib/utils";

const REVIEW_STAGES = [
  { days: 1, label: "次日" },
  { days: 3, label: "3 天" },
  { days: 7, label: "7 天" },
  { days: 14, label: "14 天" },
];

function buildSampleAnswer(item: {
  mistakeKey: string;
  summary: string;
  questionPrompt?: string;
}): { text: string; isExactMatch: boolean } {
  const prompt = item.questionPrompt ?? "";
  const isNullTopic = /null/i.test(item.mistakeKey) || /\bNULL\b/i.test(prompt);
  const misconceptionFix = item.summary
    ? `纠正历史误区（${item.summary}）：SQL 中 NULL 表示“未知值”，不是 0 也不是空字符串 ''，NULL = NULL 或任何普通比较符遇 NULL 都求值为 UNKNOWN（既非 TRUE 也非 FALSE），而 WHERE 只保留 TRUE 的行。`
    : "纠正历史误区：SQL 中 NULL 表示“未知值”，不是 0 也不是空字符串 ''，NULL = NULL 及任何普通比较符遇 NULL 都求值为 UNKNOWN，而 WHERE 只保留 TRUE 的行。";

  if (isNullTopic) {
    if (/占比|比例|分子|分母|缺失.*订单|amount/i.test(prompt)) {
      return {
        isExactMatch: true,
        text: [
          misconceptionFix,
          "聚合查询思路（分子 / 分母）：",
          "1. 分母（总订单数）：用 COUNT(*) 统计所有订单行（包含 amount 为 NULL 的行），不能用 COUNT(amount)（因为 COUNT(列名) 会自动忽略 NULL）。",
          "2. 分子（金额缺失的订单数）：用 SUM(CASE WHEN amount IS NULL THEN 1 ELSE 0 END) 或 COUNT(*) - COUNT(amount)（判断空值必须用 IS NULL，不能用 amount = NULL）。",
          "3. 完整写法：SELECT 1.0 * SUM(CASE WHEN amount IS NULL THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0) AS missing_ratio FROM orders;（乘 1.0 避免整数除法截断为 0，NULLIF 防止空表除零）。",
        ].join("\n"),
      };
    }
    if (/email/i.test(prompt) && /非空|!=\s*NULL|IS NOT NULL/i.test(prompt)) {
      return {
        isExactMatch: true,
        text: [
          misconceptionFix,
          "正确写法：SELECT id, email FROM users WHERE email IS NOT NULL;",
          "验证结论：email != NULL 对所有行都求值为 UNKNOWN，WHERE 过滤后永远返回 0 行；使用 IS NOT NULL 才能准确筛出所有已填写邮箱的用户并排除 NULL 行。",
        ].join("\n"),
      };
    }
    if (/devices|status/i.test(prompt)) {
      return {
        isExactMatch: true,
        text: [
          misconceptionFix,
          "正确写法：SELECT id FROM devices WHERE status <> 'online' OR status IS NULL;",
          "逐行推导：id=1(offline) 保留；id=2(online) 排除；id=3(NULL) 由 IS NULL 命中保留；id=4(offline) 保留。最终返回 1、3、4。",
        ].join("\n"),
      };
    }
    if (/employees|dept/i.test(prompt)) {
      return {
        isExactMatch: true,
        text: [
          misconceptionFix,
          "正确写法：若要包含未知部门的员工，必须显式写 WHERE dept != 'ENG' OR dept IS NULL;",
          "逐行推导：张三('ENG') 为 FALSE 排除；李四('HR') 为 TRUE 保留；王五(NULL) 单独写 != 'ENG' 得 UNKNOWN 会被过滤，加上 OR dept IS NULL 后才会被保留。",
        ].join("\n"),
      };
    }
    if (/submissions|reviewer/i.test(prompt)) {
      return {
        isExactMatch: true,
        text: [
          misconceptionFix,
          "逐行推导：返回 id: 1, 3, 4。第 2 行 score >= 80 为 UNKNOWN、reviewer IS NULL 为 FALSE，UNKNOWN OR FALSE = UNKNOWN 被排除；第 4 行 UNKNOWN OR TRUE = TRUE 被保留。",
        ].join("\n"),
      };
    }
    if (/email/i.test(prompt)) {
      return {
        isExactMatch: true,
        text: [
          misconceptionFix,
          "正确写法：SELECT id FROM users WHERE email IS NULL;",
          "验证思路：按三值逻辑（TRUE / FALSE / UNKNOWN）逐行判断条件，确认空值行必须用 IS NULL 显式命中。",
        ].join("\n"),
      };
    }
  }

  return {
    isExactMatch: false,
    text: [
      `1. 纠正此前误区：${item.summary}。`,
      "2. 本题核心写法 / 关键条件：【请结合上方题干中的表名、字段与要求补充具体 SQL 或代码】",
      "3. 边界验证：逐行核对空值（NULL）、临界值或过滤/聚合顺序是否满足题意。",
    ].join("\n"),
  };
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
    setDraftAnswers((prev) => ({ ...prev, [item.id]: buildSampleAnswer(item).text }));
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

            <div className="matu-glass-strong flex items-center justify-between gap-3 rounded-card border border-line/90 px-4 py-2.5 shadow-card md:col-span-5 md:min-w-0">
              <span className="text-[12px] text-ink-muted">共享免费体验额度</span>
              {hasUserApiKey ? (
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-success">
                  <KeyRound aria-hidden="true" className="h-3.5 w-3.5" />
                  自备 Key 模式
                </span>
              ) : (
                <span className="num font-mono text-xl font-semibold text-brand-ink">
                  {remainingTurns}
                  <span className="ml-1 text-[12px] font-normal text-ink-subtle">
                    / {guestMaxTurns} 轮
                  </span>
                </span>
              )}
            </div>
          </div>
        }
      />

      {feedback && (
        <Alert tone={feedback.ok ? "success" : "warning"} role="status">
          {feedback.text}
        </Alert>
      )}

      <details
        open={byokOpen}
        onToggle={(event) => setByokOpen(event.currentTarget.open)}
        className={cn(
          "matu-enter matu-glass-strong rounded-card border px-4 py-2.5 shadow-card",
          shouldHighlightByok ? "border-warning-line" : "border-line/90"
        )}
      >
        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 text-[12px] font-medium text-ink-muted [&::-webkit-details-marker]:hidden">
          <span className="inline-flex items-center gap-1.5">
            <KeyRound aria-hidden="true" className="h-3.5 w-3.5 text-brand-ink" />
            自备 API Key（仅存当前内存，不落盘）
          </span>
          <span className="text-ink-subtle">
            {hasUserApiKey ? "已启用 · 不消耗共享额度" : "15 轮用尽后可在此兜底"}
          </span>
        </summary>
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
      </details>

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
                            {buildSampleAnswer(item).isExactMatch ? "填入示例回答" : "填入作答框架"}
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