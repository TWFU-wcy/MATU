"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Inbox,
  KeyRound,
  Lightbulb,
  Loader2,
  RotateCcw,
  Sparkles,
  Square,
  Undo2,
  X,
  XCircle,
} from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Textarea } from "@/components/ui/Field";
import { PageContainer } from "@/components/ui/PageContainer";
import { QuestionText } from "@/components/ui/QuestionText";
import { T } from "@/components/ui/T";
import {
  buildReviewHintScaffold,
  buildReviewSampleAnswer,
  getMistakeLabel,
  localizeDemoMisconception,
} from "@/lib/review-sample-answers";
import type { ActiveReviewState } from "@/lib/state/client-adapter";
import { localizeNodeTitle } from "@/lib/curriculum-en";
import { useLocale } from "@/lib/i18n/locale";
import { IS_DEMO_MODE } from "@/lib/state/demo-config";
import { useDemoControls, useIsHydrated, useLearnState, useReviewState } from "@/lib/state/hooks";
import type { MisconceptionItem, UserLlmProvider } from "@/lib/types";
import { cn } from "@/lib/utils";

const REVIEW_DRAFTS_KEY = "matu.review.drafts.v1";

const REVIEW_STAGES = [
  { days: 1, labelZh: "1 天", labelEn: "1 day", fullZh: "次日", fullEn: "next day" },
  { days: 3, labelZh: "3 天", labelEn: "3 days", fullZh: "3 天", fullEn: "3 days" },
  { days: 7, labelZh: "7 天", labelEn: "7 days", fullZh: "7 天", fullEn: "7 days" },
  { days: 14, labelZh: "14 天", labelEn: "14 days", fullZh: "14 天", fullEn: "14 days" },
] as const;

function ReviewVerdictBadge({ review }: { review: ActiveReviewState }) {
  if (review.verdict === "pass") {
    return (
      <Badge tone="success">
        <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
        <T zh="已消除误区" en="Misconception cleared" />
      </Badge>
    );
  }
  if (review.verdict === "fail") {
    return (
      <Badge tone="danger">
        <XCircle aria-hidden="true" className="h-3.5 w-3.5" />
        <T zh="未消除误区" en="Not cleared yet" />
      </Badge>
    );
  }
  return (
    <Badge tone="warning">
      <AlertTriangle aria-hidden="true" className="h-3.5 w-3.5" />
      <T zh="证据不足 · 次日再来" en="Not enough evidence · retry tomorrow" />
    </Badge>
  );
}

