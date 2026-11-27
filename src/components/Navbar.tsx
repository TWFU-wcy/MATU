"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  Compass,
  Home,
  KeyRound,
  RotateCcw,
  Sparkles,
  Terminal,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Logo } from "@/components/ui/Logo";
import { buttonClass } from "@/components/ui/Button";
import { useLearnState, useReviewState } from "@/lib/state/hooks";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "首页", mobileLabel: "首页", icon: Home },
  { href: "/setup", label: "定制路线", mobileLabel: "定制路线", icon: Compass },
  { href: "/learn", label: "学习工作台", mobileLabel: "工作台", icon: Terminal },
  { href: "/review", label: "盲区复习", mobileLabel: "盲区复习", icon: RotateCcw },
] as const;

export function Navbar() {
  const pathname = usePathname();
  const { guestMaxTurns, guestTurnsUsed, hasUserApiKey, hasCompletedOnboarding } = useLearnState();
  const { misconceptions } = useReviewState();

  const remainingTurns = Math.max(0, guestMaxTurns - guestTurnsUsed);
  const dueCount = misconceptions.filter((m) => m.isDueToday).length;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur-lg">
      <div className="mx-auto flex h-[4.25rem] max-w-[96rem] items-center justify-between gap-3 px-4 sm:gap-4 sm:px-6 lg:px-10 xl:px-12">
        <div className="flex min-w-0 items-center gap-5 lg:gap-8">
          <Logo className="shrink-0" />

          <nav
            aria-label="主导航"
            className="hidden items-center gap-1 rounded-pill border border-line/85 bg-surface/80 p-1 shadow-card md:flex"
          >
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative inline-flex items-center gap-2 rounded-pill px-4 py-1.5 font-display text-[15px] font-semibold tracking-[0.01em] transition-[background-color,color,box-shadow] duration-150",
                    active
                      ? "bg-brand text-on-brand shadow-xs"
                      : "text-ink-muted hover:bg-surface-muted hover:text-ink"
                  )}
                >
                  <Icon
                    aria-hidden="true"
                    className={cn(
                      "h-4 w-4 shrink-0 transition-colors",
                      active ? "text-on-brand" : "text-ink-subtle"
                    )}
                  />
                  <span>{item.label}</span>
                  {item.href === "/review" && dueCount > 0 && (
                    <span
                      className={cn(
                        "num inline-flex h-5 min-w-5 items-center justify-center rounded-pill px-1.5 font-mono text-[11px] font-bold",
                        active ? "bg-white/20 text-on-brand" : "bg-danger text-on-danger"
                      )}
                    >
                      {dueCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          <ThemeToggle className="shrink-0" />

          <Link
            href="/setup"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-pill border border-line bg-surface px-3 py-1.5 font-display text-[13px] font-medium text-ink-muted shadow-card transition-colors duration-150 hover:border-brand-line hover:text-brand-ink sm:px-3.5"
            title="查看剩余体验轮次或重新定制学习路线"
          >
            {hasUserApiKey ? (
              <>
                <KeyRound aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-success" />
                <span className="font-semibold text-success">自备 Key</span>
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
              className={buttonClass({
                size: "sm",
                className: "hidden h-9 shrink-0 px-4 font-display text-[13.5px] font-semibold sm:inline-flex",
              })}
            >
              <span>{hasCompletedOnboarding ? "继续学习" : "开始定制"}</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      <nav
        aria-label="移动端主导航"
        className="flex items-center justify-between gap-1.5 overflow-x-auto border-t border-line bg-surface/60 px-3 py-2 [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-pill px-3 py-1.5 font-display text-[13.5px] font-semibold transition-colors duration-150",
                active
                  ? "bg-brand text-on-brand shadow-xs"
                  : "text-ink-muted hover:bg-surface-muted hover:text-ink"
              )}
            >
              <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              <span>{item.mobileLabel}</span>
              {item.href === "/review" && dueCount > 0 && (
                <span
                  className={cn(
                    "num inline-flex h-4 min-w-4 items-center justify-center rounded-pill px-1 font-mono text-[11px] font-bold",
                    active ? "bg-white/20 text-on-brand" : "bg-danger text-on-danger"
                  )}
                >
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
