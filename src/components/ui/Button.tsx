import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "success" | "inverse";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT: Record<ButtonVariant, string> = {
  primary:
    "bg-brand text-on-brand shadow-card hover:bg-brand-strong active:bg-brand-strong disabled:bg-surface-sunken disabled:text-ink-muted disabled:shadow-none",
  secondary:
    "border border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-muted disabled:text-ink-subtle",
  ghost: "text-ink-muted hover:bg-surface-muted hover:text-ink disabled:text-ink-subtle",
  danger:
    "border border-danger-line bg-danger-soft text-danger hover:border-danger/40 hover:bg-danger-soft disabled:opacity-60",
  success: "bg-success text-on-success hover:brightness-110 disabled:opacity-60",
  inverse: "bg-ink text-canvas hover:opacity-90",
};

const SIZE: Record<ButtonSize, string> = {
  sm: "h-8 gap-1.5 px-3 text-[13px]",
  md: "h-10 gap-2 px-4 text-sm",
  lg: "h-11 gap-2 px-5 text-sm",
};

const BASE =
  "inline-flex items-center justify-center font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150 motion-safe:active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100";

export function buttonClass({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}) {
  const hasCustomRadius = Boolean(className && /\brounded-/.test(className));
  return cn(BASE, !hasCustomRadius && "rounded-control", VARIANT[variant], SIZE[size], className);
}

type ButtonProps = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function Button({ variant = "primary", size = "md", className, ...props }: ButtonProps) {
  return <button type="button" {...props} className={buttonClass({ variant, size, className })} />;
}

type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
};

export function ButtonLink({ variant = "primary", size = "md", className, prefetch = false, ...props }: ButtonLinkProps) {
  return <Link prefetch={prefetch} {...props} className={buttonClass({ variant, size, className })} />;
}
