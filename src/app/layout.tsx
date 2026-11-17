import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Noto_Sans_SC } from "next/font/google";
import { DemoControlDrawer } from "@/components/DemoControlDrawer";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { ThemeScript } from "@/components/ThemeScript";
import { MockStateProvider } from "@/lib/mock-state";
import "./globals.css";

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  display: "swap",
  preload: false,
});

const notoSansSC = Noto_Sans_SC({
  variable: "--font-noto-sans-sc",
  display: "swap",
  preload: false,
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  weight: ["400", "500", "600"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "码途 MATU — 苏格拉底式计算机学习工作台",
  description:
    "面向计算机学习者的中文苏格拉底学习工作台：结构化课程依赖、Tier 0–3 分层引导、30/30/40 独立验证与盲区间隔复习。",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f6f2" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0d12" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-CN"
      suppressHydrationWarning
      className={`${plexSans.variable} ${notoSansSC.variable} ${plexMono.variable}`}
    >
      <head>
        <ThemeScript />
      </head>
      <body className="flex min-h-screen flex-col bg-canvas text-ink antialiased">
        <MockStateProvider>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-control focus:border focus:border-brand-line focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-brand-ink"
          >
            跳到主要内容
          </a>
          <Navbar />
          <main id="main" className="flex-1">
            {children}
          </main>
          <Footer />
          <DemoControlDrawer />
        </MockStateProvider>
      </body>
    </html>
  );
}
