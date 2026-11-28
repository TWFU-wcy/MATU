"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  Compass,
  Home,
  KeyRound,
  RotateCcw,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LocaleToggle } from "@/components/LocaleToggle";
import { Logo } from "@/components/ui/Logo";
import { T } from "@/components/ui/T";
import { buttonClass } from "@/components/ui/Button";
import { useLocale, useT } from "@/lib/i18n/locale";
import { useIsHydrated, useLearnState, useReviewState } from "@/lib/state/hooks";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", labelZh: "首页", labelEn: "Home", mobileZh: "首页", mobileEn: "Home", icon: Home },
  { href: "/setup", labelZh: "定制路线", labelEn: "Customize", mobileZh: "定制", mobileEn: "Customize", icon: Compass },
  { href: "/learn", labelZh: "学习工作台", labelEn: "Workbench", mobileZh: "工作台", mobileEn: "Workbench", icon: Terminal },
  { href: "/review", labelZh: "盲区复习", labelEn: "Review", mobileZh: "复习", mobileEn: "Review", icon: RotateCcw },
] as const;

export function Navbar() {
  const rawPathname = usePathname() ?? "/";
  const pathname = rawPathname.replace(/\.html$/i, "") || "/";
  const isHydrated = useIsHydrated();
  const locale = useLocale();
  const t = useT();
  const { guestMaxTurns, guestTurnsUsed, hasUserApiKey, hasCompletedOnboarding } = useLearnState();
  const { misconceptions } = useReviewState();
  const [mobileHidden, setMobileHidden] = useState(false);
  const [quotaOpen, setQuotaOpen] = useState(false);
  const lastScrollYRef = useRef(0);
  const quotaMenuRef = useRef<HTMLDivElement>(null);
  const quotaTriggerRef = useRef<HTMLButtonElement>(null);

  const closeQuota = (restoreFocus = false) => {
    setQuotaOpen(false);
    if (restoreFocus) {
      window.requestAnimationFrame(() => {
        quotaTriggerRef.current?.focus();
      });
    }
  };

  useEffect(() => {
    if (!quotaOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (quotaMenuRef.current && !quotaMenuRef.current.contains(event.target as Node)) {
        setQuotaOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setQuotaOpen(false);
        window.requestAnimationFrame(() => {
          quotaTriggerRef.current?.focus();
        });
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [quotaOpen]);

  // 移动端向下滚动自动收缩隐藏顶栏，向上滚动或回到顶部立即显现，节省手机端可视空间（桌面端 md+ 保持常驻吸顶）
  useEffect(() => {
    let rafId = 0;
    lastScrollYRef.current = window.scrollY || 0;

    const update = () => {
      rafId = 0;
      const currentY = Math.max(0, window.scrollY || 0);
      const delta = currentY - lastScrollYRef.current;

      if (currentY < 48) {
        setMobileHidden(false);
      } else if (delta > 8) {
        setMobileHidden(true);
      } else if (delta < -6) {
        setMobileHidden(false);
      }

      lastScrollYRef.current = currentY;
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [pathname]);

  const remainingTurns = Math.max(0, guestMaxTurns - guestTurnsUsed);
  const dueCount = isHydrated ? misconceptions.filter((m) => m.isDueToday).length : 0;

  const handleHomeClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (pathname !== "/") return;
    event.preventDefault();
    const behavior: ScrollBehavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth";
    window.scrollTo({ top: 0, behavior });
  };

  return (
    <header
      onFocus={() => setMobileHidden(false)}
      className={cn(
        "matu-navbar-glass sticky top-0 z-50 border-b border-line/90 transition-transform duration-200 ease-out will-change-transform motion-reduce:transition-none md:translate-y-0",
        mobileHidden && "-translate-y-full"
      )}
    >
      <div className="relative flex h-[4.25rem] w-full items-center px-3 sm:px-6">
        <div className="flex h-full w-full items-center justify-between gap-2 sm:gap-3">
          <div className="flex min-w-0 items-center">
            <Logo className="shrink-0" onClick={handleHomeClick} />

            <nav
              aria-label={t("主导航", "Main navigation")}
              className="hidden items-center gap-0.5 rounded-pill border border-line/85 bg-surface/80 p-1 shadow-card md:ml-6 md:flex lg:ml-10 lg:gap-1 xl:ml-16 2xl:ml-24"
            >
              {NAV_ITEMS.map((item) => {
                const active = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={false}
                    onClick={item.href === "/" ? handleHomeClick : undefined}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-pill px-2.5 py-1.5 font-display text-[13.5px] font-semibold tracking-[0.01em] transition-[background-color,color,box-shadow] duration-150 lg:gap-2 lg:px-3.5 lg:text-[14.5px] xl:px-4 xl:text-[15px]",
                      active
                        ? "bg-brand text-on-brand shadow-xs"
                        : "text-ink-muted hover:bg-surface-muted hover:text-ink"
                    )}
                  >
                    <Icon
                      aria-hidden="true"
                      className={cn(
                        "hidden h-4 w-4 shrink-0 transition-colors lg:inline-block",
                        active ? "text-on-brand" : "text-ink-subtle"
                      )}
                    />
                    <span>
                      <T zh={item.labelZh} en={item.labelEn} />
                    </span>
                    {item.href === "/review" && dueCount > 0 && (
                      <span
                        className={cn(
                          "num inline-flex h-5 min-w-5 items-center justify-center rounded-pill px-1.5 font-mono text-[11px] font-bold",
                          active ? "bg-white/20 text-on-brand" : "bg-danger text-on-danger"
                        )}
                      >
                        {dueCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 lg:gap-2.5">
          <LocaleToggle />
          <ThemeToggle className="shrink-0" />

          <div ref={quotaMenuRef} className="relative shrink-0">
            <button
              ref={quotaTriggerRef}
              type="button"
              aria-expanded={quotaOpen}
              aria-haspopup="dialog"
              onClick={() => setQuotaOpen((prev) => !prev)}
              className={cn(
                "inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-pill border bg-surface px-2.5 py-1.5 font-display text-[12.5px] font-medium text-ink-muted shadow-card transition-colors duration-150 hover:border-brand-line hover:text-brand-ink sm:px-3 sm:text-[13px] xl:px-3.5",
                quotaOpen ? "border-brand text-brand-ink" : "border-line"
              )}
              title={t("查看剩余体验轮次与额度说明", "View remaining trial turns")}
            >
              {isHydrated && hasUserApiKey ? (
                <>
                  <KeyRound aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-success" />
                  <span className="font-semibold text-success">
                    {locale === "en" ? "Own key" : "自备 Key"}
                  </span>
                </>
              ) : (
                <>
                  <Sparkles aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-brand-ink" />
                  {locale === "en" ? (
                    <span>
                      <span className="hidden xl:inline">Trial </span>
                      <strong className="num font-mono font-semibold text-ink">
                        {isHydrated ? remainingTurns : "—"}
                        <span className="hidden xl:inline">/{guestMaxTurns}</span>
                      </strong>
                      <span> left</span>
                    </span>
                  ) : (
                    <span>
                      <span className="xl:hidden">余 </span>
                      <span className="hidden xl:inline">免费体验 </span>
                      <strong className="num font-mono font-semibold text-ink">
                        {isHydrated ? remainingTurns : "—"}
                        <span className="hidden xl:inline">/{guestMaxTurns}</span>
                      </strong>
                      <span> 轮</span>
                    </span>
                  )}
                </>
              )}
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  "h-3 w-3 shrink-0 text-ink-subtle transition-transform duration-150",
                  quotaOpen && "rotate-180 text-brand-ink"
                )}
              />
            </button>

            {quotaOpen && (
              <div
                role="dialog"
                aria-label={t("免费体验轮次说明", "Trial turns")}
                className="matu-enter absolute top-full right-0 z-50 mt-2 w-72 max-w-[calc(100vw-1.5rem)] rounded-card border border-line bg-surface p-4 text-left shadow-pop"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-display text-sm font-semibold text-ink">
                    {isHydrated && hasUserApiKey
                      ? t("已启用自备 API Key", "Your own API key is active")
                      : locale === "en"
                        ? `${isHydrated ? remainingTurns : "—"} / ${guestMaxTurns} free trial turns left`
                        : `剩余 ${isHydrated ? remainingTurns : "—"} / ${guestMaxTurns} 轮免费体验`}
                  </p>
                  <button
                    type="button"
                    aria-label={t("关闭说明", "Close")}
                    onClick={() => closeQuota(true)}
                    className="-mt-1 -mr-1 rounded p-1 text-ink-subtle transition-colors hover:bg-surface-muted hover:text-ink"
                  >
                    <X aria-hidden="true" className="size-3.5" />
                  </button>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  {hasUserApiKey
                    ? t(
                        "当前对话将直接通过你填入的 API Key 调用模型，不消耗站内免费体验轮次。",
                        "Conversations call the model with your own API key and do not consume free trial turns."
                      )
                    : t(
                        "学习工作台对话与盲区复习共用当前免费体验轮次；摸底测试与本地代码台运行不消耗轮次。",
                        "Workbench conversations and review share the same free trial turns; the placement test and local sandbox runs do not consume turns."
                      )}
                </p>
                {!hasUserApiKey && (
                  <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                    <T
                      zh="体验轮次用完后，可在学习工作台底部或盲区复习页页头点击「自备 API Key」，填入阿里云百炼或 DeepSeek 密钥继续使用（仅存内存、不落盘）。"
                      en="When trial turns run out, open “Own API key” in the workbench or review header and paste an Alibaba Cloud Bailian or DeepSeek key to keep going (kept in memory only)."
                    />
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                  {!hasCompletedOnboarding ? (
                    <>
                      <Link
                        href="/setup"
                        prefetch={false}
                        onClick={() => closeQuota(false)}
                        className={buttonClass({ size: "sm" })}
                      >
                        <T zh="定制学习路线" en="Customize my path" />
                      </Link>
                      {pathname !== "/" && (
                        <Link
                          href="/"
                          prefetch={false}
                          onClick={() => closeQuota(false)}
                          className={buttonClass({ variant: "secondary", size: "sm" })}
                        >
                          <T zh="首页体验" en="Try on home" />
                        </Link>
                      )}
                    </>
                  ) : (
                    <>
                      {pathname !== "/learn" ? (
                        <Link
                          href="/learn"
                          prefetch={false}
                          onClick={() => closeQuota(false)}
                          className={buttonClass({ size: "sm" })}
                        >
                          <T zh="去学习工作台" en="Open workbench" />
                        </Link>
                      ) : (
                        <Link
                          href="/review"
                          prefetch={false}
                          onClick={() => closeQuota(false)}
                          className={buttonClass({ size: "sm" })}
                        >
                          <T zh="盲区复习" en="Blind-spot review" />
                        </Link>
                      )}
                      <Link
                        href="/setup"
                        prefetch={false}
                        onClick={() => closeQuota(false)}
                        className={buttonClass({ variant: "secondary", size: "sm" })}
                      >
                        <T zh="重新定制" en="Restart path" />
                      </Link>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          {pathname !== "/learn" &&
            pathname !== "/setup" &&
            !(pathname === "/" && !hasCompletedOnboarding) && (
            <Link
              href={hasCompletedOnboarding ? "/learn" : "/setup"}
              prefetch={false}
              className={buttonClass({
                size: "sm",
                className:
                  "hidden h-9 shrink-0 whitespace-nowrap px-3.5 font-display text-[13.5px] font-semibold lg:inline-flex xl:px-4",
              })}
            >
              <span>
                <T
                  zh={hasCompletedOnboarding ? "继续学习" : "开始定制"}
                  en={hasCompletedOnboarding ? "Continue" : "Get started"}
                />
              </span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          )}
          </div>
        </div>
      </div>

      <nav
        aria-label={t("移动端主导航", "Primary navigation")}
        className="grid grid-cols-4 gap-1 border-t border-line/85 bg-surface/95 px-2 py-1.5 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              onClick={item.href === "/" ? handleHomeClick : undefined}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex min-h-9 min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-pill px-2 py-1.5 font-display text-[12.5px] font-semibold transition-colors duration-150 sm:gap-1.5 sm:text-[13.5px]",
                active
                  ? "bg-brand text-on-brand shadow-xs"
                  : "text-ink-muted hover:bg-surface-muted hover:text-ink"
              )}
            >
              <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                <T zh={item.mobileZh} en={item.mobileEn} />
              </span>
              {item.href === "/review" && dueCount > 0 && (
                <span
                  className={cn(
                    "num inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-pill px-1 font-mono text-[10px] font-bold",
                    active ? "bg-white/20 text-on-brand" : "bg-danger text-on-danger"
                  )}
                >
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
