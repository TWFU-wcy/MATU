import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type Surface = "surface" | "muted" | "plain";
type Padding = "none" | "sm" | "md" | "lg";

const SURFACE: Record<Surface, string> = {
  surface: "border border-line bg-surface",
  muted: "border border-line bg-surface-muted",
  plain: "border border-line bg-transparent",
};

const PADDING: Record<Padding, string> = {
  none: "",
  sm: "p-4",
  md: "p-5",
  lg: "p-6 sm:p-8",
};

type CardProps = ComponentProps<"div"> & {
  surface?: Surface;
  padding?: Padding;
  interactive?: boolean;
};

export function Card({
  surface = "surface",
  padding = "md",
  interactive = false,
  className,
  ...props
}: CardProps) {
  return (
    <div
      {...props}
      className={cn(
        "rounded-card",
        SURFACE[surface],
        PADDING[padding],
        interactive &&
          "transition-[border-color,box-shadow] duration-150 hover:border-line-strong hover:shadow-card",
        className
      )}
    />
  );
}

export function SectionLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-ink-subtle",
        className
      )}
    >
      {children}
    </span>
  );
}
