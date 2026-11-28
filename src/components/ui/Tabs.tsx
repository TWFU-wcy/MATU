"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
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
  items: {
    value: string;
    label: ReactNode;
    hint?: string;
    id?: string;
    controlsId?: string;
    activeClassName?: string;
  }[];
  value: string;
  onChange: (next: string) => void;
  label: string;
  className?: string;
  size?: "sm" | "md";
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

  const measureIndicator = useCallback(() => {
    const activeIndex = items.findIndex((item) => item.value === value);
    const activeBtn = refs.current[activeIndex];
    if (!activeBtn) {
      setIndicator(null);
      return;
    }
    setIndicator({ left: activeBtn.offsetLeft, width: activeBtn.offsetWidth });
  }, [items, value]);

  useLayoutEffect(() => {
    measureIndicator();
  }, [measureIndicator]);

  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measureIndicator());
    ro.observe(list);
    return () => ro.disconnect();
  }, [measureIndicator]);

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
      ref={listRef}
      role="tablist"
      aria-label={label}
      className={cn(
        "relative inline-flex max-w-full flex-nowrap items-center gap-0.5 overflow-x-auto rounded-control border border-line bg-surface-muted p-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className
      )}
    >
      {indicator && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0.5 bottom-0.5 left-0 rounded-chip bg-surface shadow-card transition-[transform,width] duration-250 ease-[var(--ease-enter)]"
          style={{
            width: `${indicator.width}px`,
            transform: `translateX(${indicator.left}px)`,
          }}
        />
      )}
      {items.map((item, index) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            id={item.id}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            role="tab"
            title={item.hint}
            aria-selected={active}
            aria-controls={item.controlsId}
            tabIndex={active ? 0 : -1}
            onClick={(event) => {
              event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
              onChange(item.value);
            }}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              "relative z-10 inline-flex shrink-0 items-center justify-center gap-1 rounded-chip font-medium transition-colors duration-150",
              size === "sm" ? "min-h-8 px-2.5 py-1 text-[12px]" : "min-h-9 px-3 py-1.5 text-[13px]",
              active
                ? indicator
                  ? cn("text-ink", item.activeClassName)
                  : "bg-surface text-ink shadow-card"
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
