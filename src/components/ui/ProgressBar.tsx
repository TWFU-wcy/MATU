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
          "h-full rounded-pill transition-[width] duration-300 ease-standard",
          tone === "success" ? "bg-success" : "bg-brand"
        )}
        style={{ width: `${safe}%` }}
      />
    </div>
  );
}
