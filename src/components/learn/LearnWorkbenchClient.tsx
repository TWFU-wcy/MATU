"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { KnowledgeTreePane } from "@/components/learn/KnowledgeTreePane";
import { SocraticChatPane } from "@/components/learn/SocraticChatPane";
import { LearningSetupWizard } from "@/components/onboarding/LearningSetupWizard";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import type { PublicCourseTrackMeta } from "@/lib/curriculum-server";
import { useLearnState } from "@/lib/state/hooks";
import type { NodeQuestionPrompt, PublicCourseNode } from "@/lib/types";

export function LearnWorkbenchClient({
  track: fallbackTrack,
  nodes: fallbackNodes,
  questionsByNode: fallbackQuestionsByNode,
}: {
  track: PublicCourseTrackMeta;
  nodes: PublicCourseNode[];
  questionsByNode: Record<string, NodeQuestionPrompt[]>;
}) {
  const {
    hasCompletedOnboarding,
    track: storeTrack,
    nodes: storeNodes,
    questionsByNode: storeQuestionsByNode,
    guestMaxTurns,
    guestTurnsUsed,
    hasUserApiKey,
    resetRoadmap,
  } = useLearnState();

  const [mobilePane, setMobilePane] = useState<"chat" | "tree">("chat");

  // 参赛版无跳过捷径：首次进入 /learn 先完成领域选择 + 3 题摸底 + 路线生成闭环
  if (!hasCompletedOnboarding) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 pb-12 sm:px-6">
        <LearningSetupWizard embedded />
      </div>
    );
  }

  const activeTrack = storeTrack?.title ? storeTrack : fallbackTrack;
  const activeNodes = storeNodes.length > 0 ? storeNodes : fallbackNodes;
  const activeQuestionsByNode =
    Object.keys(storeQuestionsByNode).length > 0 ? storeQuestionsByNode : fallbackQuestionsByNode;
  const remainingTurns = Math.max(0, guestMaxTurns - guestTurnsUsed);

  return (
    <div className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)] px-4 pt-5 pb-6 sm:px-6 lg:h-[calc(100dvh-var(--nav-h))] lg:min-h-[540px] lg:grid-cols-[17.5rem_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:p-0 xl:grid-cols-[19rem_minmax(0,1fr)]">
      <header className="mx-auto mb-4 flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 lg:col-start-2 lg:row-start-1 lg:mb-0 lg:px-8 lg:pt-5 lg:pb-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">学习工作台</h1>
          <Badge tone={hasUserApiKey ? "success" : remainingTurns <= 3 ? "warning" : "info"} mono>
            {hasUserApiKey
              ? "自备 Key 模式"
              : `剩余 ${remainingTurns} / ${guestMaxTurns} 轮`}
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={resetRoadmap}
            className={buttonClass({ variant: "ghost", size: "sm" })}
          >
            <RotateCcw aria-hidden="true" className="size-3.5" />
            重新定制路线
          </button>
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
        </div>
      </header>

      <div
        className={`min-h-0 min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:border-r lg:border-line lg:bg-surface ${mobilePane === "chat" ? "hidden lg:block" : "block"}`}
      >
        <KnowledgeTreePane
          trackTitle={activeTrack.title}
          nodes={activeNodes}
          onNodeSelected={() => setMobilePane("chat")}
        />
      </div>
      <div
        className={`mx-auto min-h-0 w-full max-w-5xl lg:col-start-2 lg:row-start-2 lg:px-8 lg:pb-6 ${mobilePane === "tree" ? "hidden lg:block" : "block"}`}
      >
        <SocraticChatPane nodes={activeNodes} questionsByNode={activeQuestionsByNode} />
      </div>
    </div>
  );
}
