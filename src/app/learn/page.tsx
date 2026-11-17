"use client";

import { useState } from "react";
import { KnowledgeTreePane } from "@/components/learn/KnowledgeTreePane";
import { SocraticChatPane } from "@/components/learn/SocraticChatPane";

export default function LearnPage() {
  const [treeError, setTreeError] = useState("");

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900">双栏苏格拉底学习工作台</h1>
          <p className="text-xs text-slate-500">
            左栏流式引导（首版不含在线代码执行器），右栏追踪 8 节点掌握证据与提示依赖。
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <SocraticChatPane
            externalError={treeError}
            onClearExternalError={() => setTreeError("")}
          />
        </div>
        <div className="lg:col-span-5">
          <KnowledgeTreePane onError={setTreeError} />
        </div>
      </div>
    </div>
  );
}
