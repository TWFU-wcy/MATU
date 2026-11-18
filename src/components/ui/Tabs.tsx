"use client";

import { useRef } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Tabs({
  items,
  value,
  onChange,
  label,
  className,
  size = "md",
}: {
  items: { value: string; label: ReactNode; hint?: string }[];
  value: string;
  onChange: (next: string) => void;
  label: string;
  className?: string;
  size?: "sm" | "md";
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const selectAt = (targetIndex: number) => {
    const el = refs.current[targetIndex];
    el?.focus();
    el?.scrollIntoView({ block: "nearest", inline: "nearest" });
    onChange(items[targetIndex].value);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      selectAt((index + 1) % items.length);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      selectAt((index - 1 + items.length) % items.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      selectAt(0);
    } else if (event.key === "End") {
      event.preventDefault();
      selectAt(items.length - 1);
    }
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        "inline-flex max-w-full flex-nowrap items-center gap-0.5 overflow-x-auto rounded-control border border-line bg-surface-muted p-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className
      )}
    >
      {items.map((item, index) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            role="tab"
            title={item.hint}
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={(event) => {
              event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
              onChange(item.value);
            }}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              "shrink-0 rounded-chip font-medium transition-[background-color,color,box-shadow] duration-150",
              size === "sm" ? "px-2.5 py-1 text-[12px]" : "px-3 py-1.5 text-[13px]",
              active
                ? "bg-surface text-ink shadow-card"
                : "text-ink-subtle hover:text-ink"
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
