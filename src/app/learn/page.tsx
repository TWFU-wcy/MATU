"use client";

import { useState } from "react";
import { KnowledgeTreePane } from "@/components/learn/KnowledgeTreePane";
import { SocraticChatPane } from "@/components/learn/SocraticChatPane";
import { Tabs } from "@/components/ui/Tabs";

export default function LearnPage() {
  const [mobilePane, setMobilePane] = useState<"chat" | "tree">("chat");

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col px-4 pt-5 pb-6 sm:px-6 lg:h-[calc(100dvh-var(--nav-h))] lg:min-h-[540px] lg:px-8 lg:pt-7">
      <header className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-3 lg:mb-5">
        <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">学习工作台</h1>
        <Tabs
          label="工作台视图"
          size="sm"
          className="lg:hidden"
          value={mobilePane}
          onChange={(next) => setMobilePane(next as "chat" | "tree")}
          items={[
            { value: "chat", label: "答题" },
            { value: "tree", label: "进度" },
          ]}
        />
      </header>

      <div className="grid min-h-0 flex-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,24%)] lg:gap-7">
        <div
          className={`min-h-0 min-w-0 ${mobilePane === "tree" ? "hidden lg:block" : "block"}`}
        >
          <SocraticChatPane />
        </div>
        <div
          className={`min-h-0 min-w-0 ${mobilePane === "chat" ? "hidden lg:block" : "block"}`}
        >
          <KnowledgeTreePane onNodeSelected={() => setMobilePane("chat")} />
        </div>
      </div>
    </div>
  );
}
