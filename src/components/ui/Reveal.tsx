"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type RevealVariant = "up" | "left" | "right" | "scale";

export function Reveal({
  children,
  delayMs = 0,
  variant = "up",
  className,
}: {
  children: React.ReactNode;
  delayMs?: number;
  variant?: RevealVariant;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"visible" | "hidden">("visible");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const rect = el.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.92) return;

    const hideTimer = window.requestAnimationFrame(() => {
      setState("hidden");
    });

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setState("visible");
          observer.disconnect();
        }
      },
      { threshold: 0.01, rootMargin: "100px 0px 80px 0px" }
    );
    observer.observe(el);

    return () => {
      window.cancelAnimationFrame(hideTimer);
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={ref}
      data-reveal={state}
      data-reveal-variant={variant}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={cn("matu-reveal", className)}
    >
      {children}
    </div>
  );
}
