import type { MouseEventHandler } from "react";
import Link from "next/link";
import { T } from "@/components/ui/T";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-[10px] border border-brand-line/80 bg-brand text-on-brand shadow-xs",
        className
      )}
    >
      <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none" stroke="currentColor" strokeWidth="2.3">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 17l5-5 4 4 7-8" />
        <circle cx="20" cy="8" r="1.5" fill="currentColor" />
        <circle cx="9" cy="12" r="1.5" fill="currentColor" />
      </svg>
    </span>
  );
}

export function Logo({
  className,
  onClick,
}: {
  className?: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}) {
  return (
    <Link
      href="/"
      prefetch={false}
      onClick={onClick}
      className={cn("group inline-flex items-center gap-2.5", className)}
    >
      <span className="sr-only">
        <T zh="码途 MATU 首页" en="MATU home" />
      </span>
      <LogoMark className="h-9 w-9 transition-transform duration-150 group-hover:-translate-y-px" />
      <span className="flex items-center gap-2">
        <span className="font-display text-[19px] font-bold tracking-[-0.025em] text-ink">码途</span>
        <span className="rounded-chip border border-brand-line/80 bg-brand-soft px-1.5 py-0.5 font-mono text-[11px] font-semibold tracking-[0.16em] text-brand-ink">
          MATU
        </span>
      </span>
    </Link>
  );
}
