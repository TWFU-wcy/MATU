"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowRight, Code2, Compass, RotateCcw, X } from "lucide-react";
import {
  CodeSandboxPanel,
  type SendCodeToTutorPayload,
} from "@/components/learn/CodeSandboxPanel";
import { KnowledgeTreePane } from "@/components/learn/KnowledgeTreePane";
import {
  SocraticChatPane,
  type SocraticChatPaneHandle,
} from "@/components/learn/SocraticChatPane";
import { buttonClass } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import type { PublicCourseTrackMeta } from "@/lib/curriculum-server";
import { useIsHydrated, useLearnState } from "@/lib/state/hooks";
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
  const router = useRouter();
  const isHydrated = useIsHydrated();
  const {
    hasCompletedOnboarding,
    track: storeTrack,
    nodes: storeNodes,
    questionsByNode: storeQuestionsByNode,
    resetRoadmap,
  } = useLearnState();

  const [mobilePane, setMobilePane] = useState<"chat" | "code" | "tree">("chat");
  const [showSandboxDesktop, setShowSandboxDesktop] = useState(true);
  const [showGuide, setShowGuide] = useState(true);
  const chatPaneRef = useRef<SocraticChatPaneHandle>(null);

  if (!isHydrated) {
    return (
      <div className="flex min-h-[calc(100dvh-var(--nav-h)-4rem)] items-center justify-center px-4 py-12">
        <p className="text-sm text-ink-muted">正在加载学习工作台…</p>
      </div>
    );
  }

  // 未生成路线时给出明确的引导卡片，点击跳转到 /setup 定制路线，避免与 /setup 页面重复
  if (!hasCompletedOnboarding) {
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-var(--nav-h)-4rem)] w-full max-w-2xl items-center justify-center px-4 py-12 sm:px-6">
        <section
          aria-labelledby="workbench-setup-prompt"
          className="matu-enter matu-glass-strong w-full rounded-panel border border-line/90 p-7 text-center shadow-elevated sm:p-10"
        >
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl border border-brand-line bg-brand-soft text-brand-ink">
            <Compass aria-hidden="true" className="size-6" />
          </div>
          <h1
            id="workbench-setup-prompt"
            className="mt-4 font-display text-xl font-bold tracking-tight text-ink sm:text-2xl"
          >
            请先定制你的学习路线
          </h1>
          <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-ink-muted sm:text-[15px]">
            当前尚未生成专属学习路线。先选择目标领域并完成 3 题快速摸底，AI 会为你编排核心知识树，随后即可回到这里开始对话与代码实操。
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/setup"
              prefetch={false}
              className={buttonClass({ variant: "primary", size: "md" })}
            >
              去定制学习路线
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <Link
              href="/"
              prefetch={false}
              className={buttonClass({ variant: "secondary", size: "md" })}
            >
              返回首页
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const activeTrack = storeTrack?.title ? storeTrack : fallbackTrack;
  const activeNodes = storeNodes.length > 0 ? storeNodes : fallbackNodes;
  const activeQuestionsByNode =
    Object.keys(storeQuestionsByNode).length > 0 ? storeQuestionsByNode : fallbackQuestionsByNode;

  const handleSendCodeToTutor = (payload: SendCodeToTutorPayload) => {
    setMobilePane("chat");
    chatPaneRef.current?.receiveCodePayload(payload);
  };

  return (
    <div className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)] px-3 pt-4 pb-12 sm:px-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:p-0 xl:h-[calc(100dvh-var(--nav-h))] xl:min-h-[540px] xl:grid-cols-[16.5rem_minmax(0,1fr)] 2xl:grid-cols-[17.5rem_minmax(0,1fr)]">
      <header className="mb-4 flex w-full flex-wrap items-center justify-between gap-2.5 lg:col-start-2 lg:row-start-1 lg:mb-0 lg:px-5 lg:pt-3.5 lg:pb-2.5 xl:px-6 xl:pt-4 xl:pb-3">
        <h1 className="font-display text-lg font-bold tracking-tight text-ink sm:text-xl xl:text-2xl">
          学习工作台
        </h1>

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

          <button
            type="button"
            onClick={() => {
              resetRoadmap();
              router.push("/setup");
            }}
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
          <div className="matu-enter matu-glass-soft hidden w-full items-center justify-between gap-3 rounded-control border border-line/85 px-3 py-1.5 text-xs text-ink-muted sm:flex">
            <span>切节点 → 在代码台实操或直接作答 → 按导师反问点亮三维证据</span>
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
            ? "grid-cols-1 xl:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] xl:grid-rows-1"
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
            wide={!showSandboxDesktop}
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