function StageStepperTrack({
  currentDays,
  previousDays,
  highlightUpgrade = false,
}: {
  currentDays: number;
  previousDays?: number;
  highlightUpgrade?: boolean;
}) {
  const en = useLocale() === "en";
  return (
    <div
      className="flex flex-wrap items-center gap-1 text-[11px]"
      aria-label={en ? `Review interval ladder: currently ${currentDays} days` : `复习间隔阶梯：当前 ${currentDays} 天`}
    >
      {REVIEW_STAGES.map((stage, idx) => {
        const isCurrent = stage.days === currentDays;
        const isPassed = stage.days < currentDays;
        const isJustReached = highlightUpgrade && isCurrent && previousDays !== currentDays;
        return (
          <div key={stage.days} className="flex items-center gap-1">
            <span
              className={cn(
                "num rounded-pill border px-2 py-0.5 font-mono font-semibold transition-colors",
                isJustReached
                  ? "matu-pop border-success bg-success text-on-success"
                  : isCurrent
                    ? "border-brand bg-brand-soft text-brand-ink"
                    : isPassed
                      ? "border-success-line bg-success-soft/70 text-success"
                      : "border-line bg-surface text-ink-subtle"
              )}
            >
              {stage.days}d
            </span>
            {idx < REVIEW_STAGES.length - 1 && (
              <span aria-hidden="true" className="text-ink-subtle">
                →
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function ReviewPage() {
  const locale = useLocale();
  const en = locale === "en";
  const tx = (zh: string, enText: string) => (en ? enText : zh);
  const isHydrated = useIsHydrated();
  const {
    guestMaxTurns,
    guestTurnsUsed,
    hasUserApiKey,
    userProvider,
    setUserApiKey,
    clearUserApiKey,
  } = useLearnState();
  const {
    misconceptions,
    activeReview,
    seedSampleMisconception,
    submitReviewWithAI,
    cancelReview,
  } = useReviewState();
  const { toggleSampleDueMisconception } = useDemoControls();

  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});
  const [undoDrafts, setUndoDrafts] = useState<Record<string, string>>({});
  const [pendingOverwriteId, setPendingOverwriteId] = useState<string | null>(null);
  const [retryingIds, setRetryingIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string; code?: number } | null>(
    null
  );
  const [byokOpen, setByokOpen] = useState(false);
  const [byokInput, setByokInput] = useState("");
  const [byokProvider, setByokProvider] = useState<UserLlmProvider>(userProvider);
  const byokTriggerRef = useRef<HTMLButtonElement>(null);
  const draftsLoadedRef = useRef(false);

  // 客户端恢复 sessionStorage 复习草稿
  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      try {
        const raw = window.sessionStorage.getItem(REVIEW_DRAFTS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Record<string, string>;
          if (parsed && typeof parsed === "object") {
            setDraftAnswers(parsed);
          }
        }
      } catch {
        /* 隐私模式忽略 */
      } finally {
        draftsLoadedRef.current = true;
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    if (!draftsLoadedRef.current) return;
    try {
      window.sessionStorage.setItem(REVIEW_DRAFTS_KEY, JSON.stringify(draftAnswers));
    } catch {
      /* 隐私模式忽略 */
    }
  }, [draftAnswers]);

  // Esc 收起 BYOK 面板并归还焦点
  useEffect(() => {
    if (!byokOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setByokOpen(false);
        window.requestAnimationFrame(() => byokTriggerRef.current?.focus());
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [byokOpen]);

  const localizedMisconceptions = useMemo(
    () => misconceptions.map((m) => localizeDemoMisconception(m, en)),
    [misconceptions, en]
  );
  const remainingTurns = Math.max(0, guestMaxTurns - guestTurnsUsed);
  const visibleList = useMemo(
    () => localizedMisconceptions.filter((m) => m.isDueToday || retryingIds.includes(m.id)),
    [localizedMisconceptions, retryingIds]
  );
  const scheduledList = useMemo(
    () => localizedMisconceptions.filter((m) => !m.isDueToday && !retryingIds.includes(m.id)),
    [localizedMisconceptions, retryingIds]
  );

  const helperCache = useMemo(() => {
    const map: Record<
      string,
      {
        scaffold: string;
        sampleText: string;
        isExactMatch: boolean;
        mistakeLabel: string;
      }
    > = {};
    for (const item of visibleList) {
      const sample = buildReviewSampleAnswer(item, en);
      map[item.id] = {
        scaffold: buildReviewHintScaffold(item, en),
        sampleText: sample.text,
        isExactMatch: sample.isExactMatch,
        mistakeLabel: getMistakeLabel(item.mistakeKey, en),
      };
    }
    return map;
  }, [visibleList, en]);

  const localizeReviewDate = (label: string | null | undefined): string => {
    if (!label) return en ? "scheduled" : "已排期";
    if (!en) return label;
    if (label === "今日到期") return "Due today";
    if (label === "次日") return "Next day";
    const days = label.match(/^(\d+)\s*天后$/);
    return days ? `In ${days[1]} days` : label;
  };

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
    setByokOpen(false);
    setFeedback({
        ok: true,
        text: tx(
          "已启用自备 API Key（仅存当前内存，刷新页面即失效）。",
          "Your own API key is active (memory only; gone after refresh)."
        ),
      });
  };

  const applyDraftWithUndo = (itemId: string, nextText: string) => {
    const current = draftAnswers[itemId] ?? "";
    if (current.trim() && current.trim() !== nextText.trim()) {
      setUndoDrafts((prev) => ({ ...prev, [itemId]: current }));
    }
    setDraftAnswers((prev) => ({ ...prev, [itemId]: nextText }));
    setPendingOverwriteId(null);
  };

  const handleInsertScaffold = (item: MisconceptionItem) => {
    const scaffold = helperCache[item.id]?.scaffold ?? buildReviewHintScaffold(item, en);
    applyDraftWithUndo(item.id, scaffold);
  };

  const handleDemoSample = (item: MisconceptionItem, force = false) => {
    const current = (draftAnswers[item.id] ?? "").trim();
    const sampleText = helperCache[item.id]?.sampleText ?? buildReviewSampleAnswer(item, en).text;
    if (current && current !== sampleText.trim() && !force) {
      setPendingOverwriteId(item.id);
      return;
    }
    applyDraftWithUndo(item.id, sampleText);
  };

  const handleUndoDraft = (itemId: string) => {
    const prevDraft = undoDrafts[itemId];
    if (prevDraft === undefined) return;
    setDraftAnswers((prev) => ({ ...prev, [itemId]: prevDraft }));
    setUndoDrafts((prev) => {
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
  };

  const handleSubmit = async (item: { id: string }) => {
    setFeedback(null);
    const answerText = draftAnswers[item.id] ?? "";
    const res = await submitReviewWithAI(item.id, answerText);
    if (!res.ok) {
      const isPreflight =
        res.code === 402 ||
        res.code === 409 ||
        res.code === 422 ||
        res.code === 429 ||
        res.code === 503 ||
        res.code === 404;
      if (isPreflight) {
        setFeedback({
        ok: false,
        code: res.code,
        text: res.message ?? tx("提交失败，请稍后重试。", "Submission failed. Please try again."),
      });
        if (res.code === 402 || res.code === 429 || res.code === 503) {
          setByokOpen(true);
        }
      }
      return;
    }

    setRetryingIds((prev) => prev.filter((id) => id !== item.id));
    setDraftAnswers((prev) => {
      const next = { ...prev };
      delete next[item.id];
      return next;
    });
    setUndoDrafts((prev) => {
      const next = { ...prev };
      delete next[item.id];
      return next;
    });
  };

  const handleImmediateRetry = (review: ActiveReviewState) => {
    setRetryingIds((prev) =>
      prev.includes(review.misconceptionId) ? prev : [...prev, review.misconceptionId]
    );
    if (review.submittedAnswer && !(draftAnswers[review.misconceptionId] ?? "").trim()) {
      setDraftAnswers((prev) => ({
        ...prev,
        [review.misconceptionId]: review.submittedAnswer ?? "",
      }));
    }
    window.requestAnimationFrame(() => {
      const el = document.getElementById(`review-input-${review.misconceptionId}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      if (el instanceof HTMLTextAreaElement) el.focus();
    });
  };

  return (
    <div className="w-full">
      {/* 顶部通栏页头：全宽深靛底色 + 内部与下方卡片同宽（84rem）对齐 */}
      <header className="relative isolate overflow-hidden border-b border-hero-line bg-hero-bg text-hero-ink">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_15%,var(--matu-hero-glow)_0%,transparent_58%),linear-gradient(135deg,var(--matu-hero-bg)_45%,var(--matu-hero-bg-end)_100%)]"
        />
        <PageContainer
          width="default"
          className="flex flex-col gap-3.5 py-6 sm:flex-row sm:items-center sm:justify-between sm:py-7 lg:py-8"
        >
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold tracking-tight text-hero-ink sm:text-[28px]">
              <T zh="盲区复习中心" en="Blind-spot review" />
            </h1>
            <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm leading-relaxed text-hero-ink-soft sm:text-[15.5px]">
              <span>
                {en ? (
                  <>
                    Write out your{" "}
                    <strong className="font-semibold text-hero-ink">corrected reasoning and evidence</strong>;
                    pass the <strong className="font-semibold text-hero-ink">AI review</strong> and the
                  </>
                ) : (
                  <>
                    写出<strong className="font-semibold text-hero-ink">修正后的判断与依据</strong>，经{" "}
                    <strong className="font-semibold text-hero-ink">AI 复查通过</strong>即按
                  </>
                )}
              </span>
              <span className="num inline-flex items-center rounded-pill border border-hero-line bg-hero-quote px-3 py-0.5 text-[13px] font-semibold text-hero-ink-accent">
                <T zh="艾宾浩斯遗忘曲线" en="Ebbinghaus forgetting curve" />
              </span>
              <span>
                <T zh="节奏推进；未通过则次日继续巩固。" en=" schedule takes over; a failed review returns to tomorrow's queue." />
              </span>
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {IS_DEMO_MODE && (
              <button
                type="button"
                onClick={toggleSampleDueMisconception}
                className={buttonClass({
                  variant: "ghost",
                  size: "md",
                  className: "text-hero-ink-soft hover:bg-hero-quote hover:text-hero-ink",
                })}
                title={tx("演示用：切换到期盲区样本", "Demo: toggle due blind-spot samples")}
              >
                <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                <span>
                {misconceptions.length > 0
                  ? tx("清空盲区（测空态）", "Clear blind spots (empty state)")
                  : tx("注入 1 条到期盲区", "Inject one due blind spot")}
              </span>
                <span className="rounded-chip border border-hero-line px-1 font-mono text-[12px] text-hero-ink-muted">
                  DEMO
                </span>
              </button>
            )}

            <button
              ref={byokTriggerRef}
              type="button"
              aria-expanded={byokOpen}
              aria-controls="review-byok-panel"
              onClick={() => setByokOpen((prev) => !prev)}
              className={cn(
                "inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-control border px-3.5 text-[13px] font-semibold transition-colors sm:min-h-9.5",
                shouldHighlightByok
                  ? "border-amber-300/60 bg-amber-400/20 text-amber-100 hover:border-amber-200"
                  : hasUserApiKey
                    ? "border-emerald-300/55 bg-emerald-400/20 text-emerald-100 hover:border-emerald-200"
                    : "border-hero-line bg-hero-panel/90 text-hero-ink hover:border-hero-ink-accent hover:bg-hero-quote"
              )}
            >
              <KeyRound aria-hidden="true" className="h-3.5 w-3.5" />
              <span>
                {hasUserApiKey
                  ? tx("自备 Key 已启用", "Own key active")
                  : tx("自备 API Key", "Own API key")}
              </span>
            </button>
          </div>
        </PageContainer>
      </header>

      <PageContainer width="default" className="space-y-6 py-6 sm:py-8">

      {feedback && (
        <Alert
          tone={feedback.ok ? "success" : "warning"}
          role="status"
          actions={
            <button
              type="button"
              aria-label={tx("关闭提示", "Dismiss")}
              onClick={() => setFeedback(null)}
              className="rounded p-1 hover:bg-black/5"
            >
              <X aria-hidden="true" className="size-3.5" />
            </button>
          }
        >
          {feedback.text}
        </Alert>
      )}

      {byokOpen && (
        <div
          id="review-byok-panel"
          className={cn(
            "matu-enter matu-glass-strong rounded-card border px-4 py-3 shadow-card",
            shouldHighlightByok ? "border-warning-line" : "border-line/90"
          )}
        >
          <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
            <span><T zh="仅存当前浏览器内存，刷新即失效" en="Memory only — gone after refresh" /></span>
            <button
              type="button"
              onClick={() => {
                setByokOpen(false);
                window.requestAnimationFrame(() => byokTriggerRef.current?.focus());
              }}
              className="inline-flex min-h-10 items-center px-2 font-medium text-ink-muted hover:text-ink sm:min-h-8"
            >
              <T zh="收起" en="Hide" />
            </button>
          </div>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <select
              aria-label={tx("模型服务商", "Model provider")}
              value={byokProvider}
              onChange={(e) => setByokProvider(e.target.value as UserLlmProvider)}
              className="h-10 rounded-control border border-line bg-surface px-2.5 text-xs text-ink sm:h-9"
            >
              <option value="dashscope">{tx("阿里云百炼", "Alibaba Cloud Bailian")}</option>
              <option value="deepseek">DeepSeek</option>
            </select>
            <input
              type="password"
              aria-label={tx("自备 API Key", "Your own API key")}
              value={byokInput}
              onChange={(e) => setByokInput(e.target.value)}
              placeholder={tx("sk-...（仅存内存，不落盘）", "sk-… (memory only, never stored)")}
              className="h-10 w-full min-w-0 rounded-control border border-line bg-surface px-3 font-mono text-xs text-ink sm:h-9 sm:w-auto sm:min-w-[12rem] sm:flex-1"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSaveByok}
                disabled={!byokInput.trim()}
                className={buttonClass({ size: "sm", className: "min-h-10 flex-1 sm:min-h-9 sm:flex-none" })}
              >
                <T zh="启用" en="Apply" />
              </button>
              {hasUserApiKey && (
                <button
                  type="button"
                  onClick={clearUserApiKey}
                  className={buttonClass({
                    variant: "ghost",
                    size: "sm",
                    className: "min-h-10 sm:min-h-9",
                  })}
                >
                  <T zh="清除" en="Clear" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 最近一次复查结果卡 */}
      <div aria-live="polite">
        {activeReview?.status === "completed" && (
          <Card padding="none" className="matu-enter overflow-hidden border-brand-line">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface-muted/50 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-chip bg-brand px-2 py-0.5 font-mono text-[12px] font-semibold text-on-brand">
                  {activeReview.nodeCode}
                </span>
                <span className="text-[14px] font-semibold text-ink">
                  {localizeNodeTitle(activeReview.nodeCode, activeReview.nodeTitle, en)}
                </span>
                <span className="text-[12px] text-ink-muted">
                <T zh="AI 复查结果" en="AI review result" />
              </span>
              </div>
              <ReviewVerdictBadge review={activeReview} />
            </div>

            <div className="space-y-3 px-4 py-4">
              {activeReview.verdict === "pass" && typeof activeReview.nextStage === "number" && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-success-line/80 bg-success-soft/55 px-3 py-2">
                  <span className="text-[13px] font-semibold text-success">
                    {tx(
                `复习间隔跃迁至 ${activeReview.nextStage} 天（下次：${localizeReviewDate(activeReview.nextReviewDate)}）`,
                `Review interval advanced to ${activeReview.nextStage} days (next: ${localizeReviewDate(activeReview.nextReviewDate)})`
              )}
                  </span>
                  <StageStepperTrack
                    currentDays={activeReview.nextStage}
                    previousDays={activeReview.previousStage}
                    highlightUpgrade
                  />
                </div>
              )}

              {activeReview.rationale && (
                <p className="text-sm leading-relaxed text-ink-muted">
                  <span className="font-medium text-ink">
                <T zh="判定依据：" en="Why:" />
              </span>
                  {activeReview.rationale}
                </p>
              )}

              <div className="rounded-control bg-surface-muted/85 px-4 py-3.5 text-sm leading-relaxed text-ink">
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-[0.04em] text-ink-subtle">
                  <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>
                <T zh="AI 导师复查反馈" en="Tutor feedback" />
              </span>
                </div>
                <div className="whitespace-pre-line">
                  <QuestionText text={activeReview.draftText} />
                </div>
              </div>

              {activeReview.submittedAnswer && (
                <details className="rounded-control border border-line/80 bg-surface px-3.5 py-2.5 text-[13px]">
                  <summary className="cursor-pointer font-medium text-ink-muted hover:text-ink">
                    <T zh="查看我的本次作答" en="View my answer" />
                  </summary>
                  <p className="mt-2 whitespace-pre-wrap border-t border-line/70 pt-2 text-sm leading-relaxed text-ink">
                    {activeReview.submittedAnswer}
                  </p>
                </details>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/75 pt-3">
                <p className="text-[13px] text-ink-muted">
                  {activeReview.verdict === "pass"
                    ? tx(
                        `已确认消除该误区，将在 ${localizeReviewDate(activeReview.nextReviewDate)} 再次巩固。`,
                        `Misconception confirmed cleared; it will be reinforced again ${localizeReviewDate(activeReview.nextReviewDate)}.`
                      )
                    : tx(
                        `本次未确认消除，复习节奏已重置为 ${localizeReviewDate(activeReview.nextReviewDate)}。`,
                        `Not confirmed this time; the review schedule was reset to ${localizeReviewDate(activeReview.nextReviewDate)}.`
                      )}
                </p>

                {activeReview.verdict !== "pass" && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/learn?node=${encodeURIComponent(activeReview.nodeCode)}`}
                      prefetch={false}
                      className={buttonClass({
                        variant: "secondary",
                        size: "sm",
                        className: "min-h-10 sm:min-h-8",
                      })}
                    >
                      <T zh="回原节点巩固" en="Revisit the node" />
                      <ArrowRight aria-hidden="true" className="size-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleImmediateRetry(activeReview)}
                      className={buttonClass({
                        variant: "primary",
                        size: "sm",
                        className: "min-h-10 sm:min-h-8",
                      })}
                    >
                      <T zh="立即重答" en="Answer again" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </Card>
        )}
      </div>

      {!isHydrated ? (
        <div className="matu-glass-strong flex min-h-48 items-center justify-center rounded-card border border-line/90 p-8 shadow-card">
          <p className="text-sm text-ink-muted">
            <T zh="正在加载复习队列…" en="Loading your review queue…" />
          </p>
        </div>
      ) : misconceptions.length === 0 ? (
        <EmptyState
          title={tx("尚未记录学习盲区", "No blind spots recorded yet")}
          icon={<Inbox aria-hidden="true" className="h-6 w-6" />}
          description={
            <>
              {tx(
                "在工作台做题时暴露的误区会自动沉淀到这里，今日无到期盲区时不会消耗共享体验额度。",
                "Misconceptions surfaced while practising automatically land here, and days with nothing due don't consume shared trial turns."
              )}
              {IS_DEMO_MODE
                ? tx(
                    "你也可以直接注入 1 条样本体验真 AI 复查。",
                    "You can also inject a sample to try a real AI review."
                  )
                : tx(
                    "你也可以先注入「NULL = NULL」典型样本，直接体验一次真 AI 复查。",
                    "You can also inject the classic “NULL = NULL” sample and try one real AI review."
                  )}
            </>
          }
          action={
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Link
                href="/learn"
                prefetch={false}
                className={buttonClass({ variant: "primary", size: "md", className: "min-h-11" })}
              >
                <span>
                  <T zh="去工作台继续闯关" en="Continue in the workbench" />
                </span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={handleSeedSample}
                className={buttonClass({
                  variant: "secondary",
                  size: "md",
                  className: "h-auto min-h-11 py-2 text-center whitespace-normal",
                })}
              >
                <Sparkles aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {tx("一键体验典型盲区复查（", "Try a sample review (")}
                  <span className="whitespace-nowrap">NULL = NULL</span>
                  {tx("）", ")")}
                </span>
              </button>
            </div>
          }
        />
      ) : visibleList.length === 0 ? (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 aria-hidden="true" className="size-5 shrink-0 text-success" />
              <div>
                <h2 className="text-base font-semibold text-ink">
                <T zh="今日到期盲区已清零" en="All due blind spots cleared" />
              </h2>
                <p className="text-[13.5px] text-ink-muted">
                  {tx(
                `当前共有 ${scheduledList.length} 条盲区已排入后续艾宾浩斯复习队列，到时间将自动提醒。`,
                `${scheduledList.length} blind spots are scheduled for spaced review and will surface when due.`
              )}
                </p>
              </div>
            </div>
            <Link
              href="/learn"
              prefetch={false}
              className={buttonClass({ variant: "primary", size: "sm", className: "min-h-10 sm:min-h-9" })}
            >
              <T zh="去工作台继续闯关" en="Continue in the workbench" />
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>

          {scheduledList.length > 0 && (
            <details className="rounded-control border border-line bg-surface-muted/50 px-3.5 py-2.5 text-[13px]">
              <summary className="flex cursor-pointer items-center justify-between gap-2 font-medium text-ink">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarClock aria-hidden="true" className="size-3.5 text-brand-ink" />
                  {tx(
                  `查看未来已排期盲区（${scheduledList.length} 条）`,
                  `View scheduled blind spots (${scheduledList.length})`
                )}
                </span>
                <ChevronDown aria-hidden="true" className="size-3.5 text-ink-subtle" />
              </summary>
              <ul className="mt-3 space-y-2 border-t border-line pt-2.5">
                {scheduledList.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line/80 bg-surface px-3 py-2"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-xs font-semibold text-brand-ink">
                          {item.nodeCode}
                        </span>
                        <span className="font-medium text-ink">{getMistakeLabel(item.mistakeKey)}</span>
                        <Badge tone="neutral">
                    {tx("下次：", "Next: ")}
                    {localizeReviewDate(item.nextReviewDate)}
                  </Badge>
                      </div>
                      <p className="truncate text-ink-muted">{item.summary}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setRetryingIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]))
                      }
                      className={buttonClass({ variant: "secondary", size: "sm", className: "min-h-9" })}
                    >
                      <T zh="提前巩固" en="Review early" />
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </Card>
      ) : (
        <ul className="space-y-4">
          {visibleList.map((item) => {
            const answerValue = draftAnswers[item.id] ?? "";
            const runningThis =
              activeReview?.status === "running" && activeReview.misconceptionId === item.id;
            const failedThis =
              activeReview?.status === "failed" && activeReview.misconceptionId === item.id;
            const helper = helperCache[item.id];
            const hasUndo = undoDrafts[item.id] !== undefined;

            return (
              <li key={item.id}>
                <Card padding="none" className="matu-enter overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface-muted/50 px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-chip bg-brand px-2 py-0.5 font-mono text-[12px] font-semibold text-on-brand">
                        {item.nodeCode}
                      </span>
                      <span className="text-[14px] font-semibold text-ink">
                        {localizeNodeTitle(item.nodeCode, item.nodeTitle, en)}
                      </span>
                      <Badge tone="danger">{helper?.mistakeLabel ?? getMistakeLabel(item.mistakeKey)}</Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StageStepperTrack currentDays={item.reviewStage} />
                      <span className="text-[11.5px] font-medium text-ink-muted">
                        {localizeReviewDate(item.nextReviewDate)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-4 px-4 py-4">
                    <p className="text-sm leading-relaxed text-ink-muted">
                      <span className="font-medium text-ink">
                <T zh="历史卡点：" en="Past sticking point: " />
              </span>
                      {item.summary}
                    </p>

                    <div className="rounded-control bg-surface-muted/85 px-4 py-3.5 text-sm leading-relaxed text-ink">
                      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-[0.04em] text-ink-subtle">
                        <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
                        <span>
                  <T zh="独立变式抽查题" en="Independent variant check" />
                </span>
                      </div>
                      <div className="whitespace-pre-line">
                        <QuestionText text={item.questionPrompt} />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor={`review-input-${item.id}`}
                        className="block text-[13px] font-medium text-ink-muted"
                      >
                        <T zh="我的复习作答" en="My review answer" />
                      </label>
                      <p className="text-xs text-ink-subtle">
                        <T
                  zh="通过要点：点明此前错误根因 + 给出正确写法 + 说明边界或空值影响"
                  en="To pass: name the root cause, give the correct form, and explain the boundary or NULL effect"
                />
                      </p>
                      <Textarea
                        id={`review-input-${item.id}`}
                        rows={4}
                        maxLength={4000}
                        value={answerValue}
                        onChange={(e) => {
                          setDraftAnswers((prev) => ({ ...prev, [item.id]: e.target.value }));
                          if (pendingOverwriteId === item.id) setPendingOverwriteId(null);
                        }}
                        onKeyDown={(event) => {
                          if (
                            (event.metaKey || event.ctrlKey) &&
                            event.key === "Enter" &&
                            !event.nativeEvent.isComposing &&
                            event.keyCode !== 229
                          ) {
                            event.preventDefault();
                            if (!isReviewing && answerValue.trim()) {
                              void handleSubmit(item);
                            }
                          }
                        }}
                        placeholder={tx(
                  "写出你的判断依据、逐行推导或修正后的代码…",
                  "Write your reasoning, a line-by-line derivation, or the corrected code…"
                )}
                        disabled={isReviewing}
                        className="matu-autogrow min-h-[6.5rem] bg-canvas"
                      />
                    </div>

                    {pendingOverwriteId === item.id && (
                      <Alert
                        tone="warning"
                        role="status"
                        actions={
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleDemoSample(item, true)}
                              className={buttonClass({ variant: "primary", size: "sm" })}
                            >
                              <T zh="确认覆盖填入" en="Replace draft" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingOverwriteId(null)}
                              className={buttonClass({ variant: "secondary", size: "sm" })}
                            >
                              <T zh="保留原草稿" en="Keep draft" />
                            </button>
                          </div>
                        }
                      >
                        <T
                    zh="输入框内已有你的手写草稿，确定用评委演示参考答覆盖吗？（覆盖后仍可撤销还原）"
                    en="The input already has your draft. Replace it with the demo reference answer? You can undo the replacement."
                  />
                      </Alert>
                    )}

                    <div aria-live="polite">
                      {runningThis && (
                        <div className="rounded-control border border-info-line bg-info-soft px-3 py-2.5 text-[13px] leading-relaxed text-info">
                          <div className="mb-1.5 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold tracking-[0.04em]">
                              <Loader2 aria-hidden="true" className="h-3 w-3 animate-spin" />
                              <span>
                    <T zh="AI 导师正在复查…" en="AI is reviewing…" />
                  </span>
                            </span>
                            <button
                              type="button"
                              onClick={cancelReview}
                              className={buttonClass({
                                variant: "secondary",
                                size: "sm",
                                className: "h-7 px-2 text-xs",
                              })}
                            >
                              <Square aria-hidden="true" className="size-3" />
                              <T zh="停止复查" en="Stop review" />
                            </button>
                          </div>
                          <div className="whitespace-pre-line">
                            <QuestionText
                              text={
                                activeReview?.draftText ||
                  tx(
                    "正在研读你的作答并评估是否真正消除该盲区…",
                    "Reading your answer and checking whether the blind spot is truly cleared…"
                  )
                              }
                            />
                          </div>
                        </div>
                      )}

                      {failedThis && (
                        <Alert tone="danger" role="alert">
                          {activeReview?.error ??
                  tx("复查未完成，预占额度已释放，请重试。", "Review did not finish. The reserved turn was released; retry.")}
                        </Alert>
                      )}
                    </div>

                    <div className="flex flex-col gap-3 border-t border-line pt-3 sm:flex-row sm:items-center sm:justify-between">
                      <span className="text-[12px] text-ink-muted">
                        {hasUserApiKey
                          ? tx(
                              "自备 Key 模式：本次复查不消耗共享体验额度",
                              "Own-key mode: this review uses no shared trial turns"
                            )
                          : tx(
                              `本次复查消耗 1 轮共享体验额度（剩余 ${remainingTurns} / ${guestMaxTurns}）`,
                              `This review uses 1 shared trial turn (${remainingTurns} / ${guestMaxTurns} left)`
                            )}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {hasUndo && (
                          <button
                            type="button"
                            onClick={() => handleUndoDraft(item.id)}
                            disabled={isReviewing}
                            className={buttonClass({
                              variant: "secondary",
                              size: "sm",
                              className: "min-h-11 border-warning-line bg-warning-soft text-warning sm:min-h-9",
                            })}
                          >
                            <Undo2 aria-hidden="true" className="h-3.5 w-3.5" />
                            <T zh="撤销替换" en="Undo replacement" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleInsertScaffold(item)}
                          disabled={isReviewing}
                          className={buttonClass({
                            variant: "secondary",
                            size: "sm",
                            className: "min-h-11 sm:min-h-9",
                          })}
                        >
                          <Lightbulb aria-hidden="true" className="h-3.5 w-3.5 text-brand-ink" />
                          <span>
                  <T zh="插入思路骨架（不剧透）" en="Insert a hint scaffold (no spoilers)" />
                </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDemoSample(item)}
                          disabled={isReviewing}
                          title={tx("评委或快速演示专用：填入完整参考示例", "Demo only: insert a full reference answer")}
                          className={buttonClass({
                            variant: "ghost",
                            size: "sm",
                            className: "min-h-11 text-ink-muted sm:min-h-9",
                          })}
                        >
                          <span>
                            {helper?.isExactMatch
                    ? tx("评委演示：填入参考答", "Demo: insert reference")
                    : tx("评委演示：填入模板", "Demo: insert template")}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleSubmit(item)}
                          disabled={isReviewing || !answerValue.trim()}
                          title={tx("提交给 AI 复查 (Ctrl/⌘ + Enter)", "Submit for AI review (Ctrl/⌘ + Enter)")}
                          className={buttonClass({
                            variant: "primary",
                            size: "sm",
                            className: "min-h-11 flex-1 sm:min-h-9 sm:flex-none",
                          })}
                        >
                          {runningThis ? (
                            <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
                          )}
                          <span>
                    {runningThis ? (
                      <T zh="AI 复查中…" en="Reviewing…" />
                    ) : (
                      <T zh="提交给 AI 复查" en="Submit for AI review" />
                    )}
                  </span>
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
    </div>
  );
}
