import { Check, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface EvidenceValues {
  concept: boolean;
  boundary: boolean;
  application: boolean;
}

const SEGMENTS = [
  { key: "concept", label: "概念", points: 30 },
  { key: "boundary", label: "边界", points: 30 },
  { key: "application", label: "应用", points: 40 },
] as const;

/**
 * 30 / 30 / 40 三段独立证据。
 * bar 形态用于工作台头部，card 形态用于考纲检查器。
 */
export function EvidenceTriad({
  values,
  variant = "bar",
  className,
}: {
  values: EvidenceValues;
  variant?: "bar" | "card";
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
                "rounded-control border px-2 py-2 text-center",
                passed
                  ? "border-success-line bg-success-soft text-success"
                  : "border-line bg-surface-muted text-ink-subtle"
              )}
            >
              <div className="flex items-center justify-center gap-1 text-[12px] font-medium">
                {passed ? (
                  <Check aria-hidden="true" className="h-3 w-3" />
                ) : (
                  <Minus aria-hidden="true" className="h-3 w-3" />
                )}
                {segment.label}
                <span className="num font-mono">{segment.points}</span>
              </div>
              <div className="mt-0.5 text-[11px]">{passed ? "已通过" : "待检验"}</div>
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
            <span className="w-8 text-[11px] text-ink-subtle">{segment.label}</span>
            <span
              aria-hidden="true"
              className={cn(
                "h-1.5 flex-1 rounded-pill border",
                passed ? "border-success bg-success" : "border-line-strong/40 bg-transparent"
              )}
            />
            <span
              className={cn(
                "num w-6 text-right font-mono text-[11px]",
                passed ? "text-success" : "text-ink-subtle"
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
    <span className="text-[11px] text-ink-subtle">
      三段证据 {passed} / 3 通过
    </span>
  );
}
