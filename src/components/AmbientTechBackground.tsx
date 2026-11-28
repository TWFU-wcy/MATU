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
  /** 预渲染贴图（基础态 / 发光态），每帧仅 drawImage，避免软件 raster 下重复路径描边 */
  spriteBase: HTMLCanvasElement | null;
  spriteGlow: HTMLCanvasElement | null;
  spriteCssSize: number;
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

const HERO_PALETTE: ThemePalette = {
  colors: [
    "148, 178, 255", // 清澈星蓝
    "98, 214, 232",  // 冰海青
    "192, 166, 255", // 柔幻紫
    "114, 224, 182", // 薄荷青绿
    "180, 210, 255", // 浅冰蓝
  ],
  badgeFill: "rgba(20, 34, 72, 0.44)",
  badgeStroke: "rgba(148, 178, 255, 0.28)",
  glowStroke: "rgba(148, 224, 255, 0.78)",
};

type BackdropVariant = "ambient" | "hero";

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

function effectiveIconAlpha(alpha: number, glow: number, highContrastSurface: boolean): number {
  // 深色画布与首页深靛 Hero 上略提高可见度与悬停发光，浅色画布维持轻盈通透
  return highContrastSurface
    ? Math.min(0.72, alpha * 1.12 + glow * 0.22)
    : Math.min(0.46, Math.max(0.24, alpha * 0.85 + glow * 0.14));
}

