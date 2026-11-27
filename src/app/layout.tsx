import type { Metadata, Viewport } from "next";
import { AmbientTechBackground } from "@/components/AmbientTechBackground";
import { StaticRouteShim } from "@/components/StaticRouteShim";
import { ThemeScript } from "@/components/ThemeScript";
import { getPublicSqlCurriculum } from "@/lib/curriculum-server";
import { MatuStateProvider } from "@/lib/state/hooks";
import "./globals.css";

export const metadata: Metadata = {
  title: "码途 MATU — 计算机学习平台",
  description:
    "沿着计算机课程路线学习，跟着导师追问推导思路，通过独立练习验证理解，并复习自己的学习盲区。",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e9eef6" },
    { media: "(prefers-color-scheme: dark)", color: "#080b12" },
  ],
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
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
        {process.env.MATU_STATIC_EXPORT === "1" ? <StaticRouteShim /> : null}
      </head>
      <body className="relative flex min-h-screen flex-col bg-canvas text-ink antialiased">
        <AmbientTechBackground />
        <MatuStateProvider curriculum={curriculum}>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-control focus:border focus:border-brand-line focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-brand-ink"
          >
            跳到主要内容
          </a>
          {children}
        </MatuStateProvider>
      </body>
    </html>
  );
}
