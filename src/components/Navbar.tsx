"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Coins, ShieldAlert, User } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { DemoControlDrawer } from "@/components/DemoControlDrawer";
import { Logo } from "@/components/ui/Logo";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { useMockState } from "@/lib/mock-state";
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
  const { isLoggedIn, email, balances, isPackRefundFrozen, misconceptions } = useMockState();

  const totalAvailable = balances.reduce((acc, b) => {
    if (b.kind === "pack" && isPackRefundFrozen) return acc;
    return acc + b.available;
  }, 0);
  const totalReserved = balances.reduce((acc, b) => acc + b.reserved, 0);
  const dueCount = misconceptions.filter((m) => m.isDueToday).length;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/88 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-7">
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
                    <span className="num inline-flex h-4 min-w-4 items-center justify-center rounded-pill bg-danger px-1 font-mono text-[12px] font-semibold text-on-danger">
                      {dueCount}
                    </span>
                  )}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-x-2.5 -bottom-[13px] h-px bg-brand transition-opacity duration-150",
                      active ? "opacity-100" : "opacity-0"
                    )}
                  />
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex min-w-0 items-center gap-2">
          <ThemeToggle className="shrink-0" />

          {isLoggedIn ? (
            <Link
              href="/account"
              className="hidden items-center gap-2 rounded-pill border border-line bg-surface px-3 py-1.5 text-[12px] text-ink-muted transition-colors duration-150 hover:border-line-strong sm:flex"
              title="查看分类额度与不可变流水"
            >
              <Coins aria-hidden="true" className="h-3.5 w-3.5 text-warning" />
              <span>
                可用 <strong className="num font-mono font-semibold text-ink">{totalAvailable}</strong> 轮
              </span>
              {totalReserved > 0 && <Badge tone="warning">处理中 {totalReserved}</Badge>}
              {isPackRefundFrozen && (
                <Badge tone="danger">
                  <ShieldAlert aria-hidden="true" className="h-3 w-3" />
                  冻结
                </Badge>
              )}
            </Link>
          ) : (
            <span className="hidden text-[12px] text-ink-subtle sm:inline">未登录（只读浏览）</span>
          )}

          {isLoggedIn ? (
            <Link
              href="/login"
              className="hidden items-center gap-1.5 rounded-control border border-line bg-surface px-2.5 py-1.5 text-[12px] font-medium text-ink-muted transition-colors duration-150 hover:bg-surface-muted hover:text-ink lg:inline-flex"
              title="账号与邮箱验证管理"
            >
              <User aria-hidden="true" className="h-3.5 w-3.5" />
              <span className="max-w-24 truncate">{email.split("@")[0]}</span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="hidden rounded-control border border-line bg-surface px-3 py-1.5 text-[12px] font-medium text-ink-muted transition-colors duration-150 hover:bg-surface-muted hover:text-ink sm:inline-flex"
            >
              登录领 50 轮
            </Link>
          )}

          {pathname !== "/learn" && pathname !== "/" && (
            <Link href="/learn" className={buttonClass({ size: "sm", className: "hidden shrink-0 sm:inline-flex" })}>
              <span>开始学习</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          )}
          <DemoControlDrawer key={pathname} />
        </div>
      </div>

      <nav aria-label="主导航" className="flex items-center justify-between gap-1 overflow-x-auto border-t border-line px-4 py-1.5 [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden">
        {NAV_ITEMS.map((item) => {
          const active = activeHref === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? (pathname === item.href ? "page" : "location") : undefined}
              className={cn(
                "shrink-0 rounded-control px-2.5 py-1 text-[12px] font-medium transition-colors duration-150",
                active
                  ? "bg-brand-soft text-brand-ink"
                  : "text-ink-muted hover:bg-surface-muted hover:text-ink"
              )}
            >
              {item.mobileLabel}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
