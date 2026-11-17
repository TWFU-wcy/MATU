"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Coins, GraduationCap, RotateCcw, ShieldAlert, UserCheck, UserX } from "lucide-react";
import { useMockState } from "@/lib/mock-state";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "课程总览" },
  { href: "/learn", label: "学习工作台" },
  { href: "/review", label: "盲区复习" },
  { href: "/account", label: "个人与额度" },
  { href: "/billing", label: "算力包与兑换" },
];

export function Navbar() {
  const pathname = usePathname();
  const { isLoggedIn, email, balances, isPackRefundFrozen, setLoggedIn, resetAllMock } = useMockState();

  const totalAvailable = balances.reduce((acc, b) => {
    if (b.kind === "pack" && isPackRefundFrozen) return acc;
    return acc + b.available;
  }, 0);
  const totalReserved = balances.reduce((acc, b) => acc + b.reserved, 0);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
              <GraduationCap className="h-4 w-4" />
            </span>
            <span>码途 MATU</span>
            <span className="rounded bg-amber-50 px-1.5 py-0.5 text-xs font-medium text-amber-700 border border-amber-200">
              MVP Mock
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  pathname === item.href
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {isLoggedIn ? (
            <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-700 sm:flex">
              <Coins className="h-3.5 w-3.5 text-amber-600" />
              <span>可用 {totalAvailable} 轮</span>
              {totalReserved > 0 && (
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">
                  处理中 {totalReserved}
                </span>
              )}
              {isPackRefundFrozen && (
                <span className="inline-flex items-center gap-1 rounded bg-rose-100 px-1.5 py-0.5 text-rose-700">
                  <ShieldAlert className="h-3 w-3" />
                  算力包退款冻结
                </span>
              )}
            </div>
          ) : (
            <span className="text-xs text-slate-500">当前未登录（只读浏览模式）</span>
          )}

          <button
            type="button"
            onClick={() => setLoggedIn(!isLoggedIn)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            title="开发演示：切换登录/未登录状态"
          >
            {isLoggedIn ? (
              <>
                <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span className="hidden sm:inline">{email.split("@")[0]}（点此模拟登出）</span>
              </>
            ) : (
              <>
                <UserX className="h-3.5 w-3.5 text-slate-400" />
                <span>模拟登录</span>
              </>
            )}
          </button>

          <Link
            href="/login"
            className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
          >
            登录页
          </Link>

          <button
            type="button"
            onClick={resetAllMock}
            className="rounded-md border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            title="重置全部 Mock 状态"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 移动端导航 */}
      <div className="flex gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 md:hidden">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "shrink-0 rounded-md px-2.5 py-1 text-xs font-medium",
              pathname === item.href ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"
            )}
          >
            {item.label}
          </Link>
        ))}
      </div>

      {/* 首版范围提示条 */}
      <div className="border-t border-slate-100 bg-slate-50 px-4 py-1 text-center text-[11px] text-slate-500">
        <BookOpen className="mr-1 inline h-3 w-3" />
        当前为 Stage 2 静态 Mock 原型：仅包含 MVP v0.1 范围（SQL 基础 8 节点、基础问答、简化复习与 ¥9.9 算力包），所有额度与进度均为本地模拟。
      </div>
    </header>
  );
}
