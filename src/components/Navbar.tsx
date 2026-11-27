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
import { Logo } from "@/components/ui/Logo";
import { buttonClass } from "@/components/ui/Button";
import { useIsHydrated, useLearnState, useReviewState } from "@/lib/state/hooks";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "首页", mobileLabel: "首页", icon: Home },
  { href: "/setup", label: "定制路线", mobileLabel: "定制", icon: Compass },
  { href: "/learn", label: "学习工作台", mobileLabel: "工作台", icon: Terminal },
  { href: "/review", label: "盲区复习", mobileLabel: "复习", icon: RotateCcw },
] as const;

export function Navbar() {
  const rawPathname = usePathname() ?? "/";
  const pathname = rawPathname.replace(/\.html$/i, "") || "/";
  const isHydrated = useIsHydrated();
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
  const isWorkbenchLayout = pathname === "/learn" && hasCompletedOnboarding;

  return (
    <header
      onFocus={() => setMobileHidden(false)}
      className={cn(
        "matu-navbar-glass sticky top-0 z-50 border-b border-line/90 transition-transform duration-200 ease-out will-change-transform motion-reduce:transition-none md:translate-y-0",
        mobileHidden && "-translate-y-full"
      )}
    >
      <div
        className={cn(
          "relative flex h-[4.25rem] w-full items-center",
          isWorkbenchLayout
            ? "px-3 sm:px-6 lg:px-0"
            : "px-3 sm:px-6 lg:pl-6 lg:pr-10 xl:pr-12 min-[1800px]:px-0"
        )}
      >
        <div
          className={cn(
            "flex h-full w-full items-center justify-between gap-2 sm:gap-3",
            isWorkbenchLayout
              ? "lg:pr-5 xl:pr-6"
              : "min-[1800px]:mx-auto min-[1800px]:max-w-[96rem] min-[1800px]:px-12"
          )}
        >
          <div
            className={cn(
              "flex min-w-0 items-center gap-3 lg:gap-5 xl:gap-6",
              isWorkbenchLayout &&
                "lg:pl-[calc(15rem+1.25rem)] xl:pl-[calc(16.5rem+1.5rem)] 2xl:pl-[calc(17.5rem+1.5rem)]"
            )}
          >
            <Logo
              className={cn(
                "shrink-0",
                isWorkbenchLayout
                  ? "lg:absolute lg:top-1/2 lg:left-5 lg:-translate-y-1/2 lg:z-10"
                  : "min-[1800px]:absolute min-[1800px]:top-1/2 min-[1800px]:left-6 min-[1800px]:-translate-y-1/2 min-[1800px]:z-10"
              )}
            />

            <nav
              aria-label="主导航"
              className="hidden items-center gap-0.5 rounded-pill border border-line/85 bg-surface/80 p-1 shadow-card md:flex lg:gap-1"
            >
              {NAV_ITEMS.map((item) => {
                const active = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={false}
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
                    <span>{item.label}</span>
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
              title="查看剩余体验轮次与额度说明"
            >
              {isHydrated && hasUserApiKey ? (
                <>
                  <KeyRound aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-success" />
                  <span className="font-semibold text-success">自备 Key</span>
                </>
              ) : (
                <>
                  <Sparkles aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-brand-ink" />
                  <span>
                    <span className="xl:hidden">余 </span>
                    <span className="hidden xl:inline">免费体验 </span>
                    <strong className="num font-mono font-semibold text-ink">
                      {isHydrated ? remainingTurns : "—"}
                      <span className="hidden xl:inline">/{guestMaxTurns}</span>
                    </strong>
                    <span> 轮</span>
                  </span>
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
                aria-label="免费体验轮次说明"
                className="matu-enter absolute top-full right-0 z-50 mt-2 w-72 max-w-[calc(100vw-1.5rem)] rounded-card border border-line bg-surface p-4 text-left shadow-pop"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-display text-sm font-semibold text-ink">
                    {isHydrated && hasUserApiKey
                      ? "已启用自备 API Key"
                      : `剩余 ${isHydrated ? remainingTurns : "—"} / ${guestMaxTurns} 轮免费体验`}
                  </p>
                  <button
                    type="button"
                    aria-label="关闭说明"
                    onClick={() => closeQuota(true)}
                    className="-mt-1 -mr-1 rounded p-1 text-ink-subtle transition-colors hover:bg-surface-muted hover:text-ink"
                  >
                    <X aria-hidden="true" className="size-3.5" />
                  </button>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  {hasUserApiKey
                    ? "当前对话将直接通过你填入的 API Key 调用模型，不消耗站内免费体验轮次。"
                    : "学习工作台对话与盲区复习共用当前免费体验轮次；摸底测试与本地代码台运行不消耗轮次。"}
                </p>
                {!hasUserApiKey && (
                  <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                    体验轮次用完后，可在学习工作台底部或盲区复习页页头点击「自备 API Key」，填入阿里云百炼或 DeepSeek 密钥继续使用（仅存内存、不落盘）。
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
                        定制学习路线
                      </Link>
                      {pathname !== "/" && (
                        <Link
                          href="/"
                          prefetch={false}
                          onClick={() => closeQuota(false)}
                          className={buttonClass({ variant: "secondary", size: "sm" })}
                        >
                          首页体验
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
                          去学习工作台
                        </Link>
                      ) : (
                        <Link
                          href="/review"
                          prefetch={false}
                          onClick={() => closeQuota(false)}
                          className={buttonClass({ size: "sm" })}
                        >
                          盲区复习
                        </Link>
                      )}
                      <Link
                        href="/setup"
                        prefetch={false}
                        onClick={() => closeQuota(false)}
                        className={buttonClass({ variant: "secondary", size: "sm" })}
                      >
                        重新定制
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
              <span>{hasCompletedOnboarding ? "继续学习" : "开始定制"}</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          )}
          </div>
        </div>
      </div>

      <nav
        aria-label="移动端主导航"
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
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex min-h-9 min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-pill px-2 py-1.5 font-display text-[12.5px] font-semibold transition-colors duration-150 sm:gap-1.5 sm:text-[13.5px]",
                active
                  ? "bg-brand text-on-brand shadow-xs"
                  : "text-ink-muted hover:bg-surface-muted hover:text-ink"
              )}
            >
              <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{item.mobileLabel}</span>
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
