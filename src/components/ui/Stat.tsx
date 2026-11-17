import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Stat({
  label,
  value,
  unit,
  hint,
  icon,
  className,
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  hint?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-card border border-line bg-surface p-4", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] text-ink-muted">{label}</span>
        {icon}
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="num text-2xl font-semibold tracking-tight text-ink">{value}</span>
        {unit && <span className="text-[12px] text-ink-subtle">{unit}</span>}
      </div>
      {hint && <p className="mt-1 text-[12px] leading-relaxed text-ink-subtle">{hint}</p>}
    </div>
  );
}
