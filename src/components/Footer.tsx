"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/ui/Logo";

const LINK_GROUPS = [
  {
    title: "学习核心",
    items: [
      { href: "/courses", label: "SQL 课程路线图" },
      { href: "/learn", label: "双栏苏格拉底工作台" },
      { href: "/review", label: "盲区间隔复习" },
    ],
  },
  {
    title: "账户与算力",
    items: [
      { href: "/login", label: "邮箱验证领 50 轮" },
      { href: "/billing", label: "¥9.9 算力包与兑换" },
      { href: "/account", label: "个人与额度账本" },
    ],
  },
];

export function Footer() {
  const pathname = usePathname();
  if (pathname === "/learn") return null;

  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
          <div className="max-w-sm space-y-3">
            <Logo />
            <p className="text-[12px] leading-relaxed text-ink-muted">
              面向计算机学习者的中文苏格拉底学习工作台。以结构化路线图、分层启发引导与独立变式验证为核心。
            </p>
            <p className="rounded-control border border-warning-line bg-warning-soft px-2.5 py-1.5 text-[12px] leading-relaxed text-warning">
              当前为 MVP v0.1（Stage 2 本地 Mock 原型），数据与推理均在浏览器本地模拟。
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 text-[12px] sm:grid-cols-3">
            {LINK_GROUPS.map((group) => (
              <div key={group.title} className="space-y-2.5">
                <div className="text-[13px] font-semibold text-ink">{group.title}</div>
                <ul className="space-y-2">
                  {group.items.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="-my-1 inline-flex min-h-6 items-center py-1 text-ink-muted transition-colors duration-150 hover:text-brand-ink"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            <div className="space-y-2.5">
              <div className="font-mono text-[12px] uppercase tracking-[0.14em] text-ink-subtle">
                首版范围声明
              </div>
              <ul className="space-y-2 text-ink-muted">
                <li>SQL 基础 8 节点</li>
                <li>手工推导与表达式</li>
                <li>暂不含在线代码沙盒</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-line pt-5 text-[12px] text-ink-subtle sm:flex-row">
          <span>© 2026 码途 MATU · MVP v0.1 原型演示</span>
          <span className="num">遵循原子预占-结算-释放规则 · 进度与提示依赖独立记账</span>
        </div>
      </div>
    </footer>
  );
}