"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { T } from "@/components/ui/T";
import { useT } from "@/lib/i18n/locale";
import { cn } from "@/lib/utils";

export interface HomeStageMeta {
  id: string;
  code: string;
  label: string;
  labelEn: string;
}

const DESKTOP_NAV_HEIGHT_PX = 69;
const GLIDE_FROM_REST_MS = 840;
const GLIDE_RETARGET_MS = 700;
const CONTINUOUS_RETRIGGER_MS = 230;
const DISCRETE_WHEEL_GAP_MS = 65;
const TRACKPAD_ACCUM_THRESHOLD = 22;

const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const easeInOutCubicDerivative = (t: number): number =>
  t < 0.5 ? 12 * t * t : 12 * (1 - t) * (1 - t);

/**
 * 首页 `/` 整屏平滑叙事控制器：
 * - 支持「单次轻滚切一整屏」，也支持「连续滚动时不锁死、直接顺滑接力跨越多屏」
 * - 使用位置+速度连续的三次 Hermite 样条插值，在滑移途中重新设定下一屏目标时零顿挫、零抖动
 * - 桌面端（>=1024px 且视口高度 >=640px）接管滚轮避免浏览器原生平滑与 JS 抢帧产生抖动
 */
export function HomeScrollOrchestrator({
  stages,
  children,
}: {
  stages: readonly HomeStageMeta[];
  children: ReactNode;
}) {
  const t = useT();
  const rootRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);
  const targetIndexRef = useRef(0);
  const glideRafRef = useRef(0);
  const currentVelRef = useRef(0); // px/ms

  const lastTriggerTimeRef = useRef(0);
  const lastDirRef = useRef<1 | -1>(1);
  const lastWheelTimeRef = useRef(0);
  const lastAbsDeltaRef = useRef(0);
  const wheelAccumRef = useRef(0);
  const wheelResetTimerRef = useRef<number | null>(null);

  const cancelGlide = () => {
    if (glideRafRef.current) {
      window.cancelAnimationFrame(glideRafRef.current);
      glideRafRef.current = 0;
    }
    currentVelRef.current = 0;
  };

  const glideToY = (targetY: number, instant = false) => {
    const startY = window.scrollY || document.documentElement.scrollTop || 0;
    const startVel = glideRafRef.current ? currentVelRef.current : 0;

    if (glideRafRef.current) {
      window.cancelAnimationFrame(glideRafRef.current);
      glideRafRef.current = 0;
    }

    if (instant) {
      currentVelRef.current = 0;
      window.scrollTo({ top: targetY, behavior: "instant" as ScrollBehavior });
      return;
    }

    const distance = targetY - startY;
    if (Math.abs(distance) < 2 && Math.abs(startVel) < 0.02) {
      currentVelRef.current = 0;
      return;
    }

    const fromRest = Math.abs(startVel) < 0.02;
    const duration = fromRest ? GLIDE_FROM_REST_MS : GLIDE_RETARGET_MS;
    const maxSlope = Math.abs(distance) * 2.2;
    const m0 = Math.max(-maxSlope, Math.min(maxSlope, startVel * duration));
    let startTime: number | null = null;

    const step = (now: number) => {
      if (startTime === null) startTime = now;
      const elapsed = Math.max(0, now - startTime);
      const u = Math.min(1, elapsed / duration);

      let nextY: number;
      let nextVel: number;

      if (fromRest) {
        nextY = startY + distance * easeInOutCubic(u);
        nextVel = (distance * easeInOutCubicDerivative(u)) / duration;
      } else {
        // 三次 Hermite 样条：严格保持起始位置与起始速度连续，收尾自然归零
        const u2 = u * u;
        const u3 = u2 * u;
        const h00 = 2 * u3 - 3 * u2 + 1;
        const h10 = u3 - 2 * u2 + u;
        const h01 = -2 * u3 + 3 * u2;
        nextY = h00 * startY + h10 * m0 + h01 * targetY;

        const dh10 = 3 * u2 - 4 * u + 1;
        nextVel = (6 * u * (1 - u) * distance + dh10 * m0) / duration;
      }

      currentVelRef.current = nextVel;
      window.scrollTo({ top: Math.round(nextY), behavior: "instant" as ScrollBehavior });

      if (u < 1) {
        glideRafRef.current = window.requestAnimationFrame(step);
      } else {
        glideRafRef.current = 0;
        currentVelRef.current = 0;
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

  const getVisibleNavOffset = (goingUp: boolean): number => {
    const header = document.querySelector("header");
    if (!header) return DESKTOP_NAV_HEIGHT_PX;
    if (window.innerWidth < 768) {
      // 移动端向下滚时双行顶栏自动收起，仅留 16px；向上滚（如底部「再试 10 秒追问」）顶栏会展开，预留完整双行顶栏高度
      return goingUp ? Math.round(header.getBoundingClientRect().height) + 12 : 16;
    }
    return Math.round(header.getBoundingClientRect().height);
  };

  const getStageTargetY = (idx: number): number | null => {
    const docEl = document.documentElement;
    const maxScroll = Math.max(0, docEl.scrollHeight - window.innerHeight);
    if (idx <= 0) return 0;
    if (idx >= stages.length - 1) return maxScroll;

    const target = getStageElement(idx);
    if (!target) return null;

    const scrollY = window.scrollY || docEl.scrollTop || 0;
    const navH = getVisibleNavOffset(false);
    const rectTop = target.getBoundingClientRect().top + scrollY;
    let targetY = Math.max(0, Math.min(maxScroll, Math.round(rectTop - navH)));

    // 第 2 屏在较矮的 16:9 笔记本分辨率（如 1280×720）下若略高于可视高度，向下微调确保底部选项完整露在视口内
    if (idx === 1) {
      const trialEl = document.getElementById("try-socratic");
      if (trialEl) {
        const trialRect = trialEl.getBoundingClientRect();
        const trialBottomAbs = trialRect.bottom + scrollY;
        const neededY = Math.round(trialBottomAbs - window.innerHeight + 16);
        const stageMaxTop = Math.round(target.getBoundingClientRect().bottom + scrollY - window.innerHeight);
        if (neededY > targetY && neededY <= stageMaxTop) {
          targetY = Math.max(0, Math.min(maxScroll, neededY));
        }
      }
    }

    return targetY;
  };

  const jumpToStage = (idx: number) => {
    const clampedIdx = Math.max(0, Math.min(stages.length - 1, idx));
    const targetY = getStageTargetY(clampedIdx);
    if (targetY === null) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    targetIndexRef.current = clampedIdx;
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

    // 防止全局 CSS `scroll-behavior: smooth` 在高帧率滚轮事件中介入引发瞬时抖动
    const prevInlineScrollBehavior = docEl.style.scrollBehavior;
    let appliedScrollBehavior: string | null = null;
    const syncScrollBehavior = () => {
      const next =
        desktopQuery.matches && tallEnoughQuery.matches && !reduceQuery.matches
          ? "auto"
          : prevInlineScrollBehavior;
      if (next === appliedScrollBehavior) return;
      appliedScrollBehavior = next;
      docEl.style.scrollBehavior = next;
    };
    syncScrollBehavior();

    const stagePWritten = new WeakMap<HTMLElement, string>();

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
      const pendingPWrites: Array<[HTMLElement, string]> = [];

      // 先读完全部几何再统一写样式，避免读写交替触发强制样式重算；值未变化时跳过写入
      stageEls.forEach((el, idx) => {
        const rect = el.getBoundingClientRect();
        const stageCenter = rect.top + rect.height / 2;
        const centerDiff = stageCenter - viewCenter;

        if (Math.abs(centerDiff) < bestAbs) {
          bestAbs = Math.abs(centerDiff);
          bestIdx = idx;
        }

        const nextP = enableParallax
          ? Math.max(-1, Math.min(1, centerDiff / viewH)).toFixed(3)
          : "0";
        if (stagePWritten.get(el) !== nextP) pendingPWrites.push([el, nextP]);
      });

      for (const [el, value] of pendingPWrites) {
        el.style.setProperty("--stage-p", value);
        stagePWritten.set(el, value);
      }

      if (glideRafRef.current) return;

      if (scrollY <= 16) {
        bestIdx = 0;
      } else if (maxScroll > 0 && scrollY >= maxScroll - 24) {
        bestIdx = stageEls.length - 1;
      }

      targetIndexRef.current = bestIdx;
      activeIndexRef.current = bestIdx;
      setActiveIndex((prev) => (prev === bestIdx ? prev : bestIdx));
    };

    const scheduleUpdate = () => {
      syncScrollBehavior();
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateStages);
    };

    const clearWheelAccumTimer = () => {
      if (wheelResetTimerRef.current !== null) {
        window.clearTimeout(wheelResetTimerRef.current);
        wheelResetTimerRef.current = null;
      }
    };

    // 若某屏在极矮视口或交互卡展开后高于可视高度，使用 JS 限幅局部滚动，杜绝原生平滑滚动与 JS 抢帧抖动
    const tryClampedLocalScroll = (idx: number, deltaY: number): boolean => {
      const el = getStageElement(idx);
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      const availableH = window.innerHeight - DESKTOP_NAV_HEIGHT_PX;
      if (rect.height <= availableH + 56) return false;

      const scrollY = window.scrollY || docEl.scrollTop || 0;
      const stageTop = scrollY + rect.top - DESKTOP_NAV_HEIGHT_PX;
      const stageMaxScroll = scrollY + rect.bottom - window.innerHeight;

      if (deltaY > 0 && scrollY < stageMaxScroll - 8) {
        const nextLocalY = Math.min(stageMaxScroll, scrollY + deltaY);
        window.scrollTo({ top: Math.round(nextLocalY), behavior: "instant" as ScrollBehavior });
        return true;
      }
      if (deltaY < 0 && scrollY > stageTop + 8) {
        const nextLocalY = Math.max(stageTop, scrollY + deltaY);
        window.scrollTo({ top: Math.round(nextLocalY), behavior: "instant" as ScrollBehavior });
        return true;
      }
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
      const currentTarget = targetIndexRef.current;

      // 到顶或到底后放行边缘，不阻断浏览器触底反馈
      if ((currentTarget === 0 && dir < 0) || (currentTarget === stages.length - 1 && dir > 0)) {
        if (!glideRafRef.current) return;
      }

      // 桌面端全程接管滚轮并统一 `preventDefault`，杜绝多行快速滚动时原生层抢跑抖动
      event.preventDefault();

      const normDeltaY =
        event.deltaMode === 1
          ? event.deltaY * 36
          : event.deltaMode === 2
            ? event.deltaY * window.innerHeight * 0.65
            : event.deltaY;
      const absDelta = Math.abs(normDeltaY);
      const now = performance.now();
      const wheelGap = now - lastWheelTimeRef.current;
      const sinceTrigger = now - lastTriggerTimeRef.current;
      const prevAbsDelta = lastAbsDeltaRef.current;
      lastWheelTimeRef.current = now;
      lastAbsDeltaRef.current = absDelta;

      if (!glideRafRef.current && tryClampedLocalScroll(currentTarget, normDeltaY)) {
        return;
      }

      // 触控板微幅起始累加（避免轻触误切）
      if (absDelta < 10 && !glideRafRef.current) {
        wheelAccumRef.current += normDeltaY;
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

      const isGliding = glideRafRef.current !== 0;
      const reversed = dir !== lastDirRef.current && sinceTrigger >= 120;
      const intentionalNewStep =
        !isGliding
          ? sinceTrigger >= 180 || wheelGap >= DISCRETE_WHEEL_GAP_MS
          : sinceTrigger >= CONTINUOUS_RETRIGGER_MS &&
            (wheelGap >= DISCRETE_WHEEL_GAP_MS ||
              absDelta >= 44 ||
              absDelta > prevAbsDelta * 1.45 + 10);

      if (!reversed && !intentionalNewStep) {
        return;
      }

      const nextIdx = Math.max(0, Math.min(stages.length - 1, currentTarget + dir));
      if (nextIdx === currentTarget) return;

      lastTriggerTimeRef.current = now;
      lastDirRef.current = dir;
      jumpToStage(nextIdx);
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

      const currentTarget = targetIndexRef.current;
      const nextIdx = Math.max(0, Math.min(stages.length - 1, currentTarget + dir));
      if (nextIdx === currentTarget) return;

      event.preventDefault();
      const now = performance.now();
      if (now - lastTriggerTimeRef.current < 180) return;

      lastTriggerTimeRef.current = now;
      lastDirRef.current = dir;
      jumpToStage(nextIdx);
    };

    const onPointerInterrupt = (event: PointerEvent) => {
      const targetEl = event.target instanceof Element ? event.target : null;
      if (targetEl?.closest("[data-home-rail], a[href^='#']")) return;
      cancelGlide();
    };

    const onStageAnchorClick = (event: MouseEvent) => {
      const targetEl = event.target instanceof Element ? event.target : null;
      const anchor = targetEl?.closest<HTMLAnchorElement>("a[href^='#']");
      if (!anchor) return;
      const rawHash = anchor.getAttribute("href")?.slice(1) ?? "";
      if (!rawHash) return;

      // `#try-socratic` 等屏内锚点统一对齐到所属整屏起点，让整屏完整入画并触发顺滑切换动画
      const stageIdx =
        rawHash === "try-socratic"
          ? 1
          : stages.findIndex((stage) => stage.id === rawHash);
      if (stageIdx < 0) return;

      event.preventDefault();
      if (desktopQuery.matches && tallEnoughQuery.matches) {
        jumpToStage(stageIdx);
        return;
      }

      // 移动端、平板或超矮视口：体验跳链直接定位到实际的「10 秒现场体验」交互卡，并动态计入移动端双行顶栏显隐偏移
      const focusEl =
        rawHash === "stage-try" || rawHash === "try-socratic"
          ? (document.getElementById("try-socratic") ?? getStageElement(stageIdx))
          : getStageElement(stageIdx);
      if (!focusEl) return;

      const docEl = document.documentElement;
      const scrollY = window.scrollY || docEl.scrollTop || 0;
      const maxScroll = Math.max(0, docEl.scrollHeight - window.innerHeight);
      const rawTop = focusEl.getBoundingClientRect().top + scrollY;
      const goingUp = rawTop < scrollY;
      const navOffset = getVisibleNavOffset(goingUp);
      const exactY = Math.max(0, Math.min(maxScroll, Math.round(rawTop - navOffset)));

      glideToY(exactY, reduceQuery.matches);
    };

    const rootEl = rootRef.current;
    updateStages();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerInterrupt, { passive: true });
    rootEl?.addEventListener("click", onStageAnchorClick);
    desktopQuery.addEventListener("change", scheduleUpdate);
    tallEnoughQuery.addEventListener("change", scheduleUpdate);
    reduceQuery.addEventListener("change", scheduleUpdate);

    return () => {
      cancelGlide();
      clearWheelAccumTimer();
      docEl.style.scrollBehavior = prevInlineScrollBehavior;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerInterrupt);
      rootEl?.removeEventListener("click", onStageAnchorClick);
      desktopQuery.removeEventListener("change", scheduleUpdate);
      tallEnoughQuery.removeEventListener("change", scheduleUpdate);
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
        aria-label={t("首页分屏导航", "Home section navigation")}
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
                aria-label={t(
                  `跳至第 ${idx + 1} 屏：${stage.label}`,
                  `Go to stage ${idx + 1}: ${stage.labelEn}`
                )}
                aria-current={isActive ? "step" : undefined}
                onClick={() => jumpToStage(idx)}
                className="group relative flex size-5 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <span
                  aria-hidden="true"
                  className="matu-glass-strong pointer-events-none absolute right-7 translate-x-1 rounded-pill border border-line/90 px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap text-ink opacity-0 shadow-card transition-[opacity,transform] duration-150 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
                >
                  <span className="num mr-1 font-mono text-[10px] text-brand-ink">{stage.code}</span>
                  <T zh={stage.label} en={stage.labelEn} />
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
