"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Code2, Compass, PanelLeft, X } from "lucide-react";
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
import { Dialog } from "@/components/ui/Dialog";
import { Tabs } from "@/components/ui/Tabs";
import type { PublicCourseTrackMeta } from "@/lib/curriculum-server";
import { useIsHydrated, useLearnState } from "@/lib/state/hooks";
import type { NodeQuestionPrompt, PublicCourseNode } from "@/lib/types";
import { cn } from "@/lib/utils";

const GUIDE_DISMISSED_KEY = "matu.workbench.guide.dismissed.v1";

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
    activeNodeCode,
    activeQuestionIndex,
    track: storeTrack,
    nodes: storeNodes,
    questionsByNode: storeQuestionsByNode,
    nodeProgress,
    selectNode,
    resetRoadmap,
  } = useLearnState();

  const [mobilePane, setMobilePane] = useState<"chat" | "code" | "tree">("chat");
  const [showSandboxDesktop, setShowSandboxDesktop] = useState(true);
  const [lgDrawerOpen, setLgDrawerOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [guideDismissed, setGuideDismissed] = useState(false);
  const chatPaneRef = useRef<SocraticChatPaneHandle>(null);
  const drawerTriggerRef = useRef<HTMLButtonElement>(null);
  const deepLinkedNodeAppliedRef = useRef(false);

  // 水合后经 rAF 读取引导条关闭状态（避免阻塞 effect 同步 setState）
  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      try {
        if (window.localStorage.getItem(GUIDE_DISMISSED_KEY) === "1") {
          setGuideDismissed(true);
        }
      } catch {
        /* 隐私模式忽略 */
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    if (!isHydrated || !hasCompletedOnboarding || deepLinkedNodeAppliedRef.current) return;
    deepLinkedNodeAppliedRef.current = true;
    const rafId = window.requestAnimationFrame(() => {
      try {
        const param = new URLSearchParams(window.location.search).get("node")?.trim();
        if (
          param &&
          param !== activeNodeCode &&
          nodeProgress[param]?.status &&
          nodeProgress[param].status !== "locked"
        ) {
          selectNode(param);
        }
      } catch {
        /* ignore invalid query */
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [activeNodeCode, hasCompletedOnboarding, isHydrated, nodeProgress, selectNode]);

  useEffect(() => {
    if (!lgDrawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setLgDrawerOpen(false);
        window.requestAnimationFrame(() => drawerTriggerRef.current?.focus());
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [lgDrawerOpen]);

  const dismissGuide = () => {
    setGuideDismissed(true);
    try {
      window.localStorage.setItem(GUIDE_DISMISSED_KEY, "1");
    } catch {
      /* 隐私模式忽略 */
    }
  };

  if (!isHydrated) {
    return (
      <div className="flex min-h-[calc(100dvh-var(--nav-h)-4rem)] items-center justify-center px-4 py-12">
        <p className="text-sm text-ink-muted">正在加载学习工作台…</p>
      </div>
    );
  }

  // 未生成路线时给出居中引导卡（图标与标题同行排布，消除 icon-tile-stack）
  if (!hasCompletedOnboarding) {
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-var(--nav-h)-4rem)] w-full max-w-2xl items-center justify-center px-4 py-12 sm:px-6">
        <section
          aria-labelledby="workbench-setup-prompt"
          className="matu-enter matu-glass-strong w-full rounded-panel border border-line/90 p-7 text-center shadow-elevated sm:p-10"
        >
          <h1
            id="workbench-setup-prompt"
            className="inline-flex items-center justify-center gap-2.5 font-display text-xl font-bold tracking-tight text-ink sm:text-2xl"
          >
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-control border border-brand-line bg-brand-soft text-brand-ink">
              <Compass aria-hidden="true" className="size-4.5" />
            </span>
            <span>请先定制你的学习路线</span>
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-muted sm:text-[15px]">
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
  const currentQuestions = activeQuestionsByNode[activeNodeCode] ?? [];
  const currentQuestionPrompt =
    (currentQuestions[activeQuestionIndex] ?? currentQuestions[0])?.promptToStudent ?? "";

  const handleSendCodeToTutor = (payload: SendCodeToTutorPayload) => {
    setMobilePane("chat");
    chatPaneRef.current?.receiveCodePayload(payload);
  };

  return (
    <div className="flex h-[calc(100dvh-var(--nav-h-mobile))] w-full min-w-0 flex-col overflow-hidden px-3 pt-2.5 pb-2.5 sm:px-5 md:h-[calc(100dvh-var(--nav-h))] lg:px-5 lg:pt-3 lg:pb-4 xl:grid xl:h-[calc(100dvh-var(--nav-h))] xl:min-h-[540px] xl:grid-cols-[16.5rem_minmax(0,1fr)] xl:grid-rows-[auto_minmax(0,1fr)] xl:p-0 2xl:grid-cols-[17.5rem_minmax(0,1fr)]">
      <Dialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="重新定制学习路线？"
        description="确认后将清空当前路线进度与本节对话，并跳转至 /setup 重新选领域与摸底；你的剩余免费体验轮次和自备 Key 设置不受影响。"
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className={buttonClass({ variant: "secondary", size: "md" })}
            >
              继续当前学习
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmResetOpen(false);
                resetRoadmap();
                router.push("/setup");
              }}
              className={buttonClass({ variant: "danger", size: "md" })}
            >
              清空并重新定制
            </button>
          </>
        }
      />

      {/* lg (1024-1279px) 左侧目录抽屉遮罩层 */}
      {lgDrawerOpen && (
        <div
          className="fixed inset-0 z-40 hidden bg-ink/30 backdrop-blur-xs lg:block xl:hidden"
          aria-hidden="true"
          onClick={() => setLgDrawerOpen(false)}
        />
      )}

      {/* 紧凑二级头部工具栏 */}
      <header className="mb-2 flex w-full shrink-0 flex-wrap items-center justify-between gap-2 xl:col-start-2 xl:row-start-1 xl:mb-0 xl:px-6 xl:pt-3.5 xl:pb-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <button
            ref={drawerTriggerRef}
            type="button"
            aria-expanded={lgDrawerOpen}
            onClick={() => setLgDrawerOpen((prev) => !prev)}
            className={buttonClass({
              variant: "secondary",
              size: "sm",
              className: "hidden min-h-9 whitespace-nowrap lg:inline-flex xl:hidden",
            })}
          >
            <PanelLeft aria-hidden="true" className="size-3.5" />
            <span>目录 · {activeNodeCode}</span>
          </button>

          <h1 className="truncate font-display text-base font-bold tracking-tight text-ink sm:text-lg xl:text-xl">
            学习工作台
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSandboxDesktop((prev) => !prev)}
            className={buttonClass({
              variant: "secondary",
              size: "sm",
              className: "hidden min-h-9 whitespace-nowrap lg:inline-flex",
            })}
          >
            <Code2 aria-hidden="true" className="size-3.5" />
            {showSandboxDesktop ? "收起代码台" : "展开代码台"}
          </button>

          <Tabs
            label="工作台视图"
            size="md"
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

        {!guideDismissed && (
          <div className="matu-enter matu-glass-soft flex w-full items-center justify-between gap-2 rounded-control border border-line/85 px-3 py-1 text-[11.5px] text-ink-muted sm:text-xs">
            <span className="truncate">切节点 → 在代码台实操或直接作答 → 按导师追问点亮三维证据</span>
            <button
              type="button"
              onClick={dismissGuide}
              aria-label="关闭体验提示"
              className="-mr-1 inline-flex size-6 shrink-0 items-center justify-center rounded text-ink-subtle transition-colors duration-150 hover:bg-surface hover:text-ink"
            >
              <X aria-hidden="true" className="size-3.5" />
            </button>
          </div>
        )}
      </header>

      {/* 左侧知识树：移动端 Tab 切换 / lg 抽屉 / xl+ 常驻左栏 */}
      <div
        className={cn(
          "min-h-0 min-w-0",
          lgDrawerOpen
            ? "fixed top-[var(--nav-h)] bottom-0 left-0 z-50 block w-72 border-r border-line bg-surface shadow-modal lg:block xl:static xl:z-auto xl:w-auto xl:bg-transparent xl:shadow-none"
            : mobilePane === "tree"
              ? "flex-1 overflow-y-auto lg:hidden xl:col-start-1 xl:row-span-2 xl:row-start-1 xl:block xl:overflow-visible xl:border-r xl:border-line/90 xl:bg-surface/85 xl:backdrop-blur-md"
              : "hidden xl:col-start-1 xl:row-span-2 xl:row-start-1 xl:block xl:border-r xl:border-line/90 xl:bg-surface/85 xl:backdrop-blur-md"
        )}
      >
        <KnowledgeTreePane
          trackTitle={activeTrack.title}
          nodes={activeNodes}
          onNodeSelected={() => {
            setMobilePane("chat");
            setLgDrawerOpen(false);
          }}
          onRequestResetRoadmap={() => {
            setLgDrawerOpen(false);
            setConfirmResetOpen(true);
          }}
        />
      </div>

      {/* 主区：对话 + 代码台（lg 与 xl+ 均支持左右并排） */}
      <div
        className={cn(
          "grid min-h-0 min-w-0 flex-1 gap-3 xl:col-start-2 xl:row-start-2 xl:gap-4 xl:px-6 xl:pb-5",
          showSandboxDesktop
            ? "grid-cols-1 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:grid-rows-1"
            : "grid-cols-1"
        )}
      >
        <div
          className={cn(
            "min-h-0 min-w-0",
            mobilePane === "chat" ? "block h-full" : "hidden lg:block"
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
            "min-h-0 min-w-0",
            mobilePane === "code"
              ? "block h-full"
              : showSandboxDesktop
                ? "hidden lg:block"
                : "hidden"
          )}
        >
          <CodeSandboxPanel
            onSendCodeToTutor={handleSendCodeToTutor}
            currentQuestionPrompt={currentQuestionPrompt}
          />
        </div>
      </div>
    </div>
  );
}
