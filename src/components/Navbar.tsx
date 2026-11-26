"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, KeyRound, Sparkles } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Logo } from "@/components/ui/Logo";
import { buttonClass } from "@/components/ui/Button";
import { useLearnState, useReviewState } from "@/lib/state/hooks";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "首页", mobileLabel: "首页" },
  { href: "/setup", label: "定制路线", mobileLabel: "定制" },
  { href: "/learn", label: "学习工作台", mobileLabel: "工作台" },
  { href: "/review", label: "盲区复习", mobileLabel: "复习" },
];

export function Navbar() {
  const pathname = usePathname();
  const { guestMaxTurns, guestTurnsUsed, hasUserApiKey, hasCompletedOnboarding } = useLearnState();
  const { misconceptions } = useReviewState();

  const remainingTurns = Math.max(0, guestMaxTurns - guestTurnsUsed);
  const dueCount = misconceptions.filter((m) => m.isDueToday).length;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/88 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-5 lg:gap-7">
          <Logo className="shrink-0" />

          <nav aria-label="主导航" className="hidden items-center gap-0.5 md:flex">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative inline-flex items-center gap-1.5 rounded-control px-2.5 py-1.5 text-[13px] font-medium transition-colors duration-150",
                    active ? "text-ink" : "text-ink-muted hover:bg-surface-muted hover:text-ink"
                  )}
                >
                  <span>{item.label}</span>
                  {item.href === "/review" && dueCount > 0 && (
                    <span className="num inline-flex h-4 min-w-4 items-center justify-center rounded-pill bg-danger px-1 font-mono text-[11px] font-semibold text-on-danger">
                      {dueCount}
                    </span>
                  )}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-x-2.5 -bottom-[13px] h-0.5 origin-center rounded-pill bg-brand transition-[opacity,transform] duration-200",
                      active ? "scale-x-100 opacity-100" : "scale-x-50 opacity-0"
                    )}
                  />
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <ThemeToggle className="shrink-0" />

          <Link
            href="/setup"
            className="inline-flex min-h-8 items-center gap-1.5 rounded-pill border border-line bg-surface px-2.5 py-1 text-[12px] text-ink-muted transition-colors duration-150 hover:border-brand-line hover:text-brand-ink sm:px-3 sm:py-1.5"
            title="查看剩余体验轮次或重新定制学习路线"
          >
            {hasUserApiKey ? (
              <>
                <KeyRound aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-success" />
                <span className="font-medium text-success">自备 Key</span>
              </>
            ) : (
              <>
                <Sparkles aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-brand-ink" />
                <span>
                  <span className="hidden sm:inline">免费体验 </span>
                  <strong className="num font-mono font-semibold text-ink">
                    {remainingTurns}/{guestMaxTurns}
                  </strong>
                  <span className="hidden sm:inline"> 轮</span>
                </span>
              </>
            )}
          </Link>

          {pathname !== "/learn" && pathname !== "/setup" && (
            <Link
              href={hasCompletedOnboarding ? "/learn" : "/setup"}
              className={buttonClass({ size: "sm", className: "hidden shrink-0 sm:inline-flex" })}
            >
              <span>{hasCompletedOnboarding ? "继续学习" : "定制路线"}</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      <nav
        aria-label="移动端主导航"
        className="flex items-center justify-between gap-1 overflow-x-auto border-t border-line px-3 py-1.5 [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex min-h-8 shrink-0 items-center gap-1 rounded-control px-2.5 py-1 text-[12px] font-medium transition-colors duration-150",
                active
                  ? "bg-brand-soft text-brand-ink"
                  : "text-ink-muted hover:bg-surface-muted hover:text-ink"
              )}
            >
              <span>{item.mobileLabel}</span>
              {item.href === "/review" && dueCount > 0 && (
                <span className="num inline-flex h-4 min-w-4 items-center justify-center rounded-pill bg-danger px-1 font-mono text-[11px] font-semibold text-on-danger">
                  {dueCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
