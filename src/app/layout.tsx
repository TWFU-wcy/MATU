import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { MockStateProvider } from "@/lib/mock-state";
import "./globals.css";

export const metadata: Metadata = {
  title: "码途 MATU — 苏格拉底式计算机学习工作台",
  description: "面向计算机学习者的结构化课程、分层苏格拉底引导与可追溯学习进度平台（MVP Mock 原型）",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <MockStateProvider>
          <Navbar />
          <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
        </MockStateProvider>
      </body>
    </html>
  );
}
