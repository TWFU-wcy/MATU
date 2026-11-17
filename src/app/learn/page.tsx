"use client";

import { useState } from "react";
import { KnowledgeTreePane } from "@/components/learn/KnowledgeTreePane";
import { SocraticChatPane } from "@/components/learn/SocraticChatPane";

export default function LearnPage() {
  const [treeError, setTreeError] = useState("");

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col px-4 py-4 sm:px-6 lg:h-[calc(100vh-4.25rem)] lg:px-8">
      <div className="mb-3 flex shrink-0 flex-col justify-between gap-1 sm:flex-row sm:items-center">
        <div className="flex items-baseline gap-3">
          <h1 className="text-lg font-bold text-slate-900">双栏苏格拉底学习工作台</h1>
          <span className="hidden text-xs text-slate-500 sm:inline">
            SQL 与数据库基础 · 左栏启发引导，右栏追踪 30/30/40 掌握证据
          </span>
        </div>
        <span className="text-[11px] text-slate-400">
          首版专注逻辑推导与结果预测，不含在线代码执行器
        </span>
      </div>

      <div className="grid min-h-0 flex-1 gap-5 lg:grid-cols-12">
        <div className="min-h-0 lg:col-span-7 xl:col-span-8">
          <SocraticChatPane
            externalError={treeError}
            onClearExternalError={() => setTreeError("")}
          />
        </div>
        <div className="min-h-0 lg:col-span-5 xl:col-span-4">
          <KnowledgeTreePane onError={setTreeError} />
        </div>
      </div>
    </div>
  );
}
