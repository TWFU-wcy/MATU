"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useLearnState } from "@/lib/state/hooks";

type IconKind =
  | "terminal"
  | "database"
  | "tree"
  | "chip"
  | "brackets"
  | "git"
  | "braces"
  | "arrow"
  | "sql"
  | "neq"
  | "binary"
  | "lambda";

type Zone = "left" | "right" | "center";

interface FloatingIcon {
  kind: IconKind;
  zone: Zone;
  /** 归一化基础位置（0~1） */
  anchorX: number;
  anchorY: number;
  /** 像素基础坐标 */
  baseX: number;
  baseY: number;
  /** 缓慢漂浮轨道参数 */
  driftAmpX: number;
  driftAmpY: number;
  driftSpeedX: number;
  driftSpeedY: number;
  phaseX: number;
  phaseY: number;
  /** 鼠标柔和推开产生的平滑偏移（无回弹过阻尼插值） */
  ox: number;
  oy: number;
  /** 旋转与尺寸 */
  baseAngle: number;
  rotOffset: number;
  size: number;
  alpha: number;
  colorIndex: number;
  glow: number;
}

const ICON_KINDS: readonly IconKind[] = [
  "terminal",
  "database",
  "tree",
  "chip",
  "brackets",
  "git",
  "braces",
  "arrow",
  "sql",
  "neq",
  "binary",
  "lambda",
];

interface ThemePalette {
  colors: readonly string[];
  badgeFill: string;
  badgeStroke: string;
  glowStroke: string;
}

const LIGHT_PALETTE: ThemePalette = {
  colors: [
    "30, 75, 224",   // 品牌墨蓝
    "11, 114, 133",  // 翡翠青
    "109, 63, 214",  // 靛紫
    "45, 72, 118",   // 钢墨蓝
    "13, 111, 80",   // 深翠绿
  ],
  badgeFill: "rgba(255, 255, 255, 0.74)",
  badgeStroke: "rgba(30, 75, 224, 0.24)",
  glowStroke: "rgba(30, 75, 224, 0.58)",
};

