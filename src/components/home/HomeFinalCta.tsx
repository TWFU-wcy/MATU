"use client";

import { ArrowRight, ArrowUp, CheckCircle2, RotateCcw, Sparkles, Terminal } from "lucide-react";
import { ButtonLink, buttonClass } from "@/components/ui/Button";
import { useIsHydrated, useLearnState, useReviewState } from "@/lib/state/hooks";

/**
 * 首页底部收口 CTA：
 * - 与左侧信息区同高拉伸（justify-between），顶部眉标与底部保障条与左侧完全水平对齐；
 * - 根据本地学习与盲区状态动态决定次级入口，避免将无盲区的新访客引导至空复习页。
 */
export function HomeFinalCta() {
  const isHydrated = useIsHydrated();
  const { hasCompletedOnboarding } = useLearnState();
  const { misconceptions } = useReviewState();

  const dueCount = isHydrated ? misconceptions.filter((m) => m.isDueToday).length : 0;

  const headlineHint =
    dueCount > 0
      ? `今日有 ${dueCount} 条到期盲区待巩固`
      : isHydrated && hasCompletedOnboarding
        ? "已生成专属知识树 · 可随时续学"
        : "免登录即赠 15 轮真实 AI 对话";

  return (
    <div className="flex w-full shrink-0 flex-col justify-between lg:border-l lg:border-line/75 lg:pl-12 xl:pl-16">
      <p className="font-display text-sm font-semibold tracking-wide text-brand-ink uppercase sm:text-[15px]">
        {headlineHint}
      </p>

      <div className="my-auto flex flex-col gap-3.5 py-5 sm:flex-row lg:flex-col lg:py-4">
        <ButtonLink
          href="/setup"
          variant="primary"
          size="lg"
          className="min-h-14.5 justify-between rounded-2xl px-7 font-display text-base font-bold shadow-pop motion-safe:hover:-translate-y-px sm:flex-1 sm:text-[17px] lg:flex-none"
        >
          <span className="inline-flex items-center gap-2.5">
            <Sparkles aria-hidden="true" className="size-4.5 shrink-0" />
            <span>定制我的学习路线</span>
          </span>
          <ArrowRight aria-hidden="true" className="size-4.5 shrink-0" />
        </ButtonLink>

        {dueCount > 0 ? (
          <ButtonLink
            href="/review"
            variant="secondary"
            size="lg"
            className="min-h-13.5 justify-between rounded-2xl px-6 text-[15px] sm:flex-1 sm:text-base lg:flex-none"
          >
            <span className="inline-flex items-center gap-2">
              <RotateCcw aria-hidden="true" className="size-4.5 shrink-0 text-danger" />
              <span>处理 {dueCount} 条到期盲区</span>
            </span>
            <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-ink-subtle" />
          </ButtonLink>
        ) : isHydrated && hasCompletedOnboarding ? (
          <ButtonLink
            href="/learn"
            variant="secondary"
            size="lg"
            className="min-h-13.5 justify-between rounded-2xl px-6 text-[15px] sm:flex-1 sm:text-base lg:flex-none"
          >
            <span className="inline-flex items-center gap-2">
              <Terminal aria-hidden="true" className="size-4.5 shrink-0 text-brand-ink" />
              <span>回到学习工作台</span>
            </span>
            <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-ink-subtle" />
          </ButtonLink>
        ) : (
          <a
            href="#stage-try"
            className={buttonClass({
              variant: "secondary",
              size: "lg",
              className: "min-h-13.5 justify-between rounded-2xl px-6 text-[15px] sm:flex-1 sm:text-base lg:flex-none",
            })}
          >
            <span className="inline-flex items-center gap-2">
              <ArrowUp aria-hidden="true" className="size-4.5 shrink-0 text-ink-subtle" />
              <span>再试 10 秒追问</span>
            </span>
            <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-ink-subtle" />
          </a>
        )}
      </div>

      <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 py-1.5 text-sm font-medium text-ink-muted">
        <li className="inline-flex items-center gap-1.5">
          <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-success" />
          <span>定级摸底 0 消耗</span>
        </li>
        <li className="inline-flex items-center gap-1.5">
          <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-success" />
          <span>沙盒代码免装真跑</span>
        </li>
      </ul>
    </div>
  );
}
