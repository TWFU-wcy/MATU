"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Footer() {
  const pathname = usePathname();
  if (pathname === "/learn") return null;

  return (
    <footer className="border-t border-slate-200/80 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
          <div className="max-w-sm space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 17l5-5 4 4 7-8" />
                </svg>
              </span>
              <span className="text-base font-bold text-slate-900">码途 MATU</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              面向计算机学习者的中文苏格拉底学习工作台。以结构化路线图、分层启发引导与独立变式验证为核心。
            </p>
            <p className="inline-block rounded-md border border-amber-200/80 bg-amber-50/80 px-2.5 py-1 text-[11px] text-amber-800">
              当前为 MVP v0.1（Stage 2 本地 Mock 原型），数据与推理均在浏览器本地模拟。
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 text-xs">
            <div className="space-y-2.5">
              <div className="font-semibold text-slate-900">学习核心</div>
              <ul className="space-y-2 text-slate-500">
                <li>
                  <Link href="/courses" className="hover:text-blue-600">
                    SQL 课程路线图
                  </Link>
                </li>
                <li>
                  <Link href="/learn" className="hover:text-blue-600">
                    双栏苏格拉底工作台
                  </Link>
                </li>
                <li>
                  <Link href="/review" className="hover:text-blue-600">
                    盲区间隔复习
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <div className="font-semibold text-slate-900">账户与算力</div>
              <ul className="space-y-2 text-slate-500">
                <li>
                  <Link href="/login" className="hover:text-blue-600">
                    邮箱验证领 50 轮
                  </Link>
                </li>
                <li>
                  <Link href="/billing" className="hover:text-blue-600">
                    ¥9.9 算力包与兑换
                  </Link>
                </li>
                <li>
                  <Link href="/account" className="hover:text-blue-600">
                    个人与额度账本
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <div className="font-semibold text-slate-900">首版范围声明</div>
              <ul className="space-y-2 text-slate-400">
                <li>SQL 基础 8 节点</li>
                <li>手工推导与表达式</li>
                <li>暂不含在线代码沙盒</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-100 pt-6 text-[11px] text-slate-400 sm:flex-row">
          <span>© 2026 码途 MATU · MVP v0.1 原型演示</span>
          <span>遵循原子预占-结算-释放规则 · 进度与提示依赖独立记账</span>
        </div>
      </div>
    </footer>
  );
}
