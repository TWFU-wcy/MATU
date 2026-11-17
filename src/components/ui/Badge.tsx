import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BadgeTone = "neutral" | "brand" | "success" | "warning" | "danger" | "info" | "outline";

const TONE: Record<BadgeTone, string> = {
  neutral: "border-line bg-surface-muted text-ink-muted",
  brand: "border-brand-line bg-brand-soft text-brand-ink",
  success: "border-success-line bg-success-soft text-success",
  warning: "border-warning-line bg-warning-soft text-warning",
  danger: "border-danger-line bg-danger-soft text-danger",
  info: "border-info-line bg-info-soft text-info",
  outline: "border-line-strong bg-transparent text-ink-muted",
};

export function Badge({
  tone = "neutral",
  className,
  children,
  mono = false,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
  mono?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-pill border px-2 py-0.5 text-[12px] font-medium leading-5",
        mono && "font-mono num",
        TONE[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Chip({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-control border border-line bg-surface-muted px-1.5 py-0.5 font-mono text-[12px] font-medium text-ink-muted num",
        className
      )}
    >
      {children}
    </span>
  );
}
