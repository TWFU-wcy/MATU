"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface HomeStageMeta {
  id: string;
  code: string;
  label: string;
}

const DESKTOP_NAV_HEIGHT_PX = 69;
const WHEEL_STEP_COOLDOWN_MS = 920;
const TRACKPAD_ACCUM_THRESHOLD = 28;
const GLIDE_DURATION_MS = 880;

// 温和细腻的三次缓入缓出曲线：起步柔顺、收尾优雅，无弹性回弹感
const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/**
 * 首页 `/` 苹果风整屏叙事控制器：
 * - 桌面端（>=1024px 且视口高度 >=640px）支持「滚轮一次、平滑优雅切一整屏」，彻底去掉 CSS 强制吸附导致的弹性回弹
 * - 切屏滚动结束后，各屏内部的 Reveal 级联动画（0.88s + 错峰）仍可继续从容展开
 * - 内置触控板惯性防连跳与矮屏/展开卡溢出先滚动保护，不阻塞任何小屏阅读
 */
export function HomeScrollOrchestrator({
  stages,
  children,
}: {
  stages: readonly HomeStageMeta[];
  children: ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);
  const glideRafRef = useRef(0);
  const lockUntilRef = useRef(0);
  const wheelAccumRef = useRef(0);
  const wheelResetTimerRef = useRef<number | null>(null);

  const cancelGlide = () => {
    if (glideRafRef.current) {
      window.cancelAnimationFrame(glideRafRef.current);
      glideRafRef.current = 0;
    }
  };

  const glideToY = (targetY: number, instant = false) => {
    cancelGlide();
    if (instant) {
      window.scrollTo({ top: targetY, behavior: "instant" as ScrollBehavior });
      return;
    }

    const startY = window.scrollY || document.documentElement.scrollTop || 0;
    const distance = targetY - startY;
    if (Math.abs(distance) < 2) return;

    const startTime = performance.now();
    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / GLIDE_DURATION_MS);
      const nextY = startY + distance * easeInOutCubic(progress);
      window.scrollTo({ top: Math.round(nextY), behavior: "instant" as ScrollBehavior });
      if (progress < 1) {
        glideRafRef.current = window.requestAnimationFrame(step);
      } else {
        glideRafRef.current = 0;
      }
    };

    glideRafRef.current = window.requestAnimationFrame(step);
  };

  const getStageElement = (idx: number): HTMLElement | null => {
    const stage = stages[idx];
    if (stage) {
      const byId = document.getElementById(stage.id);
      if (byId) return byId;
    }
    return rootRef.current?.querySelector<HTMLElement>(`[data-home-stage="${idx}"]`) ?? null;
  };

  const getStageTargetY = (idx: number): number | null => {
    const docEl = document.documentElement;
    const maxScroll = Math.max(0, docEl.scrollHeight - window.innerHeight);
    if (idx <= 0) return 0;
    if (idx >= stages.length - 1) return maxScroll;

    const target = getStageElement(idx);
    if (!target) return null;

    const rectTop = target.getBoundingClientRect().top + (window.scrollY || docEl.scrollTop || 0);
    return Math.max(0, Math.min(maxScroll, Math.round(rectTop - DESKTOP_NAV_HEIGHT_PX)));
  };

  const jumpToStage = (idx: number) => {
    const clampedIdx = Math.max(0, Math.min(stages.length - 1, idx));
    const targetY = getStageTargetY(clampedIdx);
    if (targetY === null) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    activeIndexRef.current = clampedIdx;
    setActiveIndex(clampedIdx);
    glideToY(targetY, reduced);
  };

  useEffect(() => {
    const docEl = document.documentElement;
    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const tallEnoughQuery = window.matchMedia("(min-height: 640px)");
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let rafId = 0;

    const updateStages = () => {
      rafId = 0;
      const root = rootRef.current;
      if (!root) return;

      const stageEls = root.querySelectorAll<HTMLElement>("[data-home-stage]");
      if (stageEls.length === 0) return;

      const enableParallax = desktopQuery.matches && !reduceQuery.matches;
      const viewTop = desktopQuery.matches ? DESKTOP_NAV_HEIGHT_PX : 0;
      const viewH = Math.max(1, window.innerHeight - viewTop);
      const viewCenter = viewTop + viewH / 2;

      const scrollY = window.scrollY || docEl.scrollTop || 0;
      const maxScroll = Math.max(0, docEl.scrollHeight - window.innerHeight);

      let bestIdx = 0;
      let bestAbs = Number.POSITIVE_INFINITY;

      stageEls.forEach((el, idx) => {
        const rect = el.getBoundingClientRect();
        const stageCenter = rect.top + rect.height / 2;
        const centerDiff = stageCenter - viewCenter;

        if (Math.abs(centerDiff) < bestAbs) {
          bestAbs = Math.abs(centerDiff);
          bestIdx = idx;
        }

        if (enableParallax) {
          const rawP = Math.max(-1, Math.min(1, centerDiff / viewH));
          el.style.setProperty("--stage-p", rawP.toFixed(3));
        } else {
          el.style.setProperty("--stage-p", "0");
        }
      });

      // 正在程控切屏滑移期间保持目标索引，不被中途帧覆写
      if (glideRafRef.current) return;

      if (scrollY <= 16) {
        bestIdx = 0;
      } else if (maxScroll > 0 && scrollY >= maxScroll - 24) {
        bestIdx = stageEls.length - 1;
      }

      activeIndexRef.current = bestIdx;
      setActiveIndex((prev) => (prev === bestIdx ? prev : bestIdx));
    };

    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateStages);
    };

    const clearWheelAccumTimer = () => {
      if (wheelResetTimerRef.current !== null) {
        window.clearTimeout(wheelResetTimerRef.current);
        wheelResetTimerRef.current = null;
      }
    };

    const canStageScrollFurther = (idx: number, dir: 1 | -1): boolean => {
      const el = getStageElement(idx);
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      const stageFitsViewport = rect.height <= window.innerHeight - DESKTOP_NAV_HEIGHT_PX + 48;
      if (stageFitsViewport) return false;
      // 仅当当前屏真正高于视口时，先放行局部滚到头/尾再切下一屏
      if (dir > 0 && rect.bottom > window.innerHeight + 28) return true;
      if (dir < 0 && rect.top < DESKTOP_NAV_HEIGHT_PX - 28) return true;
      return false;
    };

    const onWheel = (event: WheelEvent) => {
      if (
        !desktopQuery.matches ||
        !tallEnoughQuery.matches ||
        reduceQuery.matches ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        Math.abs(event.deltaY) < 1 ||
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
      ) {
        return;
      }

      const targetEl = event.target instanceof Element ? event.target : null;
      if (
        targetEl?.closest(
          "dialog[open], [role='dialog'], textarea, input, select, [contenteditable='true'], .overflow-y-auto"
        )
      ) {
        return;
      }

      const dir: 1 | -1 = event.deltaY > 0 ? 1 : -1;
      const currentIdx = activeIndexRef.current;

      if ((currentIdx === 0 && dir < 0) || (currentIdx === stages.length - 1 && dir > 0)) {
        return;
      }

      if (canStageScrollFurther(currentIdx, dir)) {
        return;
      }

      const now = performance.now();
      if (now < lockUntilRef.current) {
        event.preventDefault();
        return;
      }

      event.preventDefault();

      // 触控板微幅高频惯性事件先累加阈值，鼠标滚轮单格（>=12）直接触发整屏切换
      if (Math.abs(event.deltaY) < 12) {
        wheelAccumRef.current += event.deltaY;
        clearWheelAccumTimer();
        wheelResetTimerRef.current = window.setTimeout(() => {
          wheelAccumRef.current = 0;
          wheelResetTimerRef.current = null;
        }, 160);

        if (Math.abs(wheelAccumRef.current) < TRACKPAD_ACCUM_THRESHOLD) {
          return;
        }
      }

      wheelAccumRef.current = 0;
      clearWheelAccumTimer();
      lockUntilRef.current = now + WHEEL_STEP_COOLDOWN_MS;
      jumpToStage(currentIdx + dir);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (
        !desktopQuery.matches ||
        !tallEnoughQuery.matches ||
        reduceQuery.matches ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      ) {
        return;
      }

      const targetEl = event.target instanceof Element ? event.target : null;
      if (targetEl?.closest("input, textarea, select, [contenteditable='true'], dialog[open]")) {
        return;
      }

      let dir: 1 | -1 | 0 = 0;
      if (event.key === "PageDown" || event.key === "ArrowDown") dir = 1;
      if (event.key === "PageUp" || event.key === "ArrowUp") dir = -1;
      if (dir === 0) return;

      const currentIdx = activeIndexRef.current;
      if ((currentIdx === 0 && dir < 0) || (currentIdx === stages.length - 1 && dir > 0)) {
        return;
      }
      if (canStageScrollFurther(currentIdx, dir)) return;

      event.preventDefault();
      lockUntilRef.current = performance.now() + WHEEL_STEP_COOLDOWN_MS;
      jumpToStage(currentIdx + dir);
    };

    const onPointerInterrupt = (event: PointerEvent) => {
      const targetEl = event.target instanceof Element ? event.target : null;
      if (targetEl?.closest("[data-home-rail]")) return;
      cancelGlide();
    };

    updateStages();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerInterrupt, { passive: true });
    desktopQuery.addEventListener("change", scheduleUpdate);
    reduceQuery.addEventListener("change", scheduleUpdate);

    return () => {
      cancelGlide();
      clearWheelAccumTimer();
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerInterrupt);
      desktopQuery.removeEventListener("change", scheduleUpdate);
      reduceQuery.removeEventListener("change", scheduleUpdate);
    };
    // stages is a static constant passed from HomePage
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={rootRef}>
      {children}

      {/* 右侧极简节拍导航（仅 xl+ 桌面显示，磨砂胶囊底座确保深浅双色首屏与画布均清晰可辨） */}
      <nav
        aria-label="首页分屏导航"
        data-home-rail="true"
        className="fixed top-1/2 right-3 z-30 hidden -translate-y-1/2 flex-col items-end gap-1.5 xl:flex"
      >
        <div className="matu-glass-strong flex flex-col items-end gap-1.5 rounded-full border border-line/85 px-1.5 py-2.5 shadow-card">
          {stages.map((stage, idx) => {
            const isActive = activeIndex === idx;
            return (
              <button
                key={stage.id}
                type="button"
                aria-label={`跳至第 ${idx + 1} 屏：${stage.label}`}
                aria-current={isActive ? "step" : undefined}
                onClick={() => jumpToStage(idx)}
                className="group relative flex size-5 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <span
                  aria-hidden="true"
                  className="matu-glass-strong pointer-events-none absolute right-7 translate-x-1 rounded-pill border border-line/90 px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap text-ink opacity-0 shadow-card transition-[opacity,transform] duration-150 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
                >
                  <span className="num mr-1 font-mono text-[10px] text-brand-ink">{stage.code}</span>
                  {stage.label}
                </span>

                <span
                  aria-hidden="true"
                  className={cn(
                    "block rounded-full transition-[width,height,background-color,box-shadow] duration-200",
                    isActive
                      ? "h-4 w-2 bg-brand shadow-[0_0_8px_color-mix(in_oklab,var(--matu-brand)_55%,transparent)]"
                      : "size-2 bg-line-strong/80 group-hover:scale-125 group-hover:bg-brand/80"
                  )}
                />
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
