import { cn } from "@/lib/utils";

export function ProgressBar({
  value,
  label,
  tone = "brand",
  className,
}: {
  value: number;
  label: string;
  tone?: "brand" | "success";
  className?: string;
}) {
  const safe = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={safe}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-1.5 w-full overflow-hidden rounded-pill bg-surface-sunken", className)}
    >
      <div
        className={cn(
          "h-full w-full origin-left rounded-pill transition-transform duration-300 ease-[var(--ease-enter)]",
          tone === "success" ? "bg-success" : "bg-brand"
        )}
        style={{ transform: `scaleX(${safe / 100})` }}
      />
    </div>
  );
}
