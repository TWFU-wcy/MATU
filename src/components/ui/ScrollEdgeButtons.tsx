"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

const SCROLL_THRESHOLD = 220;

/**
 * 长滚动页面「滚动到顶 / 滚动到底」浮动快捷按钮：
 * - 仅在页面可纵向滚动超过阈值时呈现，按当前滚动位置动态显隐
 * - 定位在右下角浮标上方（bottom-16 / sm:bottom-20），避免遮挡平台角标与页脚链接
 * - 遵循无障碍焦点管理：当前获焦按钮隐藏时自动将焦点安全转回主内容区
 */
export function ScrollEdgeButtons() {
  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);
  const topBtnRef = useRef<HTMLButtonElement>(null);
  const bottomBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop || 0;
      const viewportHeight = window.innerHeight;
      const scrollHeight = doc.scrollHeight;
      const maxScroll = scrollHeight - viewportHeight;

      if (maxScroll < SCROLL_THRESHOLD) {
        setCanScrollUp(false);
        setCanScrollDown(false);
        return;
      }

      const nextUp = scrollTop > SCROLL_THRESHOLD;
      const nextDown = scrollTop < maxScroll - SCROLL_THRESHOLD;

      if (!nextUp && document.activeElement === topBtnRef.current) {
        document.getElementById("main")?.focus({ preventScroll: true });
      }
      if (!nextDown && document.activeElement === bottomBtnRef.current) {
        document.getElementById("main")?.focus({ preventScroll: true });
      }

      setCanScrollUp(nextUp);
      setCanScrollDown(nextDown);
    };

    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(scheduleUpdate) : null;
    resizeObserver?.observe(document.body);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      resizeObserver?.disconnect();
    };
  }, []);

  if (!canScrollUp && !canScrollDown) return null;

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
      aria-label="页面快速滚动"
      className="fixed right-3 bottom-20 z-30 flex flex-col gap-1.5 sm:right-5 sm:bottom-20"
    >
      <button
        ref={topBtnRef}
        type="button"
        onClick={scrollToTop}
        aria-label="滚动到页面顶部"
        title="回到顶部"
        tabIndex={canScrollUp ? 0 : -1}
        aria-hidden={!canScrollUp}
        className={cn(
          "matu-glass-strong inline-flex h-9 w-9 items-center justify-center rounded-full border border-line/90 text-ink-muted shadow-elevated transition-[opacity,transform,border-color,color,background-color] duration-200 hover:border-brand hover:bg-brand-soft hover:text-brand-ink sm:h-10 sm:w-10",
          canScrollUp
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
        aria-label="滚动到页面底部"
        title="滚动到底部"
        tabIndex={canScrollDown ? 0 : -1}
        aria-hidden={!canScrollDown}
        className={cn(
          "matu-glass-strong inline-flex h-9 w-9 items-center justify-center rounded-full border border-line/90 text-ink-muted shadow-elevated transition-[opacity,transform,border-color,color,background-color] duration-200 hover:border-brand hover:bg-brand-soft hover:text-brand-ink sm:h-10 sm:w-10",
          canScrollDown
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-2 opacity-0"
        )}
      >
        <ArrowDown aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}
