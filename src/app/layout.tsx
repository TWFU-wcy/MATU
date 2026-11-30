import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/jetbrains-mono";
import { AmbientTechBackground } from "@/components/AmbientTechBackground";
import { DocumentTitle } from "@/components/DocumentTitle";
import { LocaleScript } from "@/components/LocaleScript";
import { Navbar } from "@/components/Navbar";
import { StaticRouteShim } from "@/components/StaticRouteShim";
import { ThemeScript } from "@/components/ThemeScript";
import { T } from "@/components/ui/T";
import { getPublicSqlCurriculum } from "@/lib/curriculum-server";
import { MatuStateProvider } from "@/lib/state/hooks";
import "./globals.css";

export const metadata: Metadata = {
  title: "码途 MATU — 你的编程学习AI领航员",
  description:
    "面向计算机系学生的 AI 编程学习平台：3 题摸底定制专属知识树，以不直接贴答案的苏格拉底式启发追问配合在线代码沙盒，帮你真正学透原理与边界，并自动沉淀盲区复习。",
};

export const viewport: Viewport = {
  themeColor: "#e9eef6",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const curriculum = getPublicSqlCurriculum();

  return (
    <html
      lang="zh-CN"
      data-theme="light"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light" />
        <ThemeScript />
        <LocaleScript />
        {process.env.MATU_STATIC_EXPORT === "1" ? <StaticRouteShim /> : null}
      </head>
      <body className="relative flex min-h-screen flex-col bg-canvas text-ink antialiased">
        <MatuStateProvider curriculum={curriculum}>
          <DocumentTitle />
          <AmbientTechBackground />
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-control focus:border focus:border-brand-line focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-brand-ink"
          >
            <T zh="跳到主要内容" en="Skip to main content" />
          </a>
          <Navbar />
          {children}
        </MatuStateProvider>
      </body>
    </html>
  );
}