function drawComputerIcon(
  ctx: CanvasRenderingContext2D,
  item: FloatingIcon,
  palette: ThemePalette
) {
  const rgb = palette.colors[item.colorIndex % palette.colors.length];
  const s = item.size;
  const half = s / 2;

  ctx.save();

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

const SPRITE_PAD = 4;

/** 60fps 目标间隔（略减 1.5ms，避免 60Hz 屏幕上因计时抖动被误判成隔帧绘制） */
const MIN_DRAW_INTERVAL_MS = 1000 / 60 - 1.5;

/** 装饰性小描边图标的像素比上限：1.5 下清晰度损失不可感知，填充成本比 2x 降低约 44% */
const MAX_DPR = 1.5;

function buildIconSprites(
  icons: FloatingIcon[],
  palette: ThemePalette,
  dpr: number
) {
  for (const item of icons) {
    const cssSize = item.size * 1.48 + SPRITE_PAD * 2;
    const px = Math.max(2, Math.ceil(cssSize * dpr));
    item.spriteCssSize = cssSize;
    item.spriteBase = null;
    item.spriteGlow = null;
    for (const glowLevel of [0, 1] as const) {
      const sprite = document.createElement("canvas");
      sprite.width = px;
      sprite.height = px;
      const sctx = sprite.getContext("2d");
      if (!sctx) continue;
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sctx.translate(cssSize / 2, cssSize / 2);
      sctx.globalAlpha = 1;
      drawComputerIcon(sctx, { ...item, glow: glowLevel }, palette);
      if (glowLevel === 0) item.spriteBase = sprite;
      else item.spriteGlow = sprite;
    }
  }
}

function createIcons(width: number, height: number, variant: BackdropVariant): FloatingIcon[] {
  const rand = seededRandom(variant === "hero" ? 20261128 : 20261127);
  const items: FloatingIcon[] = [];

  // ambient 模式分布于左右留白边距；hero 模式额外在首屏上下与中缝点缀可互动编程元素
  const isWide = width >= 1280;
  const isMedium = width >= 768;
  const sideCountEach =
    variant === "hero"
      ? isWide
        ? 10
        : isMedium
          ? 7
          : 3
      : isWide
        ? 14
        : isMedium
          ? 8
          : 2;
  const centerCount =
    variant === "hero" ? (isWide ? 8 : isMedium ? 5 : 2) : 0;

  // 计算左右边距区域比例（兼顾宽屏无上限容器的周边呼吸空间）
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
        ? variant === "hero"
          ? 0.2 + rand() * 0.08
          : 0.09 + rand() * 0.05
        : isSide
          ? variant === "hero"
            ? 0.34 + rand() * 0.18
            : 0.32 + rand() * 0.2
          : variant === "hero"
            ? 0.2 + rand() * 0.12
            : 0.13 + rand() * 0.09,
      colorIndex: Math.floor(rand() * 5),
      glow: 0,
      spriteBase: null,
      spriteGlow: null,
      spriteCssSize: 0,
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

function useFloatingTechCanvas(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  { active, variant }: { active: boolean; variant: BackdropVariant }
) {
  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduceMotion = reduceMotionQuery.matches;

    let width = variant === "hero" ? canvas.parentElement?.clientWidth || window.innerWidth : window.innerWidth;
    let height = variant === "hero" ? canvas.parentElement?.clientHeight || window.innerHeight : window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    let icons = createIcons(width, height, variant);
    let isDark = document.documentElement.getAttribute("data-theme") === "dark";
    let disposed = false;

    const currentPalette = () =>
      variant === "hero" ? HERO_PALETTE : isDark ? DARK_PALETTE : LIGHT_PALETTE;
    const rebuildSprites = () => buildIconSprites(icons, currentPalette(), dpr);

    const pointer = {
      clientX: -9999,
      clientY: -9999,
      active: false,
    };

    const resize = () => {
      width = variant === "hero" ? canvas.parentElement?.clientWidth || window.innerWidth : window.innerWidth;
      height = variant === "hero" ? canvas.parentElement?.clientHeight || window.innerHeight : window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      icons = createIcons(width, height, variant);
      rebuildSprites();
      if (reduceMotion) startLoop();
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pointer.clientX = event.clientX;
      pointer.clientY = event.clientY;
      pointer.active = true;
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    const handleThemeMutation = () => {
      isDark = document.documentElement.getAttribute("data-theme") === "dark";
      rebuildSprites();
      if (reduceMotion) startLoop();
    };

    const handleMotionChange = (event: MediaQueryListEvent) => {
      reduceMotion = event.matches;
      startLoop();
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

    let rafId = 0;
    let lastDrawTime = 0;
    let scrollPauseUntil = 0;
    let inView = true;
    let drawIntervalMs = MIN_DRAW_INTERVAL_MS;
    let slowStreak = 0;

    // 滚动进行中暂停漂移重绘：背景静止，页面合成不必每帧追逐变化的 Canvas 纹理
    const handleScroll = () => {
      scrollPauseUntil = performance.now() + 150;
    };

    const renderFrame = (now: number) => {
      rafId = 0;
      if (disposed || !inView || document.visibilityState !== "visible") return;
      if (!reduceMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
        // 装饰动画目标 60fps；滚动期间暂停
        if (now - lastDrawTime < drawIntervalMs) return;
        if (now < scrollPauseUntil) return;
      }
      // 低端设备（软件栅格 / 高分屏）跟不上 60fps 时自动退到 30fps，避免持续掉帧比降帧更卡
      if (lastDrawTime) {
        const gap = now - lastDrawTime;
        if (gap > 26) {
          slowStreak += 1;
          if (slowStreak >= 20 && drawIntervalMs < 32) {
            drawIntervalMs = 32;
            slowStreak = 0;
          }
        } else if (slowStreak > 0) {
          slowStreak -= 1;
        }
      }
      const frameDelta = lastDrawTime ? Math.min(50, now - lastDrawTime) : 16.7;
      lastDrawTime = now;
      const easeScale = Math.min(2.5, frameDelta / 16.667);

      const palette = currentPalette();
      const highContrastSurface = variant === "hero" || isDark;
      ctx.clearRect(0, 0, width, height);

      let localPointerX = pointer.clientX;
      let localPointerY = pointer.clientY;
      let pointerInBounds = pointer.active;

      if (variant === "hero" && pointer.active) {
        const rect = canvas.getBoundingClientRect();
        localPointerX = pointer.clientX - rect.left;
        localPointerY = pointer.clientY - rect.top;
        pointerInBounds =
          localPointerX >= -60 &&
          localPointerX <= rect.width + 60 &&
          localPointerY >= -60 &&
          localPointerY <= rect.height + 60;
      }

      // 计算屏幕左右边距交互区：ambient 模式保护中心阅读区；hero 模式保持全屏轻柔互动感
      const contentWidth = Math.min(width * 0.78, 1460);
      const leftMarginEdge = Math.max(width * 0.16, (width - contentWidth) / 2 + 80);
      const rightMarginEdge = width - leftMarginEdge;

      let pointerZoneFactor = 0;
      if (pointerInBounds) {
        if (localPointerX <= leftMarginEdge || localPointerX >= rightMarginEdge) {
          pointerZoneFactor = 1;
        } else {
          const distToNearestEdge = Math.min(
            localPointerX - leftMarginEdge,
            rightMarginEdge - localPointerX
          );
          const fadeSpan = Math.max(120, (rightMarginEdge - leftMarginEdge) * 0.25);
          const ratio = Math.max(0, 1 - distToNearestEdge / fadeSpan);
          const minCenterFactor = variant === "hero" ? 0.55 : 0.14;
          pointerZoneFactor = minCenterFactor + ratio * (1 - minCenterFactor);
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

        if (!reduceMotion && pointerInBounds) {
          const itemZoneWeight =
            item.zone === "center" ? (variant === "hero" ? 0.65 : 0.18) : 1;
          const interactionStrength = pointerZoneFactor * itemZoneWeight;
          const radius = item.zone === "center" ? (variant === "hero" ? 155 : 95) : 175;
          const dx = anchorCurX - localPointerX;
          const dy = anchorCurY - localPointerY;
          const distSq = dx * dx + dy * dy;

          if (distSq < radius * radius && distSq > 0.01) {
            const dist = Math.sqrt(distSq);
            const normalized = 1 - dist / radius;
            const smoothFalloff = normalized * normalized * (3 - 2 * normalized);
            const maxPush = item.zone === "center" ? (variant === "hero" ? 26 : 12) : 34;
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
          const posEase = Math.min(0.5, (isPushing ? 0.075 : 0.032) * easeScale);
          const rotEase = Math.min(0.5, (isPushing ? 0.065 : 0.03) * easeScale);
          item.ox += (targetOx - item.ox) * posEase;
          item.oy += (targetOy - item.oy) * posEase;
          item.rotOffset += (targetRot - item.rotOffset) * rotEase;
          item.glow += (targetGlow - item.glow) * Math.min(0.5, 0.08 * easeScale);
        }

        const drawX = anchorCurX + item.ox;
        const drawY = anchorCurY + item.oy;

        ctx.save();
        ctx.translate(drawX, drawY);
        ctx.rotate(item.baseAngle + item.rotOffset);
        const iconAlpha = effectiveIconAlpha(item.alpha, item.glow, highContrastSurface);
        if (item.spriteBase) {
          const spriteHalf = item.spriteCssSize / 2;
          ctx.globalAlpha = iconAlpha;
          ctx.drawImage(item.spriteBase, -spriteHalf, -spriteHalf, item.spriteCssSize, item.spriteCssSize);
          if (item.glow > 0.02 && item.spriteGlow) {
            ctx.globalAlpha = iconAlpha * item.glow;
            ctx.drawImage(item.spriteGlow, -spriteHalf, -spriteHalf, item.spriteCssSize, item.spriteCssSize);
          }
        } else {
          ctx.globalAlpha = iconAlpha;
          drawComputerIcon(ctx, item, palette);
        }
        ctx.restore();
      }
    };

    const startLoop = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(renderFrame);
    };

    const stopLoop = () => {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    };

    // 首屏 Canvas 滚出视口即暂停，避免浏览后续屏幕时它仍在后台持续重绘
    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        const nextInView = entries[0]?.isIntersecting ?? true;
        if (nextInView === inView) return;
        inView = nextInView;
        if (inView) startLoop();
        else stopLoop();
      },
      { threshold: 0 }
    );
    visibilityObserver.observe(canvas);

    const handleVisibility = () => {
      if (document.visibilityState === "visible" && inView && !reduceMotion) {
        startLoop();
      } else {
        stopLoop();
      }
    };

    window.addEventListener("resize", handleResize, { passive: true });
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    window.addEventListener("blur", handlePointerLeave, { passive: true });
    reduceMotionQuery.addEventListener("change", handleMotionChange);
    document.addEventListener("visibilitychange", handleVisibility);

    // 等宽字体加载完成后重建贴图，避免 SQL / λ 等文字图标被烘焙成回退字体
    void document.fonts?.ready.then(() => {
      if (disposed) return;
      rebuildSprites();
      if (reduceMotion) startLoop();
    });

    resize();
    startLoop();

    return () => {
      disposed = true;
      stopLoop();
      window.clearTimeout(resizeTimer);
      themeObserver.disconnect();
      visibilityObserver.disconnect();
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("blur", handlePointerLeave);
      reduceMotionQuery.removeEventListener("change", handleMotionChange);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [active, canvasRef, variant]);
}

export function HeroTechBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useFloatingTechCanvas(canvasRef, { active: true, variant: "hero" });

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}

export function AmbientTechBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rawPathname = usePathname() ?? "/";
  const pathname = rawPathname.replace(/\.html$/i, "") || "/";
  const { hasCompletedOnboarding } = useLearnState();
  const isWorkbenchActive = pathname === "/learn" && hasCompletedOnboarding;

  useFloatingTechCanvas(canvasRef, { active: !isWorkbenchActive, variant: "ambient" });

  return (
    <div
      aria-hidden="true"
      className="matu-ambient-backdrop pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {!isWorkbenchActive && <canvas ref={canvasRef} className="block h-full w-full" />}
    </div>
  );
}
