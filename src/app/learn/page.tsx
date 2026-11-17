"use client";

import { useState } from "react";
import { KnowledgeTreePane } from "@/components/learn/KnowledgeTreePane";
import { SocraticChatPane } from "@/components/learn/SocraticChatPane";
import { Tabs } from "@/components/ui/Tabs";

export default function LearnPage() {
  const [treeError, setTreeError] = useState("");
  const [mobilePane, setMobilePane] = useState<"chat" | "tree">("chat");

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col px-3 pb-4 pt-3 sm:px-6 lg:h-[calc(100dvh-var(--nav-h))] lg:px-8">
      <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2.5">
          <span className="font-mono text-[12px] uppercase tracking-[0.14em] text-ink-subtle">
            WORKBENCH
          </span>
          <h1 className="text-[15px] font-semibold text-ink">双栏苏格拉底学习工作台</h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden text-[12px] text-ink-subtle sm:inline">
            首版专注逻辑推导与结果预测，不含在线代码执行器
          </span>
          <Tabs
            label="工作台视图"
            size="sm"
            className="lg:hidden"
            value={mobilePane}
            onChange={(next) => setMobilePane(next as "chat" | "tree")}
            items={[
              { value: "chat", label: "对话引导" },
              { value: "tree", label: "掌握证据" },
            ]}
          />
        </div>
      </div>

      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-12">
        <div
          className={`min-h-0 min-w-0 lg:col-span-7 xl:col-span-8 ${mobilePane === "tree" ? "hidden lg:block" : "block"}`}
        >
          <SocraticChatPane externalError={treeError} onClearExternalError={() => setTreeError("")} />
        </div>
        <div
          className={`min-h-0 min-w-0 lg:col-span-5 xl:col-span-4 ${mobilePane === "chat" ? "hidden lg:block" : "block"}`}
        >
          <KnowledgeTreePane onError={setTreeError} />
        </div>
      </div>
    </div>
  );
}