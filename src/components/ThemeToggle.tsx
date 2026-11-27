"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { THEME_STORAGE_KEY } from "@/components/ThemeScript";
import { cn } from "@/lib/utils";

type ThemeChoice = "light" | "dark" | "system";

const OPTIONS: { value: ThemeChoice; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "浅色", icon: Sun },
  { value: "dark", label: "深色", icon: Moon },
  { value: "system", label: "跟随系统", icon: Monitor },
];

const CHANGE_EVENT = "matu-theme-change";

// 内存兜底状态：防止移动端隐私模式或受限 WebView 禁用 localStorage 时点击切换浅色/深色失效
let memoryChoice: ThemeChoice | null = null;

function readChoice(): ThemeChoice {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") {
      memoryChoice = stored;
      return stored;
    }
  } catch {
    /* 受限环境下读取内存兜底值 */
  }
  return memoryChoice ?? "light";
}

function resolveTheme(choice: ThemeChoice): "light" | "dark" {
  if (choice === "dark") return "dark";
  if (choice === "light") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyThemeToDom(choice: ThemeChoice) {
  const resolved = resolveTheme(choice);
  const root = document.documentElement;
  root.setAttribute("data-theme", resolved);
  root.style.colorScheme = resolved;

  const colorSchemeMeta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (colorSchemeMeta) {
    colorSchemeMeta.content = resolved === "dark" ? "dark" : "light";
  }

  const themeColorMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.content = resolved === "dark" ? "#080b12" : "#e9eef6";
  }
}

function subscribe(onChange: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const handleSystemChange = () => {
    if (readChoice() === "system") {
      applyThemeToDom("system");
    }
    onChange();
  };
  const handleStorageChange = () => {
    applyThemeToDom(readChoice());
    onChange();
  };
  media.addEventListener("change", handleSystemChange);
  window.addEventListener("storage", handleStorageChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    media.removeEventListener("change", handleSystemChange);
    window.removeEventListener("storage", handleStorageChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function persistThemeChoice(next: ThemeChoice) {
  memoryChoice = next;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    /* 隐私模式下写入失败时仍以内存态与 DOM 即时生效 */
  }
  applyThemeToDom(next);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function ThemeToggle({ className }: { className?: string }) {
  const choice = useSyncExternalStore<ThemeChoice>(subscribe, readChoice, () => "light");
  const currentOption = OPTIONS.find((o) => o.value === choice) ?? OPTIONS[0];
  const nextOption = OPTIONS[(OPTIONS.findIndex((o) => o.value === choice) + 1) % OPTIONS.length];
  const CurrentIcon = currentOption.icon;

  const select = (next: ThemeChoice) => {
    persistThemeChoice(next);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => select(nextOption.value)}
        aria-label={`当前${currentOption.label}模式，点击切换为${nextOption.label}模式`}
        title={`${currentOption.label}模式（点击切换为${nextOption.label}）`}
        className={cn(
          "inline-flex h-10 w-10 items-center justify-center rounded-pill border border-line bg-surface-muted text-ink-muted shadow-xs transition-colors duration-150 hover:border-brand-line hover:text-brand-ink md:hidden",
          className
        )}
      >
        <CurrentIcon className="h-4 w-4" aria-hidden="true" />
      </button>

      <div
        role="group"
        aria-label="界面配色"
        className={cn(
          "hidden items-center gap-0.5 rounded-pill border border-line bg-surface-muted p-0.5 md:inline-flex",
          className
        )}
      >
        {OPTIONS.map(({ value, label, icon: Icon }) => {
          const active = choice === value;
          return (
            <button
              key={value}
              type="button"
              onClick={() => select(value)}
              aria-pressed={active}
              title={`${label}模式`}
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-pill transition-[background-color,color,box-shadow] duration-150",
                active
                  ? "bg-surface text-brand-ink shadow-card"
                  : "text-ink-subtle hover:text-ink"
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sr-only">{label}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}
