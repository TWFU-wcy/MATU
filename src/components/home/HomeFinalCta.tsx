"use client";

import { ArrowRight, ArrowUp, RotateCcw, Sparkles, Terminal } from "lucide-react";
import { ButtonLink, buttonClass } from "@/components/ui/Button";
import { useIsHydrated, useLearnState, useReviewState } from "@/lib/state/hooks";

/**
 * 首页底部收口 CTA：
 * - 右侧独立「即刻启程动作舱」面板，消除大宽屏留白中的按钮孤立感；
 * - 根据本地学习与盲区状态动态决定次级入口，避免将无盲区的新访客引导至空复习页。
 */
export function HomeFinalCta() {
  const isHydrated = useIsHydrated();
  const { hasCompletedOnboarding } = useLearnState();
  const { misconceptions } = useReviewState();

  const dueCount = isHydrated ? misconceptions.filter((m) => m.isDueToday).length : 0;

  const statusLabel =
    dueCount > 0
      ? `今日有 ${dueCount} 条到期盲区待巩固`
      : isHydrated && hasCompletedOnboarding
        ? "已生成专属知识树 · 可随时续学"
        : "免登录即赠 15 轮真实 AI 对话";

  return (
    <div className="w-full shrink-0 rounded-2xl border border-brand-line/75 bg-surface/75 p-5 shadow-card backdrop-blur-md sm:p-6 lg:w-[22.5rem] xl:w-[25rem] xl:p-7 dark:bg-surface-muted/55">
      <div className="mb-4 flex items-center justify-between gap-2 text-xs font-semibold text-ink-muted sm:text-[13px]">
        <span className="inline-flex items-center gap-2">
          <span className="size-2 shrink-0 rounded-full bg-success" aria-hidden="true" />
          <span>{statusLabel}</span>
        </span>
        <span className="font-mono text-[11px] font-bold tracking-wider text-brand-ink uppercase">
          READY
        </span>
      </div>

      <div className="flex flex-col gap-3">
        <ButtonLink
          href="/setup"
          variant="primary"
          size="lg"
          className="min-h-13 w-full justify-between px-5 font-display text-[15.5px] font-bold shadow-brand sm:text-base"
        >
          <span className="inline-flex items-center gap-2">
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
            className="min-h-12 w-full justify-between px-5 text-[15px]"
          >
            <span className="inline-flex items-center gap-2">
              <RotateCcw aria-hidden="true" className="size-4 shrink-0 text-danger" />
              <span>处理 {dueCount} 条到期盲区</span>
            </span>
            <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-ink-subtle" />
          </ButtonLink>
        ) : isHydrated && hasCompletedOnboarding ? (
          <ButtonLink
            href="/learn"
            variant="secondary"
            size="lg"
            className="min-h-12 w-full justify-between px-5 text-[15px]"
          >
            <span className="inline-flex items-center gap-2">
              <Terminal aria-hidden="true" className="size-4 shrink-0 text-brand-ink" />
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
              className: "min-h-12 w-full justify-between px-5 text-[15px]",
            })}
          >
            <span className="inline-flex items-center gap-2">
              <ArrowUp aria-hidden="true" className="size-4 shrink-0 text-ink-subtle" />
              <span>再试 10 秒启发式追问</span>
            </span>
            <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-ink-subtle" />
          </a>
        )}
      </div>

      <p className="mt-4 border-t border-line/70 pt-3 text-center text-xs font-medium text-ink-subtle sm:text-[13px]">
        定级摸底与本地代码沙盒运行均 0 轮次消耗
      </p>
    </div>
  );
}
