"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface HomeStageMeta {
  id: string;
  code: string;
  label: string;
}

const DESKTOP_NAV_HEIGHT_PX = 69;

/**
 * 首页 `/` 苹果风整屏叙事控制器：
 * - 仅在首页挂载时于 <html> 打标 data-home-snap="true"，隔离全局不影响其他路由
 * - 通过单一 rAF 滚动回调计算各屏相对视口的归一化进度 (--stage-p / --stage-dist)，零布局重排
 * - 在 xl+ 桌面端提供右侧悬浮四屏节拍导航点，支持平滑定位与键盘无障碍访问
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

  useEffect(() => {
    const docEl = document.documentElement;
    docEl.dataset.homeSnap = "true";

    const desktopQuery = window.matchMedia("(min-width: 1024px)");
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
            : Math.min(1, Math.max(0, (Math.abs(rawP) - 0.16) / 0.84));

          el.style.setProperty("--stage-p", rawP.toFixed(3));
          el.style.setProperty("--stage-dist", dist.toFixed(3));
        }
      });

      if (scrollY <= 16) {
        bestIdx = 0;
      } else if (maxScroll > 0 && scrollY >= maxScroll - 24) {
        bestIdx = stageEls.length - 1;
      }

      setActiveIndex((prev) => (prev === bestIdx ? prev : bestIdx));
    };

    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateStages);
    };

    updateStages();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    desktopQuery.addEventListener("change", scheduleUpdate);
    reduceQuery.addEventListener("change", scheduleUpdate);

    return () => {
      delete docEl.dataset.homeSnap;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      desktopQuery.removeEventListener("change", scheduleUpdate);
      reduceQuery.removeEventListener("change", scheduleUpdate);
    };
  }, []);

  const jumpToStage = (idx: number, id: string) => {
    const behavior: ScrollBehavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth";

    if (idx === 0) {
      window.scrollTo({ top: 0, behavior });
      return;
    }

    const target = document.getElementById(id);
    if (!target) return;
    target.scrollIntoView({ behavior, block: idx === stages.length - 1 ? "end" : "start" });
  };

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
                onClick={() => jumpToStage(idx, stage.id)}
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
