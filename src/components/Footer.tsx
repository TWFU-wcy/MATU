"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/ui/Logo";

const FOOTER_LINKS = [
  { href: "/courses", label: "课程路线" },
  { href: "/review", label: "盲区复习" },
  { href: "/login", label: "邮箱验证" },
  { href: "/billing", label: "额度与兑换" },
];

export function Footer() {
  const pathname = usePathname();
  if (pathname === "/learn") return null;

  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 py-6 sm:px-6 lg:flex-row lg:items-center lg:px-8">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Logo />
          <p className="text-xs leading-relaxed text-ink-muted">本地演示原型 · 教学与额度使用模拟数据</p>
        </div>
        <nav aria-label="页脚导航" className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {FOOTER_LINKS.map(({ href, label }) => (
            <Link key={href} href={href} className="inline-flex min-h-8 items-center text-ink-muted hover:text-brand-ink hover:underline">
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
