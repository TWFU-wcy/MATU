"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Coins, ShieldAlert, User } from "lucide-react";
import { useMockState } from "@/lib/mock-state";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "首页" },
  { href: "/courses", label: "课程路线" },
  { href: "/learn", label: "学习工作台" },
  { href: "/review", label: "盲区复习" },
  { href: "/billing", label: "算力包" },
  { href: "/account", label: "个人账本" },
];

export function Navbar() {
  const pathname = usePathname();
  const { isLoggedIn, email, balances, isPackRefundFrozen, misconceptions } = useMockState();

  const totalAvailable = balances.reduce((acc, b) => {
    if (b.kind === "pack" && isPackRefundFrozen) return acc;
    return acc + b.available;
  }, 0);
  const totalReserved = balances.reduce((acc, b) => acc + b.reserved, 0);
  const dueCount = misconceptions.filter((m) => m.isDueToday).length;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <div className="flex items-center gap-8">
          <Link href="/" className="group flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm transition-transform group-hover:scale-105">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 17l5-5 4 4 7-8" />
                <circle cx="20" cy="8" r="1.5" fill="currentColor" />
                <circle cx="9" cy="12" r="1.5" fill="currentColor" />
              </svg>
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-bold tracking-tight text-slate-900">码途</span>
              <span className="font-mono text-xs font-semibold tracking-wider text-blue-600">MATU</span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-blue-50/90 text-blue-700"
                      : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                  )}
                >
                  <span>{item.label}</span>
                  {item.href === "/review" && dueCount > 0 && (
                    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                      {dueCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          {isLoggedIn ? (
            <Link
              href="/account"
              className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-700 transition hover:border-slate-300 hover:bg-slate-100 sm:flex"
              title="查看分类额度与不可变流水"
            >
              <Coins className="h-3.5 w-3.5 text-amber-500" />
              <span className="font-medium">
                可用 <strong className="font-mono text-slate-900">{totalAvailable}</strong> 轮
              </span>
              {totalReserved > 0 && (
                <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                  处理中 {totalReserved}
                </span>
              )}
              {isPackRefundFrozen && (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                  <ShieldAlert className="h-3 w-3" />
                  冻结
                </span>
              )}
            </Link>
          ) : (
            <span className="hidden text-xs text-slate-500 sm:inline">未登录（只读浏览）</span>
          )}

          {isLoggedIn ? (
            <Link
              href="/login"
              className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 lg:inline-flex"
              title="账号与邮箱验证管理"
            >
              <User className="h-3.5 w-3.5 text-slate-500" />
              <span>{email.split("@")[0]}</span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              登录领 50 轮
            </Link>
          )}

          {pathname !== "/learn" && (
            <Link
              href="/learn"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700"
            >
              <span>开始学习</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* Mobile Nav */}
      <div className="flex gap-1 overflow-x-auto border-t border-slate-100 bg-white px-4 py-2 md:hidden">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                active ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600"
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </header>
  );
}
