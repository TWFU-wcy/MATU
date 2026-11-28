"use client";

import { useSyncExternalStore } from "react";
import { LOCALE_CHANGE_EVENT, LOCALE_STORAGE_KEY, type Locale } from "./config";

export { LOCALE_CHANGE_EVENT, LOCALE_STORAGE_KEY };
export type { Locale };

let memoryLocale: Locale | null = null;

export function readLocaleFromDom(): Locale {
  if (typeof document === "undefined") return "zh";
  return document.documentElement.getAttribute("data-locale") === "en" ? "en" : "zh";
}

function subscribe(onChange: () => void) {
  const handleStorage = () => {
    applyLocale(readStoredLocale());
    onChange();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(LOCALE_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(LOCALE_CHANGE_EVENT, onChange);
  };
}

function readStoredLocale(): Locale {
  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (stored === "zh" || stored === "en") {
      memoryLocale = stored;
      return stored;
    }
  } catch {
    /* 受限 WebView 下用内存兜底 */
  }
  return memoryLocale ?? readLocaleFromDom();
}

export function applyLocale(next: Locale) {
  const root = document.documentElement;
  root.setAttribute("data-locale", next);
  root.lang = next === "en" ? "en" : "zh-CN";
}

export function setLocale(next: Locale) {
  memoryLocale = next;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
  } catch {
    /* 隐私模式下仅本次生效 */
  }
  applyLocale(next);
  window.dispatchEvent(new Event(LOCALE_CHANGE_EVENT));
}

export function useLocale(): Locale {
  return useSyncExternalStore(subscribe, readLocaleFromDom, () => "zh");
}

/** 属性/动态文案用：返回按当前语言取值的函数 */
export function useT() {
  const locale = useLocale();
  return (zh: string, en: string) => (locale === "en" ? en : zh);
}
