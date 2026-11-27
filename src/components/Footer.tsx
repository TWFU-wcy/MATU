import Link from "next/link";
import { Logo } from "@/components/ui/Logo";

const FOOTER_LINKS = [
  { href: "/setup", label: "定制学习路线" },
  { href: "/learn", label: "学习工作台" },
  { href: "/review", label: "盲区复习" },
];

export function Footer() {
  return (
    <footer className="matu-glass-strong relative z-10 border-t border-line/90 pb-14 sm:pb-12">
      <div className="mx-auto flex max-w-[96rem] flex-col justify-between gap-4 px-4 py-6 sm:px-6 lg:flex-row lg:items-center lg:px-10 xl:px-12">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Logo />
          <p className="text-xs leading-relaxed text-ink-muted">
            先诊水平再造路线的全学科苏格拉底编程导师 · 免登录即赠 15 轮真实 AI 体验
          </p>
        </div>
        <nav aria-label="页脚导航" className="flex flex-wrap gap-x-5 gap-y-1 pr-0 text-sm lg:pr-32">
          {FOOTER_LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              prefetch={false}
              className="inline-flex min-h-8 items-center text-ink-muted hover:text-brand-ink hover:underline"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
