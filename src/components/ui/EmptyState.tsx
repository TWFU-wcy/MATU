import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("matu-glass-strong rounded-card border border-dashed border-line-strong/50 shadow-card", className)}>
      <div className="border-b border-line px-5 py-3">
        <span className="font-mono text-[12px] uppercase tracking-[0.14em] text-ink-subtle">
          0 rows
        </span>
      </div>
      <div className="flex flex-col items-center px-6 py-12 text-center">
        {icon && <div className="mb-3 text-ink-subtle">{icon}</div>}
        <p className="text-sm font-medium text-ink">— {title} —</p>
        {description && (
          <p className="mt-2 max-w-md text-[13px] leading-relaxed text-ink-muted">{description}</p>
        )}
        {action && <div className="mt-5">{action}</div>}
      </div>
    </div>
  );
}