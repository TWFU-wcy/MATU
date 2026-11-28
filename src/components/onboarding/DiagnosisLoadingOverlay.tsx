"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, Clock, Loader2, Sparkles, XCircle } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { T } from "@/components/ui/T";
import { useLocale } from "@/lib/i18n/locale";
import { cn } from "@/lib/utils";

interface OverlayStage {
  labelZh: string;
  labelEn: string;
  detailZh: string;
  detailEn: string;
  startSec: number;
}

const ROADMAP_STAGES: readonly OverlayStage[] = [
  {
    labelZh: "解析 3 道摸底作答与薄弱点",
    labelEn: "Analyzing your 3 answers",
    detailZh: "识别你的概念盲区、边界误判与已掌握基础",
    detailEn: "Detecting concept gaps, boundary mistakes and existing strengths",
    startSec: 0,
  },
  {
    labelZh: "规划前置有序知识树与推荐起点",
    labelEn: "Ordering the prerequisite tree",
    detailZh: "自动跳过已掌握节点，精准锚定最佳切入点",
    detailEn: "Skipping mastered nodes and choosing the best entry point",
    startSec: 2.5,
  },
  {
    labelZh: "生成各节点苏格拉底三维度追问题",
    labelEn: "Writing Socratic questions per node",
    detailZh: "编排概念理解、边界陷阱与实战应用阶梯提问",
    detailEn: "Concept, boundary and hands-on prompts in steps",
    startSec: 6,
  },
  {
    labelZh: "配置初始练习代码并校验路线无环",
    labelEn: "Preparing starter code, checking the graph",
    detailZh: "验证 DAG 前置依赖合法性并准备实时代码沙盒",
    detailEn: "Validating DAG prerequisites and warming up the sandbox",
    startSec: 10.5,
  },
];

const QUIZ_STAGES: readonly OverlayStage[] = [
  {
    labelZh: "解析目标学科核心知识图谱",
    labelEn: "Mapping the core knowledge graph",
    detailZh: "提炼该领域最关键的概念与高频易错边界",
    detailEn: "Extracting the key concepts and common boundary traps",
    startSec: 0,
  },
  {
    labelZh: "定制 3 道阶梯水平摸底题",
    labelEn: "Writing 3 stepped questions",
    detailZh: "覆盖核心概念、边界陷阱与实战应用三个维度",
    detailEn: "Covering concept, boundary and hands-on dimensions",
    startSec: 2.5,
  },
  {
    labelZh: "校验题干格式与评判参考标准",
    labelEn: "Checking prompts and rubrics",
    detailZh: "补全示例作答并匹配最合适的代码沙盒模式",
    detailEn: "Completing sample answers and choosing the right sandbox",
    startSec: 6,
  },
];

const SOCRATIC_TIPS = [
  {
    zh: "小贴士：进入工作台后，AI 导师不会直接剧透标准答案，而是用逐层反问帮你自己推导出核心原理。",
    en: "Tip: in the workbench the AI tutor never spoils the answer; layered questions help you derive the principle yourself.",
  },
  {
    zh: "小贴士：每个知识节点需独立通过概念、边界、实战三维度检验，彻底告别“看懂代码却写不出”。",
    en: "Tip: every node requires concept, boundary and hands-on evidence, so reading code finally turns into writing it.",
  },
  {
    zh: "小贴士：追问中暴露的误区会自动进入 1 → 3 → 7 → 14 天盲区复习队列，集中复查逐个清零。",
    en: "Tip: misconceptions found in dialogue join a 1 → 3 → 7 → 14 day review queue and get cleared one by one.",
  },
] as const;

