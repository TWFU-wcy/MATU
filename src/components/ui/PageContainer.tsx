import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const WIDTH = {
  compact: "max-w-3xl",
  narrow: "max-w-6xl",
  default: "max-w-[84rem]",
  wide: "max-w-[96rem]",
  workbench: "max-w-[100rem]",
  fluid: "max-w-none",
} as const;

export function PageContainer({
  width = "default",
  className,
  children,
}: {
  width?: keyof typeof WIDTH;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "mx-auto w-full py-8",
        width === "fluid"
          ? "px-5 sm:px-8 lg:px-14 xl:px-20 2xl:px-24"
          : "px-4 sm:px-6 lg:px-10 xl:px-12",
        WIDTH[width],
        className
      )}
    >
      {children}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  meta,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  meta?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("border-b border-line pb-6", className)}>
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div className="min-w-0 space-y-2.5">
          {eyebrow && (
            <div className="flex flex-wrap items-center gap-2 font-mono text-[12px] uppercase tracking-[0.14em] text-ink-subtle">
              {eyebrow}
            </div>
          )}
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">{title}</h1>
          {description && (
            <p className="max-w-2xl text-sm leading-relaxed text-ink-muted">{description}</p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
      </div>
      {meta && <div className="mt-5 border-t border-line pt-4">{meta}</div>}
    </header>
  );
}