const DARK_PALETTE: ThemePalette = {
  colors: [
    "124, 156, 255", // 亮墨蓝
    "87, 199, 216",  // 亮青蓝
    "182, 152, 255", // 柔紫
    "95, 199, 156",  // 柔翠绿
    "143, 180, 240", // 冰蓝
  ],
  badgeFill: "rgba(20, 27, 42, 0.55)",
  badgeStroke: "rgba(124, 156, 255, 0.2)",
  glowStroke: "rgba(124, 156, 255, 0.55)",
};

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawComputerIcon(
  ctx: CanvasRenderingContext2D,
  item: FloatingIcon,
  palette: ThemePalette,
  isDark: boolean
) {
  const rgb = palette.colors[item.colorIndex % palette.colors.length];
  const s = item.size;
  const half = s / 2;
  // 侧边漂浮元素适度提升明晰度，同时保留中心阅读区留白不抢焦点
  const effectiveAlpha = isDark
    ? Math.min(0.68, item.alpha * 1.08 + item.glow * 0.16)
    : Math.min(0.46, Math.max(0.24, item.alpha * 0.85 + item.glow * 0.14));

  ctx.save();
  ctx.globalAlpha = effectiveAlpha;

  // 外层微芯片胶囊框（提升与卡片毛玻璃重叠时的清晰层次）
  const boxSize = s * 1.48;
  const boxHalf = boxSize / 2;
  drawRoundedRect(ctx, -boxHalf, -boxHalf, boxSize, boxSize, boxSize * 0.26);
  ctx.fillStyle = palette.badgeFill;
  ctx.fill();
  ctx.lineWidth = 1.15 + item.glow * 0.4;
  ctx.strokeStyle = item.glow > 0.12 ? palette.glowStroke : `rgba(${rgb}, 0.34)`;
  ctx.stroke();

  ctx.strokeStyle = `rgb(${rgb})`;
  ctx.fillStyle = `rgb(${rgb})`;
  ctx.lineWidth = Math.max(1.4, s * 0.062);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  switch (item.kind) {
    case "terminal": {
      drawRoundedRect(ctx, -half * 0.9, -half * 0.72, s * 0.9, s * 0.72, s * 0.14);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-half * 0.52, -half * 0.22);
      ctx.lineTo(-half * 0.16, 0);
      ctx.lineTo(-half * 0.52, half * 0.22);
      ctx.moveTo(half * 0.04, half * 0.22);
      ctx.lineTo(half * 0.48, half * 0.22);
      ctx.stroke();
      break;
    }
    case "database": {
      const rx = half * 0.72;
      const ry = half * 0.24;
      ctx.beginPath();
      ctx.ellipse(0, -half * 0.44, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-rx, -half * 0.44);
      ctx.lineTo(-rx, half * 0.44);
      ctx.ellipse(0, half * 0.44, rx, ry, 0, Math.PI, 0, true);
      ctx.lineTo(rx, -half * 0.44);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI);
      ctx.stroke();
      break;
    }
    case "tree": {
      // 前置知识树 / DAG 节点连线
      const r = s * 0.12;
      const nodes = [
        [0, -half * 0.56],
        [-half * 0.52, half * 0.36],
        [half * 0.52, half * 0.36],
      ] as const;
      ctx.beginPath();
      ctx.moveTo(nodes[0][0], nodes[0][1] + r);
      ctx.lineTo(nodes[1][0], nodes[1][1] - r);
      ctx.moveTo(nodes[0][0], nodes[0][1] + r);
      ctx.lineTo(nodes[2][0], nodes[2][1] - r);
      ctx.moveTo(nodes[1][0] + r, nodes[1][1]);
      ctx.lineTo(nodes[2][0] - r, nodes[2][1]);
      ctx.stroke();
      for (const [nx, ny] of nodes) {
        ctx.beginPath();
        ctx.arc(nx, ny, r, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "chip": {
      const core = s * 0.52;
      const cHalf = core / 2;
      drawRoundedRect(ctx, -cHalf, -cHalf, core, core, s * 0.1);
      ctx.stroke();
      const pinOffsets = [-cHalf * 0.45, cHalf * 0.45];
      const pinLen = s * 0.18;
      ctx.beginPath();
      for (const offset of pinOffsets) {
        ctx.moveTo(offset, -cHalf);
        ctx.lineTo(offset, -cHalf - pinLen);
        ctx.moveTo(offset, cHalf);
        ctx.lineTo(offset, cHalf + pinLen);
        ctx.moveTo(-cHalf, offset);
        ctx.lineTo(-cHalf - pinLen, offset);
        ctx.moveTo(cHalf, offset);
        ctx.lineTo(cHalf + pinLen, offset);
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.08, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "brackets": {
      ctx.beginPath();
      ctx.moveTo(-half * 0.36, -half * 0.44);
      ctx.lineTo(-half * 0.78, 0);
      ctx.lineTo(-half * 0.36, half * 0.44);
      ctx.moveTo(half * 0.36, -half * 0.44);
      ctx.lineTo(half * 0.78, 0);
      ctx.lineTo(half * 0.36, half * 0.44);
      ctx.moveTo(half * 0.14, -half * 0.54);
      ctx.lineTo(-half * 0.14, half * 0.54);
      ctx.stroke();
      break;
    }
    case "git": {
      const r = s * 0.11;
      ctx.beginPath();
      ctx.moveTo(-half * 0.36, -half * 0.52);
      ctx.lineTo(-half * 0.36, half * 0.52);
      ctx.moveTo(-half * 0.36, 0);
      ctx.quadraticCurveTo(half * 0.36, 0, half * 0.36, -half * 0.44);
      ctx.stroke();
      for (const [nx, ny] of [
        [-half * 0.36, -half * 0.52],
        [-half * 0.36, half * 0.52],
        [half * 0.36, -half * 0.44],
      ]) {
        ctx.beginPath();
        ctx.arc(nx, ny, r, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    default: {
      const textMap: Record<
        Extract<IconKind, "braces" | "arrow" | "sql" | "neq" | "binary" | "lambda">,
        string
      > = {
        braces: "{ }",
        arrow: "=>",
        sql: "SQL",
        neq: "!=",
        binary: "01",
        lambda: "λ",
      };
      const label = textMap[item.kind];
      const fontSize = Math.round(s * (label.length >= 3 ? 0.42 : 0.54));
      ctx.font = `700 ${fontSize}px "JetBrains Mono", "Cascadia Code", ui-monospace, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, 0, 1);
      break;
    }
  }

  ctx.restore();
}

function createIcons(width: number, height: number): FloatingIcon[] {
  const rand = seededRandom(20261127);
  const items: FloatingIcon[] = [];

  // 根据视口宽度动态计算数量：仅分布于左右留白边距，彻底清空中心阅读区
  const isWide = width >= 1280;
  const isMedium = width >= 768;
  const sideCountEach = isWide ? 14 : isMedium ? 8 : 2;
  const centerCount = 0;

  // 计算左右边距区域比例（1536px 主内容区外侧及微重叠边缘）
  const contentWidth = Math.min(width * 0.84, 1520);
  const sidePx = Math.max(width * 0.14, (width - contentWidth) / 2 + 120);
  const sideRatio = Math.min(0.28, sidePx / Math.max(width, 1));

  const pushIcon = (zone: Zone, index: number, totalInZone: number) => {
    const isSide = zone !== "center";
    const size = !isMedium
      ? 18 + rand() * 6
      : isSide
        ? 24 + rand() * 14
        : 20 + rand() * 10;
    const driftAmpX = !isMedium
      ? 4 + rand() * 5
      : isSide
        ? 10 + rand() * 16
        : 6 + rand() * 10;
    const driftAmpY = !isMedium
      ? 6 + rand() * 6
      : isSide
        ? 12 + rand() * 18
        : 8 + rand() * 12;

    // 保证图标在任意漂移位置均不会越出左右视口边缘被裁切一半
    const safeEdgeRatio = Math.min(
      0.24,
      (size * 0.72 + driftAmpX + 14) / Math.max(width, 1)
    );

    let anchorX: number;
    if (zone === "left") {
      const span = Math.max(0.08, sideRatio - safeEdgeRatio);
      anchorX = safeEdgeRatio + rand() * span;
    } else if (zone === "right") {
      const span = Math.max(0.08, sideRatio - safeEdgeRatio);
      anchorX = 1 - (safeEdgeRatio + rand() * span);
    } else {
      const minCenter = Math.max(sideRatio + 0.04, safeEdgeRatio + 0.06);
      const centerSpan = Math.max(0.16, 1 - minCenter * 2);
      anchorX = minCenter + rand() * centerSpan;
    }

    // 纵向分层抖动，避免图标堆叠扎堆
    const band = (index + 0.15 + rand() * 0.7) / Math.max(totalInZone, 1);
    const anchorY = 0.08 + band * 0.84;

    items.push({
      kind: ICON_KINDS[Math.floor(rand() * ICON_KINDS.length)],
      zone,
      anchorX,
      anchorY,
      baseX: anchorX * width,
      baseY: anchorY * height,
      driftAmpX,
      driftAmpY,
      driftSpeedX: 0.00025 + rand() * 0.00035,
      driftSpeedY: 0.00022 + rand() * 0.00032,
      phaseX: rand() * Math.PI * 2,
      phaseY: rand() * Math.PI * 2,
      ox: 0,
      oy: 0,
      baseAngle: (rand() - 0.5) * 0.42,
      rotOffset: 0,
      size,
      alpha: !isMedium
        ? 0.09 + rand() * 0.05
        : isSide
          ? 0.32 + rand() * 0.2
          : 0.13 + rand() * 0.09,
      colorIndex: Math.floor(rand() * 5),
      glow: 0,
    });
  };

  for (let i = 0; i < sideCountEach; i += 1) {
    pushIcon("left", i, sideCountEach);
    pushIcon("right", i, sideCountEach);
  }
  for (let i = 0; i < centerCount; i += 1) {
    pushIcon("center", i, centerCount);
  }

  return items;
}

export function AmbientTechBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rawPathname = usePathname() ?? "/";
  const pathname = rawPathname.replace(/\.html$/i, "") || "/";
  const { hasCompletedOnboarding } = useLearnState();
  const isWorkbenchActive = pathname === "/learn" && hasCompletedOnboarding;

  useEffect(() => {
    if (isWorkbenchActive) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduceMotion = reduceMotionQuery.matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let icons = createIcons(width, height);
    let isDark = document.documentElement.getAttribute("data-theme") === "dark";

    const pointer = {
      x: -9999,
      y: -9999,
      active: false,
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      icons = createIcons(width, height);
    };

    resize();

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    const handleThemeMutation = () => {
      isDark = document.documentElement.getAttribute("data-theme") === "dark";
      if (reduceMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const handleMotionChange = (event: MediaQueryListEvent) => {
      reduceMotion = event.matches;
    };

    const themeObserver = new MutationObserver(handleThemeMutation);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    let resizeTimer = 0;
    const handleResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 120);
    };

    window.addEventListener("resize", handleResize, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    window.addEventListener("blur", handlePointerLeave, { passive: true });
    reduceMotionQuery.addEventListener("change", handleMotionChange);

    let rafId = 0;

    const renderFrame = (now: number) => {
      const palette = isDark ? DARK_PALETTE : LIGHT_PALETTE;
      ctx.clearRect(0, 0, width, height);

      // 计算屏幕左右边距交互区：越靠近左右空白边距，鼠标推开效果越强；中心区大幅衰减
      const contentWidth = Math.min(width * 0.78, 1460);
      const leftMarginEdge = Math.max(width * 0.16, (width - contentWidth) / 2 + 80);
      const rightMarginEdge = width - leftMarginEdge;

      let pointerZoneFactor = 0;
      if (pointer.active) {
        if (pointer.x <= leftMarginEdge) {
          pointerZoneFactor = 1;
        } else if (pointer.x >= rightMarginEdge) {
          pointerZoneFactor = 1;
        } else {
          // 中心过渡带：紧靠内容边缘缓慢衰减到极低 0.14，避免中心阅读干扰
          const distToNearestEdge = Math.min(
            pointer.x - leftMarginEdge,
            rightMarginEdge - pointer.x
          );
          const fadeSpan = Math.max(120, (rightMarginEdge - leftMarginEdge) * 0.25);
          const ratio = Math.max(0, 1 - distToNearestEdge / fadeSpan);
          pointerZoneFactor = 0.14 + ratio * 0.86;
        }
      }

      for (const item of icons) {
        const driftX = reduceMotion
          ? 0
          : Math.sin(now * item.driftSpeedX + item.phaseX) * item.driftAmpX;
        const driftY = reduceMotion
          ? 0
          : Math.cos(now * item.driftSpeedY + item.phaseY) * item.driftAmpY;

        const anchorCurX = item.baseX + driftX;
        const anchorCurY = item.baseY + driftY;

        let targetOx = 0;
        let targetOy = 0;
        let targetRot = 0;
        let targetGlow = 0;
        let isPushing = false;

        if (!reduceMotion && pointer.active) {
          const itemZoneWeight = item.zone === "center" ? 0.18 : 1;
          const interactionStrength = pointerZoneFactor * itemZoneWeight;
          const radius = item.zone === "center" ? 95 : 170;
          const dx = anchorCurX - pointer.x;
          const dy = anchorCurY - pointer.y;
          const distSq = dx * dx + dy * dy;

          if (distSq < radius * radius && distSq > 0.01) {
            const dist = Math.sqrt(distSq);
            // Smoothstep 柔和衰减：边界过渡极度平顺，无突兀起步
            const normalized = 1 - dist / radius;
            const smoothFalloff = normalized * normalized * (3 - 2 * normalized);
            const maxPush = item.zone === "center" ? 12 : 34;
            const pushDist = smoothFalloff * maxPush * interactionStrength;
            const nx = dx / dist;
            const ny = dy / dist;

            targetOx = nx * pushDist;
            targetOy = ny * pushDist;
            targetRot = (nx * 0.12 - ny * 0.05) * smoothFalloff * interactionStrength;
            targetGlow = smoothFalloff * interactionStrength;
            isPushing = true;
          }
        }

        if (!reduceMotion) {
          // 过阻尼单调平滑插值：轻轻让路、缓缓飘回，0 回弹不 Q 弹
          const posEase = isPushing ? 0.075 : 0.032;
          const rotEase = isPushing ? 0.065 : 0.03;
          item.ox += (targetOx - item.ox) * posEase;
          item.oy += (targetOy - item.oy) * posEase;
          item.rotOffset += (targetRot - item.rotOffset) * rotEase;
          item.glow += (targetGlow - item.glow) * 0.08;
        }

        const drawX = anchorCurX + item.ox;
        const drawY = anchorCurY + item.oy;

        ctx.save();
        ctx.translate(drawX, drawY);
        ctx.rotate(item.baseAngle + item.rotOffset);
        drawComputerIcon(ctx, item, palette, isDark);
        ctx.restore();
      }

      if (!reduceMotion && document.visibilityState === "visible") {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const startLoop = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(renderFrame);
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible" && !reduceMotion) {
        startLoop();
      } else {
        window.cancelAnimationFrame(rafId);
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    startLoop();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(resizeTimer);
      themeObserver.disconnect();
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("blur", handlePointerLeave);
      reduceMotionQuery.removeEventListener("change", handleMotionChange);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [isWorkbenchActive]);

  return (
    <div
      aria-hidden="true"
      className="matu-ambient-backdrop pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {!isWorkbenchActive && <canvas ref={canvasRef} className="block h-full w-full" />}
    </div>
  );
}
