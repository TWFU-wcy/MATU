"use client";

import { useRef, useState } from "react";
import { Code2, Columns2, PanelBottom, RotateCcw, X } from "lucide-react";
import {
  CodeSandboxPanel,
  type SendCodeToTutorPayload,
} from "@/components/learn/CodeSandboxPanel";
import { KnowledgeTreePane } from "@/components/learn/KnowledgeTreePane";
import {
  SocraticChatPane,
  type SocraticChatPaneHandle,
} from "@/components/learn/SocraticChatPane";
import { LearningSetupWizard } from "@/components/onboarding/LearningSetupWizard";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import type { PublicCourseTrackMeta } from "@/lib/curriculum-server";
import { useLearnState } from "@/lib/state/hooks";
import type { NodeQuestionPrompt, PublicCourseNode } from "@/lib/types";
import { cn } from "@/lib/utils";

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

  const [mobilePane, setMobilePane] = useState<"chat" | "code" | "tree">("chat");
  const [showSandboxDesktop, setShowSandboxDesktop] = useState(true);
  const [desktopSplit, setDesktopSplit] = useState<"side" | "stack">("side");
  const [showGuide, setShowGuide] = useState(true);
  const chatPaneRef = useRef<SocraticChatPaneHandle>(null);

  // 参赛版无跳过捷径：首次进入 /learn 先完成领域选择 + 3 题摸底 + 路线生成闭环
  if (!hasCompletedOnboarding) {
    return (
      <div className="mx-auto w-full max-w-[96rem] px-4 pb-12 sm:px-6 lg:px-10 xl:px-12">
        <LearningSetupWizard embedded />
      </div>
    );
  }

  const activeTrack = storeTrack?.title ? storeTrack : fallbackTrack;
  const activeNodes = storeNodes.length > 0 ? storeNodes : fallbackNodes;
  const activeQuestionsByNode =
    Object.keys(storeQuestionsByNode).length > 0 ? storeQuestionsByNode : fallbackQuestionsByNode;
  const remainingTurns = Math.max(0, guestMaxTurns - guestTurnsUsed);

  const handleSendCodeToTutor = (payload: SendCodeToTutorPayload) => {
    setMobilePane("chat");
    chatPaneRef.current?.receiveCodePayload(payload);
  };

  return (
    <div className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)] px-3 pt-4 pb-12 sm:px-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:p-0 xl:h-[calc(100dvh-var(--nav-h))] xl:min-h-[540px] xl:grid-cols-[16.5rem_minmax(0,1fr)] 2xl:grid-cols-[17.5rem_minmax(0,1fr)]">
      <header className="mb-4 flex w-full flex-wrap items-center justify-between gap-2.5 lg:col-start-2 lg:row-start-1 lg:mb-0 lg:px-5 lg:pt-3.5 lg:pb-2.5 xl:px-6 xl:pt-4 xl:pb-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-lg font-bold tracking-tight text-ink sm:text-xl xl:text-2xl">
            学习工作台
          </h1>
          <Badge tone={hasUserApiKey ? "success" : remainingTurns <= 3 ? "warning" : "info"} mono>
            {hasUserApiKey
              ? "自备 Key 模式"
              : `剩余 ${remainingTurns} / ${guestMaxTurns} 轮`}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSandboxDesktop((prev) => !prev)}
            className={buttonClass({
              variant: "secondary",
              size: "sm",
              className: "hidden whitespace-nowrap lg:inline-flex",
            })}
          >
            <Code2 aria-hidden="true" className="size-3.5" />
            {showSandboxDesktop ? "收起代码台" : "展开代码台"}
          </button>

          {showSandboxDesktop && (
            <button
              type="button"
              onClick={() => setDesktopSplit((prev) => (prev === "side" ? "stack" : "side"))}
              className={buttonClass({
                variant: "ghost",
                size: "sm",
                className: "hidden whitespace-nowrap xl:inline-flex",
              })}
              title="切换代码台分栏方向"
            >
              {desktopSplit === "side" ? (
                <>
                  <PanelBottom aria-hidden="true" className="size-3.5" />
                  上下分栏
                </>
              ) : (
                <>
                  <Columns2 aria-hidden="true" className="size-3.5" />
                  左右分栏
                </>
              )}
            </button>
          )}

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
            onChange={(next) => setMobilePane(next as "chat" | "code" | "tree")}
            items={[
              { value: "chat", label: "答题" },
              { value: "code", label: "代码台" },
              { value: "tree", label: "进度" },
            ]}
          />
        </div>

        {showGuide && (
          <div className="matu-enter matu-glass-soft flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-1.5 rounded-control border border-line/90 px-3 py-1.5 text-[12px] leading-relaxed text-ink-muted">
            <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <li>① 左侧切换节点</li>
              <li aria-hidden="true" className="text-ink-subtle">
                →
              </li>
              <li>② 在代码台实操或点预设示范回答</li>
              <li aria-hidden="true" className="text-ink-subtle">
                →
              </li>
              <li>③ 观察 AI 逐层追问与 3 维度证据点亮</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label="关闭体验提示"
              className="-mr-1 rounded p-1 text-ink-subtle transition-colors duration-150 hover:bg-surface hover:text-ink"
            >
              <X aria-hidden="true" className="size-3.5" />
            </button>
          </div>
        )}
      </header>

      <div
        className={cn(
          "min-h-0 min-w-0 lg:sticky lg:top-[var(--nav-h)] lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:h-[calc(100dvh-var(--nav-h))] lg:border-r lg:border-line/90 lg:bg-surface/85 lg:backdrop-blur-md xl:static xl:h-auto",
          mobilePane === "tree" ? "block" : "hidden lg:block"
        )}
      >
        <KnowledgeTreePane
          trackTitle={activeTrack.title}
          nodes={activeNodes}
          onNodeSelected={() => setMobilePane("chat")}
        />
      </div>

      <div
        className={cn(
          "grid min-h-0 min-w-0 gap-3.5 lg:col-start-2 lg:row-start-2 lg:px-5 lg:pb-12 xl:gap-4 xl:px-6 xl:pb-5",
          showSandboxDesktop
            ? desktopSplit === "side"
              ? "grid-cols-1 xl:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] xl:grid-rows-1"
              : "grid-cols-1 xl:grid-rows-[minmax(0,1.05fr)_minmax(0,0.95fr)]"
            : "grid-cols-1"
        )}
      >
        <div
          className={cn(
            "min-h-[68dvh] min-w-0 lg:min-h-[500px] xl:min-h-0",
            mobilePane === "chat" ? "block" : "hidden lg:block"
          )}
        >
          <SocraticChatPane
            ref={chatPaneRef}
            nodes={activeNodes}
            questionsByNode={activeQuestionsByNode}
          />
        </div>

        <div
          className={cn(
            "min-h-[68dvh] min-w-0 lg:min-h-[420px] xl:min-h-0",
            mobilePane === "code"
              ? "block"
              : showSandboxDesktop
                ? "hidden lg:block"
                : "hidden"
          )}
        >
          <CodeSandboxPanel onSendCodeToTutor={handleSendCodeToTutor} />
        </div>
      </div>
    </div>
  );
}
