"use client";

import { useState } from "react";
import { KnowledgeTreePane } from "@/components/learn/KnowledgeTreePane";
import { SocraticChatPane } from "@/components/learn/SocraticChatPane";
import { Tabs } from "@/components/ui/Tabs";
import type { PublicCourseTrackMeta } from "@/lib/curriculum-server";
import type { NodeQuestionPrompt, PublicCourseNode } from "@/lib/types";

export function LearnWorkbenchClient({
  track,
  nodes,
  questionsByNode,
}: {
  track: PublicCourseTrackMeta;
  nodes: PublicCourseNode[];
  questionsByNode: Record<string, NodeQuestionPrompt[]>;
}) {
  const [mobilePane, setMobilePane] = useState<"chat" | "tree">("chat");

  return (
    <div className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)] px-4 pt-5 pb-6 sm:px-6 lg:h-[calc(100dvh-var(--nav-h))] lg:min-h-[540px] lg:grid-cols-[17.5rem_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:p-0 xl:grid-cols-[19rem_minmax(0,1fr)]">
      <header className="mx-auto mb-4 flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 lg:col-start-2 lg:row-start-1 lg:mb-0 lg:px-8 lg:pt-6 lg:pb-4">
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

      <div
        className={`min-h-0 min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:border-r lg:border-line lg:bg-surface ${mobilePane === "chat" ? "hidden lg:block" : "block"}`}
      >
        <KnowledgeTreePane
          trackTitle={track.title}
          nodes={nodes}
          onNodeSelected={() => setMobilePane("chat")}
        />
      </div>
      <div
        className={`mx-auto min-h-0 w-full max-w-5xl lg:col-start-2 lg:row-start-2 lg:px-8 lg:pb-6 ${mobilePane === "tree" ? "hidden lg:block" : "block"}`}
      >
        <SocraticChatPane nodes={nodes} questionsByNode={questionsByNode} />
      </div>
    </div>
  );
}
