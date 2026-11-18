"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Coins, ShieldAlert, User } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { DemoControlDrawer } from "@/components/DemoControlDrawer";
import { Logo } from "@/components/ui/Logo";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { IS_DEMO_MODE } from "@/lib/state/demo-config";
import { useAuthState, useReviewState, useWalletState } from "@/lib/state/hooks";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "首页", mobileLabel: "首页" },
  { href: "/courses", label: "课程路线", mobileLabel: "课程" },
  { href: "/learn", label: "学习工作台", mobileLabel: "工作台" },
  { href: "/review", label: "盲区复习", mobileLabel: "复习" },
  { href: "/billing", label: "算力包", mobileLabel: "算力" },
  { href: "/account", label: "个人账本", mobileLabel: "账本" },
];

export function Navbar() {
  const pathname = usePathname();
  const activeHref = pathname.startsWith("/courses/") || pathname === "/explore" ? "/courses" : pathname;
  const { isLoggedIn, email } = useAuthState();
  const { balances, isPackRefundFrozen } = useWalletState();
  const { misconceptions } = useReviewState();

  const totalAvailable = balances.reduce((acc, b) => {
    if (b.kind === "pack" && isPackRefundFrozen) return acc;
    return acc + b.available;
  }, 0);
  const totalReserved = balances.reduce((acc, b) => acc + b.reserved, 0);
  const dueCount = misconceptions.filter((m) => m.isDueToday).length;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/88 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-5 lg:gap-7">
          <Logo className="shrink-0" />

          <nav aria-label="主导航" className="hidden items-center gap-0.5 md:flex">
            {NAV_ITEMS.map((item) => {
              const active = activeHref === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? (pathname === item.href ? "page" : "location") : undefined}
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

          {isLoggedIn ? (
            <Link
              href="/account"
              className="inline-flex min-h-8 items-center gap-1.5 rounded-pill border border-line bg-surface px-2.5 py-1 text-[12px] text-ink-muted transition-colors duration-150 hover:border-line-strong sm:px-3 sm:py-1.5"
              title="查看分类额度与不可变流水"
            >
              <Coins aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-warning" />
              <span>
                <span className="hidden sm:inline">可用 </span>
                <strong className="num font-mono font-semibold text-ink">{totalAvailable}</strong>
                <span className="hidden sm:inline"> 轮</span>
                <span className="sm:hidden">轮</span>
              </span>
              {totalReserved > 0 && (
                <Badge tone="warning" className="hidden sm:inline-flex">
                  处理中 {totalReserved}
                </Badge>
              )}
              {isPackRefundFrozen && (
                <Badge tone="danger" className="hidden sm:inline-flex">
                  <ShieldAlert aria-hidden="true" className="h-3 w-3" />
                  冻结
                </Badge>
              )}
            </Link>
          ) : (
            <>
              <span className="hidden text-[12px] text-ink-subtle lg:inline">未登录（只读浏览）</span>
              <Link
                href="/login"
                className="inline-flex min-h-8 items-center rounded-control border border-line bg-surface px-2.5 py-1 text-[12px] font-medium text-ink transition-colors duration-150 hover:bg-surface-muted sm:px-3 sm:py-1.5"
              >
                <span className="sm:hidden">登录</span>
                <span className="hidden sm:inline">登录领 50 轮</span>
              </Link>
            </>
          )}

          {isLoggedIn && (
            <Link
              href="/login"
              className="hidden items-center gap-1.5 rounded-control border border-line bg-surface px-2.5 py-1.5 text-[12px] font-medium text-ink-muted transition-colors duration-150 hover:bg-surface-muted hover:text-ink lg:inline-flex"
              title="账号与邮箱验证管理"
            >
              <User aria-hidden="true" className="h-3.5 w-3.5" />
              <span className="max-w-24 truncate">{email.split("@")[0]}</span>
            </Link>
          )}

          {pathname !== "/learn" && pathname !== "/" && (
            <Link href="/learn" className={buttonClass({ size: "sm", className: "hidden shrink-0 sm:inline-flex" })}>
              <span>开始学习</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          )}
          {IS_DEMO_MODE && <DemoControlDrawer key={pathname} />}
        </div>
      </div>

      <nav
        aria-label="移动端主导航"
        className="flex items-center justify-between gap-1 overflow-x-auto border-t border-line px-3 py-1.5 [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeHref === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? (pathname === item.href ? "page" : "location") : undefined}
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
