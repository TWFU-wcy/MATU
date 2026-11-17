import type { Metadata } from "next";
import { DemoControlDrawer } from "@/components/DemoControlDrawer";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { MockStateProvider } from "@/lib/mock-state";
import "./globals.css";

export const metadata: Metadata = {
  title: "码途 MATU — 苏格拉底式计算机学习工作台",
  description:
    "面向计算机学习者的中文苏格拉底学习工作台：结构化课程依赖、Tier 0–3 分层引导、30/30/40 独立验证与盲区间隔复习。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="flex min-h-screen flex-col bg-slate-50 text-slate-900 antialiased">
        <MockStateProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <DemoControlDrawer />
        </MockStateProvider>
      </body>
    </html>
  );
}
