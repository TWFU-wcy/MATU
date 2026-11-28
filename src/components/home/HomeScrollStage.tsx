"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface HomeStageMeta {
  id: string;
  code: string;
  label: string;
}

const DESKTOP_NAV_HEIGHT_PX = 69;
const WHEEL_STEP_COOLDOWN_MS = 640;
const TRACKPAD_ACCUM_THRESHOLD = 24;
const GLIDE_DURATION_MS = 580;

const easeOutQuart = (t: number): number => 1 - Math.pow(1 - t, 4);

/**
 * 首页 `/` 苹果风整屏叙事控制器：
 * - 仅在首页挂载时于 <html> 打标 data-home-snap="true"，隔离全局不影响其他路由
 * - 桌面端（>=1024px 且视口高度 >=640px）支持「单次滚轮 / 方向键直接切一整屏」，内置触控板惯性防连跳与矮屏/展开卡溢出保护
 * - 单一 rAF 循环计算各屏相对视口进度 (--stage-p / --stage-dist)，驱动 60fps GPU 景深视差
 * - 右侧 xl+ 提供磨砂四屏节拍导航点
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
      const nextY = startY + distance * easeOutQuart(progress);
      window.scrollTo({ top: Math.round(nextY), behavior: "instant" as ScrollBehavior });
      if (progress < 1) {
        glideRafRef.current = window.requestAnimationFrame(step);
      } else {
        glideRafRef.current = 0;
      }
    };

    glideRafRef.current = window.requestAnimationFrame(step);
  };

  const getStageTargetY = (idx: number): number | null => {
    const docEl = document.documentElement;
    const maxScroll = Math.max(0, docEl.scrollHeight - window.innerHeight);
    if (idx <= 0) return 0;
    if (idx >= stages.length - 1) return maxScroll;

    const stage = stages[idx];
    const target = stage ? document.getElementById(stage.id) : null;
    if (!target) return null;

    const rectTop = target.getBoundingClientRect().top + (window.scrollY || docEl.scrollTop || 0);
    return Math.max(0, Math.min(maxScroll, rectTop - DESKTOP_NAV_HEIGHT_PX));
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
    docEl.dataset.homeSnap = "true";

    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const tallEnoughQuery = window.matchMedia("(min-height: 640px)");
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let rafId = 0;

    const resetStageVars = (stageEls: NodeListOf<HTMLElement>) => {
      stageEls.forEach((el) => {
        el.style.setProperty("--stage-p", "0");
        el.style.setProperty("--stage-dist", "0");
      });
    };

    const updateStages = () => {
      rafId = 0;
      const root = rootRef.current;
      if (!root) return;

      const stageEls = root.querySelectorAll<HTMLElement>("[data-home-stage]");
      if (stageEls.length === 0) return;

      const enableMotion = desktopQuery.matches && !reduceQuery.matches;
      const viewTop = desktopQuery.matches ? DESKTOP_NAV_HEIGHT_PX : 0;
      const viewH = Math.max(1, window.innerHeight - viewTop);
      const viewCenter = viewTop + viewH / 2;

      if (!enableMotion) {
        resetStageVars(stageEls);
      }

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

        if (enableMotion) {
          const rawP = Math.max(-1, Math.min(1, centerDiff / viewH));
          // 屏幕主体覆盖阅读区时保持完全清晰（dead-zone），避免矮屏或交互卡展开后字迹变淡
          const coversReadingZone =
            rect.top <= viewTop + viewH * 0.24 && rect.bottom >= viewTop + viewH * 0.76;
          const dist = coversReadingZone
            ? 0
            : Math.min(1, Math.max(0, (Math.abs(rawP) - 0.14) / 0.86));

          el.style.setProperty("--stage-p", rawP.toFixed(3));
          el.style.setProperty("--stage-dist", dist.toFixed(3));
        }
      });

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
      const stage = stages[idx];
      const el = stage ? document.getElementById(stage.id) : null;
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      // 若当前屏因矮屏或交互展开超出视口高度，先放行内部滚到头/尾再切下一屏
      if (dir > 0 && rect.bottom > window.innerHeight + 36) return true;
      if (dir < 0 && rect.top < DESKTOP_NAV_HEIGHT_PX - 36) return true;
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
        }, 140);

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
      if (
        targetEl?.closest("input, textarea, select, [contenteditable='true'], dialog[open]")
      ) {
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

    const onPointerInterrupt = () => {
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
      delete docEl.dataset.homeSnap;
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
    <div ref={rootRef} data-home-snap="true">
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
