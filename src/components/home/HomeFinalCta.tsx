"use client";

import { ArrowRight, ArrowUp, RotateCcw, Sparkles, Terminal } from "lucide-react";
import { ButtonLink, buttonClass } from "@/components/ui/Button";
import { useIsHydrated, useLearnState, useReviewState } from "@/lib/state/hooks";

/**
 * 首页底部收口 CTA：
 * - 根据本地学习与盲区状态动态决定次级入口，避免将无盲区的新访客引导至空复习页。
 */
export function HomeFinalCta() {
  const isHydrated = useIsHydrated();
  const { hasCompletedOnboarding } = useLearnState();
  const { misconceptions } = useReviewState();

  const dueCount = isHydrated ? misconceptions.filter((m) => m.isDueToday).length : 0;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <ButtonLink href="/setup" variant="primary" size="lg" className="shadow-brand">
        <Sparkles aria-hidden="true" className="size-4" />
        定制我的学习路线
        <ArrowRight aria-hidden="true" className="size-4" />
      </ButtonLink>

      {dueCount > 0 ? (
        <ButtonLink href="/review" variant="secondary" size="lg">
          <RotateCcw aria-hidden="true" className="size-4 text-danger" />
          <span>处理 {dueCount} 条到期盲区</span>
        </ButtonLink>
      ) : isHydrated && hasCompletedOnboarding ? (
        <ButtonLink href="/learn" variant="secondary" size="lg">
          <Terminal aria-hidden="true" className="size-4 text-brand-ink" />
          回到学习工作台
        </ButtonLink>
      ) : (
        <a href="#try-socratic" className={buttonClass({ variant: "secondary", size: "lg" })}>
          <ArrowUp aria-hidden="true" className="size-4 text-ink-subtle" />
          再试 10 秒追问
        </a>
      )}
    </div>
  );
}
