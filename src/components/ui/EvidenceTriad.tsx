import { Check, Minus } from "lucide-react";
import { T } from "@/components/ui/T";
import { cn } from "@/lib/utils";

export interface EvidenceValues {
  concept: boolean;
  boundary: boolean;
  application: boolean;
}

const SEGMENTS = [
  { key: "concept", labelZh: "概念", labelEn: "Concept", points: 30 },
  { key: "boundary", labelZh: "边界", labelEn: "Boundary", points: 30 },
  { key: "application", labelZh: "应用", labelEn: "Apply", points: 40 },
] as const;

export const SEGMENT_TONE_CLASS = {
  concept: "bg-brand",
  boundary: "bg-teal",
  application: "bg-violet",
} as const;

export const SEGMENT_TEXT_CLASS = {
  concept: "text-brand-ink",
  boundary: "text-teal",
  application: "text-violet",
} as const;

/**
 * 30 / 30 / 40 三段独立证据。
 * bar 形态用于工作台头部，card 形态用于考纲检查器；colored 时三段按题型分色。
 */
export function EvidenceTriad({
  values,
  variant = "bar",
  colored = false,
  className,
}: {
  values: EvidenceValues;
  variant?: "bar" | "card";
  colored?: boolean;
  className?: string;
}) {
  if (variant === "card") {
    return (
      <div className={cn("grid grid-cols-3 gap-2", className)}>
        {SEGMENTS.map((segment) => {
          const passed = values[segment.key];
          return (
            <div
              key={segment.key}
              className={cn(
                "rounded-control border px-2 py-2 text-center transition-colors duration-300",
                passed
                  ? "matu-pop border-success-line bg-success-soft text-success"
                  : "border-line bg-surface-muted text-ink-subtle"
              )}
            >
              <div className="flex items-center justify-center gap-1 text-[12px] font-medium">
                {passed ? (
                  <Check aria-hidden="true" className="h-3 w-3" />
                ) : (
                  <Minus aria-hidden="true" className="h-3 w-3" />
                )}
                <T zh={segment.labelZh} en={segment.labelEn} />
                <span className="num font-mono">{segment.points}</span>
              </div>
              <div className="mt-0.5 text-[12px]">
                <T zh={passed ? "已通过" : "待检验"} en={passed ? "Passed" : "Pending"} />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className={cn("space-y-1.5", className)}>
      {SEGMENTS.map((segment) => {
        const passed = values[segment.key];
        return (
          <div key={segment.key} className="flex items-center gap-2">
            <span className="w-[3.75rem] shrink-0 whitespace-nowrap text-[12px] leading-none text-ink-subtle">
              <T zh={segment.labelZh} en={segment.labelEn} />
            </span>
            <span
              aria-hidden="true"
              className={cn(
                "relative h-1.5 flex-1 overflow-hidden rounded-pill bg-transparent transition-colors duration-300",
                colored ? "bg-surface-sunken/80" : "border border-line-strong/40"
              )}
            >
              <span
                className={cn(
                  "absolute inset-0 origin-left rounded-pill bg-success transition-transform duration-300 ease-[var(--ease-enter)]",
                  colored && SEGMENT_TONE_CLASS[segment.key],
                  passed ? "scale-x-100" : "scale-x-0"
                )}
              />
            </span>
            <span
              className={cn(
                "num w-6 text-right font-mono text-[12px] transition-colors duration-200",
                passed
                  ? cn("matu-pop font-semibold text-success", colored && SEGMENT_TEXT_CLASS[segment.key])
                  : "text-ink-subtle"
              )}
            >
              {passed ? segment.points : "—"}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function EvidenceLegend({ values }: { values: EvidenceValues }) {
  const passed = [values.concept, values.boundary, values.application].filter(Boolean).length;
  return (
    <span className="text-[12px] text-ink-subtle">
      <T zh={`三段证据 ${passed} / 3 通过`} en={`${passed} of 3 evidence checks passed`} />
    </span>
  );
}
