import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type Surface = "surface" | "muted" | "plain";
type Padding = "none" | "sm" | "md" | "lg";
type Radius = "card" | "panel";

const SURFACE: Record<Surface, string> = {
  surface: "border border-line/90 matu-glass-strong shadow-card",
  muted: "border border-line/85 matu-glass-soft",
  plain: "border border-line bg-transparent",
};

const PADDING: Record<Padding, string> = {
  none: "",
  sm: "p-4",
  md: "p-5",
  lg: "p-6 sm:p-8",
};

const RADIUS: Record<Radius, string> = {
  card: "rounded-card",
  panel: "rounded-panel",
};

type CardProps = ComponentProps<"div"> & {
  surface?: Surface;
  padding?: Padding;
  radius?: Radius;
  interactive?: boolean;
};

export function Card({
  surface = "surface",
  padding = "md",
  radius = "card",
  interactive = false,
  className,
  ...props
}: CardProps) {
  return (
    <div
      {...props}
      className={cn(
        RADIUS[radius],
        SURFACE[surface],
        PADDING[padding],
        interactive &&
          "transition-[border-color,box-shadow,transform] duration-200 hover:border-brand-line hover:shadow-pop motion-safe:hover:-translate-y-0.5",
        className
      )}
    />
  );
}

export function SectionLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "font-mono text-[12px] font-medium uppercase tracking-[0.14em] text-ink-subtle",
        className
      )}
    >
      {children}
    </span>
  );
}
