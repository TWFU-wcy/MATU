"use client";

import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { T } from "@/components/ui/T";
import { useT } from "@/lib/i18n/locale";

const FOOTER_LINKS = [
  { href: "/setup", labelZh: "定制学习路线", labelEn: "Customize path", mobileZh: "定制路线", mobileEn: "Customize" },
  { href: "/learn", labelZh: "学习工作台", labelEn: "Workbench", mobileZh: "工作台", mobileEn: "Workbench" },
  { href: "/review", labelZh: "盲区复习", labelEn: "Review", mobileZh: "盲区复习", mobileEn: "Review" },
] as const;

export function Footer() {
  const t = useT();
  return (
    <footer className="matu-glass-strong relative z-10 border-t border-line/90">
      <div className="mx-auto flex max-w-[96rem] flex-col gap-2 px-4 py-4 sm:gap-2.5 sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:justify-between lg:px-10 xl:px-12">
        <div className="flex items-center justify-between gap-2 lg:justify-start lg:gap-4">
          <Logo className="shrink-0" />

          {/* 移动端与 Logo 同行展示精简导航链接，避免多行换行占屏；桌面端隐藏由右侧完整导航接管 */}
          <nav aria-label={t("移动端页脚导航", "Mobile footer navigation")} className="flex shrink-0 items-center gap-2.5 text-[13px] sm:gap-3.5 sm:text-[13.5px] lg:hidden">
            {FOOTER_LINKS.map(({ href, mobileZh, mobileEn }) => (
              <Link
                key={href}
                href={href}
                prefetch={false}
                className="inline-flex min-h-8 items-center whitespace-nowrap font-medium text-ink-muted hover:text-brand-ink"
              >
                <T zh={mobileZh} en={mobileEn} />
              </Link>
            ))}
          </nav>

          <p className="hidden text-[13.5px] leading-relaxed text-ink-muted lg:block">
            <T
              zh="先诊水平再造路线的全学科苏格拉底编程导师 · 免登录即赠 15 轮真实 AI 体验"
              en="A Socratic coding tutor across disciplines — diagnose first, then build your path. 15 free real AI turns, no sign-up."
            />
          </p>
        </div>

        <p className="text-xs leading-snug text-ink-subtle lg:hidden">
          <T
            zh="苏格拉底 AI 编程导师 · 免登录赠 15 轮真实体验"
            en="Socratic AI coding tutor · 15 free AI turns without sign-up"
          />
        </p>

        <nav aria-label={t("页脚导航", "Footer navigation")} className="hidden flex-wrap gap-x-5 gap-y-1 pr-32 text-[14.5px] lg:flex">
          {FOOTER_LINKS.map(({ href, labelZh, labelEn }) => (
            <Link
              key={href}
              href={href}
              prefetch={false}
              className="inline-flex min-h-8 items-center text-ink-muted hover:text-brand-ink hover:underline"
            >
              <T zh={labelZh} en={labelEn} />
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
