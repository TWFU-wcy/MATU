"use client";

import { Languages } from "lucide-react";
import { setLocale, useLocale, useT } from "@/lib/i18n/locale";
import { cn } from "@/lib/utils";

export function LocaleToggle({ className }: { className?: string }) {
  const locale = useLocale();
  const t = useT();
  const next = locale === "zh" ? "en" : "zh";

  return (
    <button
      type="button"
      onClick={() => setLocale(next)}
      aria-label={t("切换为英文界面", "Switch to Chinese")}
      title={t("切换为英文界面", "Switch to Chinese")}
      className={cn(
        "inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-pill border border-line bg-surface px-2.5 font-display text-[12.5px] font-semibold text-ink-muted shadow-card transition-colors duration-150 hover:border-brand-line hover:text-brand-ink",
        className
      )}
    >
      <Languages aria-hidden="true" className="h-3.5 w-3.5" />
      <span className="font-display text-[12px] leading-none">{locale === "zh" ? "EN" : "中"}</span>
    </button>
  );
}
