import Link from "next/link";
import { Logo } from "@/components/ui/Logo";

const FOOTER_LINKS = [
  { href: "/setup", label: "定制学习路线", mobileLabel: "定制路线" },
  { href: "/learn", label: "学习工作台", mobileLabel: "工作台" },
  { href: "/review", label: "盲区复习", mobileLabel: "盲区复习" },
];

export function Footer() {
  return (
    <footer className="matu-glass-strong relative z-10 border-t border-line/90">
      <div className="mx-auto flex max-w-[96rem] flex-col gap-2 px-4 py-4 sm:gap-2.5 sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:justify-between lg:px-10 xl:px-12">
        <div className="flex items-center justify-between gap-2 lg:justify-start lg:gap-4">
          <Logo className="shrink-0" />

          {/* 移动端与 Logo 同行展示精简导航链接，避免多行换行占屏；桌面端隐藏由右侧完整导航接管 */}
          <nav aria-label="移动端页脚导航" className="flex shrink-0 items-center gap-2.5 text-[13px] sm:gap-3.5 sm:text-[13.5px] lg:hidden">
            {FOOTER_LINKS.map(({ href, mobileLabel }) => (
              <Link
                key={href}
                href={href}
                prefetch={false}
                className="inline-flex min-h-8 items-center whitespace-nowrap font-medium text-ink-muted hover:text-brand-ink"
              >
                {mobileLabel}
              </Link>
            ))}
          </nav>

          <p className="hidden text-[13.5px] leading-relaxed text-ink-muted lg:block">
            先诊水平再造路线的全学科苏格拉底编程导师 · 免登录即赠 15 轮真实 AI 体验
          </p>
        </div>

        <p className="text-xs leading-snug text-ink-subtle lg:hidden">
          苏格拉底 AI 编程导师 · 免登录赠 15 轮真实体验
        </p>

        <nav aria-label="页脚导航" className="hidden flex-wrap gap-x-5 gap-y-1 pr-32 text-[14.5px] lg:flex">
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
