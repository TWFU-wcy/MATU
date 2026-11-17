import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-[7px] border border-brand-line bg-brand text-on-brand",
        className
      )}
    >
      <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none" stroke="currentColor" strokeWidth="2.2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 17l5-5 4 4 7-8" />
        <circle cx="20" cy="8" r="1.4" fill="currentColor" />
        <circle cx="9" cy="12" r="1.4" fill="currentColor" />
      </svg>
    </span>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn("group inline-flex items-center gap-2.5", className)}
      aria-label="码途 MATU 首页"
    >
      <LogoMark className="h-8 w-8 transition-transform duration-150 group-hover:-translate-y-px" />
      <span className="flex items-baseline gap-1.5">
        <span className="text-[15px] font-semibold tracking-tight text-ink">码途</span>
        <span className="font-mono text-[11px] font-medium tracking-[0.18em] text-brand-ink">MATU</span>
      </span>
    </Link>
  );
}