function DiagnosisLoadingCard({
  mode,
  domainTitle,
  sandboxLabel,
  onCancel,
  cancelAfterSec = 12,
}: {
  mode: "roadmap" | "quiz";
  domainTitle: string;
  sandboxLabel?: string;
  onCancel?: () => void;
  cancelAfterSec?: number;
}) {
  const locale = useLocale();
  const en = locale === "en";
  const tx = (zh: string, enText: string) => (en ? enText : zh);
  const [elapsedMs, setElapsedMs] = useState(0);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousActive = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = "hidden";

    const backgroundNodes: HTMLElement[] = [];
    for (const child of Array.from(document.body.children)) {
      if (child instanceof HTMLElement && !child.hasAttribute("data-diagnosis-portal") && !child.inert) {
        child.inert = true;
        backgroundNodes.push(child);
      }
    }

    cardRef.current?.focus({ preventScroll: true });

    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setElapsedMs(Date.now() - startedAt);
    }, 250);

    return () => {
      window.clearInterval(timer);
      document.body.style.overflow = previousOverflow;
      for (const node of backgroundNodes) {
        node.inert = false;
      }
      previousActive?.focus?.({ preventScroll: true });
    };
  }, []);

  const elapsedSec = elapsedMs / 1000;
  const displaySec = Math.floor(elapsedSec);
  const showCancel = Boolean(onCancel && displaySec >= cancelAfterSec);
  const stages = mode === "roadmap" ? ROADMAP_STAGES : QUIZ_STAGES;

  const activeStageIndex = stages.reduce((acc, stage, index) => {
    return elapsedSec >= stage.startSec ? index : acc;
  }, 0);

  // 平滑推进虚拟进度条：快速启动，随后渐近至 92% 等待真实接口返回，绝不卡在 0% 或谎报 100%
  const expectedDuration = mode === "roadmap" ? 15 : 8;
  const progressPercent = Math.min(
    92,
    Math.max(10, Math.round(92 * (1 - Math.exp(-elapsedSec / (expectedDuration * 0.55)))))
  );

  const tipIndex = Math.floor(elapsedSec / 4.5) % SOCRATIC_TIPS.length;

  const overlay = (
    <div
      data-diagnosis-portal="true"
      role="dialog"
      aria-modal="true"
      aria-live="polite"
      aria-busy="true"
      aria-labelledby="diagnosis-overlay-title"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
    >
      {/* 底层高斯模糊 + 毛玻璃遮罩，铺满当前视口突出居中卡片 */}
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-ink/35 backdrop-blur-md transition-opacity dark:bg-canvas/75"
      />

      {/* 屏幕正中央毛玻璃进度提示卡片 */}
      <div
        ref={cardRef}
        tabIndex={-1}
        className="matu-overlay-card relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-xl overflow-y-auto rounded-2xl border border-line-strong/40 bg-surface/95 shadow-modal backdrop-blur-xl outline-none"
      >
        <div className="space-y-5 p-5 sm:p-6">
          {/* 头部图标 + 标题 + 实时计时 */}
          <div className="flex items-start gap-4">
            <div className="relative flex size-12 shrink-0 items-center justify-center rounded-2xl border border-brand-line bg-brand-soft text-brand-ink shadow-xs">
              <Sparkles aria-hidden="true" className="size-5" />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1 rounded-[18px] border border-brand/35 motion-safe:animate-ping"
                style={{ animationDuration: "2.4s" }}
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-pill border border-brand-line bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand-ink">
                  <Loader2 aria-hidden="true" className="size-3 animate-spin" />
                  {mode === "roadmap"
                    ? tx("AI 实时诊断中", "AI diagnosing live")
                    : tx("AI 现场出题中", "AI writing questions")}
                </span>
                <span className="num inline-flex items-center gap-1 rounded-pill border border-line bg-surface-muted px-2.5 py-0.5 font-mono text-[11px] font-medium text-ink-muted">
                  <Clock aria-hidden="true" className="size-3" />
                  {tx("已用", "Elapsed")} {String(displaySec).padStart(2, "0")}s ·{" "}
                  {mode === "roadmap" ? tx("预计 8–18s", "est. 8–18s") : tx("预计 4–10s", "est. 4–10s")}
                </span>
              </div>

              <h2
                id="diagnosis-overlay-title"
                className="mt-2 font-display text-lg font-bold tracking-tight text-ink sm:text-xl"
              >
                {mode === "roadmap"
                  ? tx("正在诊断水平并生成你的专属路线", "Diagnosing your level and building your path")
                  : tx("正在为你定制 3 道阶梯摸底题", "Writing 3 stepped placement questions")}
              </h2>

              <p className="mt-1 truncate text-xs text-ink-muted sm:text-[13px]">
                {tx("目标领域：", "Domain: ")}
                <strong className="font-semibold text-ink">
                  {domainTitle || tx("自定义领域", "Custom topic")}
                </strong>
                {sandboxLabel ? ` · ${sandboxLabel}` : ""}
              </p>
            </div>
          </div>

          {/* 平滑进度条 */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-ink-muted">
                {en ? stages[activeStageIndex]?.labelEn : stages[activeStageIndex]?.labelZh}
              </span>
              <span className="num font-mono font-semibold text-brand-ink">{progressPercent}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-pill border border-line bg-surface-muted p-0.5">
              <div
                className="matu-progress-sheen h-full rounded-pill bg-gradient-to-r from-brand via-info to-teal transition-[width] duration-300 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* 阶段步骤列表 */}
          <ol className="space-y-2" aria-label={tx("生成进度阶段", "Generation stages")}>
            {stages.map((stage, index) => {
              const isDone = index < activeStageIndex;
              const isCurrent = index === activeStageIndex;
              return (
                <li
                  key={stage.labelZh}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border px-3.5 py-2.5 transition-colors duration-200",
                    isCurrent
                      ? "border-brand-line bg-brand-soft/65 text-ink shadow-xs"
                      : isDone
                        ? "border-success-line/70 bg-success-soft/45 text-ink"
                        : "border-line/70 bg-surface-muted/40 text-ink-subtle"
                  )}
                >
                  <span className="mt-0.5 shrink-0">
                    {isDone ? (
                      <CheckCircle2 aria-hidden="true" className="size-4 text-success" />
                    ) : isCurrent ? (
                      <Loader2 aria-hidden="true" className="size-4 animate-spin text-brand-ink" />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="flex size-4 items-center justify-center rounded-full border border-line-strong text-[10px] font-mono"
                      >
                        {index + 1}
                      </span>
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "text-xs font-semibold sm:text-[13px]",
                          isCurrent
                            ? "text-brand-ink"
                            : isDone
                              ? "text-success"
                              : "text-ink-subtle"
                        )}
                      >
                        {en ? stage.labelEn : stage.labelZh}
                      </span>
                      {isCurrent && (
                        <span className="matu-typing-dots inline-flex items-center gap-0.5" aria-hidden="true">
                          <span className="size-1 rounded-full bg-brand-ink" />
                          <span className="size-1 rounded-full bg-brand-ink" />
                          <span className="size-1 rounded-full bg-brand-ink" />
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink-muted">
                      {en ? stage.detailEn : stage.detailZh}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>

          {/* 底部提示区 + 超时可取消出口 */}
          <div className="space-y-3 rounded-xl border border-line bg-surface-muted/75 px-3.5 py-2.5 text-xs leading-relaxed text-ink-muted">
            {displaySec >= 15 ? (
              <p className="font-medium text-brand-ink">
                {tx(
                  "AI 正在精排各节点苏格拉底引导题与初始代码骨架，马上就绪，请耐心等待片刻；若等待过久可先取消并返回修改。",
                  "AI is refining the Socratic prompts and starter code. Almost there — if it takes too long you can cancel and edit your input."
                )}
              </p>
            ) : (
              <p>{en ? SOCRATIC_TIPS[tipIndex].en : SOCRATIC_TIPS[tipIndex].zh}</p>
            )}
            {showCancel && onCancel && (
              <div className="flex items-center justify-end border-t border-line/70 pt-2">
                <button
                  type="button"
                  onClick={onCancel}
                  className={buttonClass({ variant: "secondary", size: "sm", className: "min-h-10" })}
                >
                  <XCircle aria-hidden="true" className="size-3.5" />
                  <T zh="取消并返回修改" en="Cancel and edit" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(overlay, document.body);
}

export function DiagnosisLoadingOverlay({
  open,
  mode,
  domainTitle,
  sandboxLabel,
  onCancel,
  cancelAfterSec,
}: {
  open: boolean;
  mode: "roadmap" | "quiz";
  domainTitle: string;
  sandboxLabel?: string;
  onCancel?: () => void;
  cancelAfterSec?: number;
}) {
  if (!open) return null;
  return (
    <DiagnosisLoadingCard
      key={`${mode}-${domainTitle}`}
      mode={mode}
      domainTitle={domainTitle}
      sandboxLabel={sandboxLabel}
      onCancel={onCancel}
      cancelAfterSec={cancelAfterSec}
    />
  );
}
