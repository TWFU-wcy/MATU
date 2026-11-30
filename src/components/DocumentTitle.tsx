"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useLocale } from "@/lib/i18n/locale";

const TITLES: Record<string, { zh: string; en: string }> = {
  "/": { zh: "码途 MATU — 你的编程学习AI领航员", en: "MATU — Your AI coding learning navigator" },
  "/setup": { zh: "定制学习路线 — 码途 MATU", en: "Customize your learning path — MATU" },
};

/** 静态导出的 metadata 是服务端中文，这里随界面语言与路由同步 document.title */
export function DocumentTitle() {
  const locale = useLocale();
  const pathname = usePathname();

  useEffect(() => {
    const route = pathname.replace(/\.html$/, "").replace(/\/index$/, "/") || "/";
    const entry = TITLES[route] ?? TITLES["/"];
    const desired = entry[locale];
    const apply = () => {
      if (document.title !== desired) document.title = desired;
    };
    apply();
    // Next/React 会在 hydration 后的提交里重写 metadata <title>，监听 head 变化保持同步
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [locale, pathname]);

  return null;
}