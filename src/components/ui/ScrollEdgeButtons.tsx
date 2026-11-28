"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useT } from "@/lib/i18n/locale";
import { cn } from "@/lib/utils";

const MIN_OVERFLOW_PX = 420;
const TRIGGER_OFFSET_PX = 240;
const IDLE_HIDE_MS = 1500;

/**
 * 长滚动页面「滚动到顶 / 滚动到底」浮动快捷按钮：
 * - 仅在触发滚动动作时显现，页面停止滚动约 1.5s 后自动渐隐（悬停或键盘获焦时暂停隐藏），避免静止阅读时压住移动端卡片边缘
 * - 定位在右下角浮标上方（bottom-20），避免遮挡平台角标与页脚链接
 * - 遵循无障碍焦点管理：当前获焦按钮隐藏时自动将焦点安全转回主内容区
 */
export function ScrollEdgeButtons() {
  const t = useT();
  const rawPathname = usePathname() ?? "/";
  const pathname = rawPathname.replace(/\.html$/i, "") || "/";
  const isHome = pathname === "/";
  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);
  const [scrollActive, setScrollActive] = useState(false);
  const topBtnRef = useRef<HTMLButtonElement>(null);
  const bottomBtnRef = useRef<HTMLButtonElement>(null);
  const isInteractingRef = useRef(false);
  const hideTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let rafId = 0;

    const clearHideTimer = () => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    };

    const scheduleIdleHide = () => {
      clearHideTimer();
      hideTimerRef.current = window.setTimeout(() => {
        hideTimerRef.current = null;
        if (!isInteractingRef.current) {
          setScrollActive(false);
        }
      }, IDLE_HIDE_MS);
    };

    const update = (fromScroll: boolean) => {
      rafId = 0;
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop || 0;
      const viewportHeight = window.innerHeight;
      const scrollHeight = doc.scrollHeight;
      const maxScroll = scrollHeight - viewportHeight;

      const minOverflow = Math.max(MIN_OVERFLOW_PX, Math.round(viewportHeight * 0.55));

      if (maxScroll < minOverflow) {
        setCanScrollUp(false);
        setCanScrollDown(false);
        setScrollActive(false);
        clearHideTimer();
        return;
      }

      const nextUp = scrollTop > TRIGGER_OFFSET_PX;
      const nextDown = scrollTop < maxScroll - TRIGGER_OFFSET_PX;

      if (!nextUp && document.activeElement === topBtnRef.current) {
        document.getElementById("main")?.focus({ preventScroll: true });
      }
      if (!nextDown && document.activeElement === bottomBtnRef.current) {
        document.getElementById("main")?.focus({ preventScroll: true });
      }

      setCanScrollUp(nextUp);
      setCanScrollDown(nextDown);

      if (fromScroll && (nextUp || nextDown)) {
        setScrollActive(true);
        if (!isInteractingRef.current) {
          scheduleIdleHide();
        }
      }
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => update(true));
    };

    const onResize = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => update(false));
    };

    update(false);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(document.body);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      clearHideTimer();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      resizeObserver?.disconnect();
    };
  }, []);

  const showTop = canScrollUp && scrollActive;
  const showBottom = canScrollDown && scrollActive;

  if (!canScrollUp && !canScrollDown) return null;

  const pauseAutoHide = () => {
    isInteractingRef.current = true;
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  };

  const resumeAutoHide = () => {
    isInteractingRef.current = false;
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      hideTimerRef.current = null;
      if (!isInteractingRef.current) {
        setScrollActive(false);
      }
    }, IDLE_HIDE_MS);
  };

  const getBehavior = (): ScrollBehavior =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: getBehavior() });
  };

  const scrollToBottom = () => {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: getBehavior() });
  };

  return (
    <div
      role="group"
      aria-label={t("页面快速滚动", "Quick page scroll")}
      onMouseEnter={pauseAutoHide}
      onMouseLeave={resumeAutoHide}
      onFocus={pauseAutoHide}
      onBlur={resumeAutoHide}
      className={cn(
        "fixed right-2.5 bottom-20 z-30 flex flex-col gap-1.5 sm:right-3 lg:right-2 xl:right-2.5",
        isHome && "xl:hidden",
        !showTop && !showBottom && "pointer-events-none"
      )}
    >
      <button
        ref={topBtnRef}
        type="button"
        onClick={scrollToTop}
        aria-label={t("滚动到页面顶部", "Scroll to top")}
        title={t("回到顶部", "Back to top")}
        tabIndex={showTop ? 0 : -1}
        aria-hidden={!showTop}
        className={cn(
          "matu-glass-strong inline-flex h-11 w-11 items-center justify-center rounded-full border border-line/90 text-ink-muted shadow-elevated transition-[opacity,transform,border-color,color,background-color] duration-300 hover:border-brand hover:bg-brand-soft hover:text-brand-ink md:h-9 md:w-9",
          showTop
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none translate-y-2 opacity-0"
        )}
      >
        <ArrowUp aria-hidden="true" className="size-4" />
      </button>

      <button
        ref={bottomBtnRef}
        type="button"
        onClick={scrollToBottom}
        aria-label={t("滚动到页面底部", "Scroll to bottom")}
        title={t("滚动到底部", "Go to bottom")}
        tabIndex={showBottom ? 0 : -1}
        aria-hidden={!showBottom}
        className={cn(
          "matu-glass-strong hidden h-9 w-9 items-center justify-center rounded-full border border-line/90 text-ink-muted shadow-elevated transition-[opacity,transform,border-color,color,background-color] duration-300 hover:border-brand hover:bg-brand-soft hover:text-brand-ink md:inline-flex",
          showBottom
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-2 opacity-0"
        )}
      >
        <ArrowDown aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}
