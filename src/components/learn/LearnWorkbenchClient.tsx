"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Compass, X } from "lucide-react";
import type { SendCodeToTutorPayload } from "@/components/learn/CodeSandboxPanel";
import { KnowledgeTreePane } from "@/components/learn/KnowledgeTreePane";
import {
  SocraticChatPane,
  type SocraticChatPaneHandle,
} from "@/components/learn/SocraticChatPane";

const CodeSandboxPanel = dynamic(
  () => import("@/components/learn/CodeSandboxPanel").then((mod) => mod.CodeSandboxPanel),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[18rem] items-center justify-center bg-transparent text-sm text-ink-muted">
        <T zh="正在准备代码运行沙盒…" en="Preparing the code sandbox…" />
      </div>
    ),
  }
);
import { T } from "@/components/ui/T";
import { buttonClass } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Tabs } from "@/components/ui/Tabs";
import type { PublicCourseTrackMeta } from "@/lib/curriculum-server";
import { localizeQuestion } from "@/lib/curriculum-en";
import { useLocale, useT } from "@/lib/i18n/locale";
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
  const locale = useLocale();
  const en = locale === "en";
  const t = useT();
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
        window.requestAnimationFrame(() => document.getElementById("lg-drawer-trigger")?.focus());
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
    return <div className="min-h-[calc(100dvh-var(--nav-h)-4rem)]" aria-hidden="true" />;
  }

  // 未生成路线时给出居中引导卡（交由 PageTransition 统一入场，避免二次动画叠加闪烁）
  if (!hasCompletedOnboarding) {
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-var(--nav-h)-4rem)] w-full max-w-2xl items-center justify-center px-4 py-12 sm:px-6">
        <section
          aria-labelledby="workbench-setup-prompt"
          className="matu-glass-strong w-full rounded-panel border border-line/90 p-7 text-center shadow-elevated sm:p-10"
        >
          <h1
            id="workbench-setup-prompt"
            className="inline-flex items-center justify-center gap-2.5 font-display text-xl font-bold tracking-tight text-ink sm:text-2xl"
          >
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-control border border-brand-line bg-brand-soft text-brand-ink">
              <Compass aria-hidden="true" className="size-4.5" />
            </span>
            <span>
              <T zh="请先定制你的学习路线" en="Customize your learning path first" />
            </span>
          </h1>
          <p className="mx-auto mt-3.5 max-w-md text-sm leading-relaxed text-ink-muted sm:text-base">
            <T
              zh="当前尚未生成专属学习路线。先选择目标领域并完成 3 题快速摸底，AI 会为你编排核心知识树，随后即可回到这里开始对话与代码实操。"
              en="No learning path yet. Pick a domain and finish a 3-question placement check; AI will build your knowledge tree, then you can come back to chat and run code here."
            />
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/setup"
              prefetch={false}
              className={buttonClass({ variant: "primary", size: "md" })}
            >
              <T zh="去定制学习路线" en="Customize my path" />
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <Link
              href="/"
              prefetch={false}
              className={buttonClass({ variant: "secondary", size: "md" })}
            >
              <T zh="返回首页" en="Back to home" />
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
    localizeQuestion(currentQuestions[activeQuestionIndex] ?? currentQuestions[0] ?? { questionId: "", checkType: "concept", promptToStudent: "" }, en).promptToStudent;

  const handleSendCodeToTutor = (payload: SendCodeToTutorPayload) => {
    setMobilePane("chat");
    chatPaneRef.current?.receiveCodePayload(payload);
  };

  return (
    <div className="flex h-[calc(100dvh-var(--nav-h-mobile))] w-full min-w-0 flex-col overflow-hidden px-2 pt-2 pb-2 sm:px-3 md:h-[calc(100dvh-var(--nav-h))] xl:grid xl:h-[calc(100dvh-var(--nav-h))] xl:min-h-[540px] xl:grid-cols-[15.5rem_minmax(0,1fr)] xl:grid-rows-[auto_minmax(0,1fr)] xl:gap-2 2xl:grid-cols-[17rem_minmax(0,1fr)]">
      <Dialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title={t("重新定制学习路线？", "Restart your learning path?")}
        description={t(
          "确认后将清空当前路线进度与本节对话，并跳转至 /setup 重新选领域与摸底；你的剩余免费体验轮次和自备 Key 设置不受影响。",
          "This clears your current path progress and conversation, then opens /setup to pick a domain and take the placement check again. Your remaining trial turns and own API key are kept."
        )}
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className={buttonClass({ variant: "secondary", size: "md" })}
            >
              <T zh="继续当前学习" en="Keep learning" />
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
              <T zh="清空并重新定制" en="Clear and restart" />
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

      <h1 className="sr-only">
        <T zh="学习工作台" en="Learning workbench" />
      </h1>

      {/* 移动端视图切换与可关闭体验提示条（桌面端关闭提示后整行释放给工作台高度） */}
      <header
        className={cn(
          "mb-2 flex w-full shrink-0 flex-wrap items-center justify-between gap-2 xl:col-span-2 xl:row-start-1 xl:mb-0",
          guideDismissed && "lg:hidden"
        )}
      >
        <Tabs
          label={t("工作台视图", "Workbench view")}
          size="md"
          className="w-full lg:hidden"
          value={mobilePane}
          onChange={(next) => setMobilePane(next as "chat" | "code" | "tree")}
          items={[
            { value: "chat", label: <T zh="答题" en="Chat" /> },
            { value: "code", label: <T zh="代码台" en="Code" /> },
            { value: "tree", label: <T zh="进度" en="Progress" /> },
          ]}
        />

        {!guideDismissed && (
          <div className="matu-enter matu-glass-soft flex w-full items-center justify-between gap-2 rounded-control border border-line/85 px-3 py-1 text-[11px] text-ink-muted sm:text-xs">
            <span className="truncate">
              <T
                zh="切节点 → 在代码台实操或直接作答 → 按导师追问点亮三维证据"
                en="Switch node → practice in the code pane or answer directly → follow the tutor to light up all three evidence checks"
              />
            </span>
            <button
              type="button"
              onClick={dismissGuide}
              aria-label={t("关闭体验提示", "Dismiss tip")}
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
            ? "fixed top-[var(--nav-h)] bottom-2 left-2 z-50 block w-72 shadow-modal lg:block xl:static xl:z-auto xl:w-auto xl:shadow-none"
            : mobilePane === "tree"
              ? "flex min-h-0 flex-1 flex-col lg:hidden xl:col-start-1 xl:row-start-2 xl:flex"
              : "hidden xl:col-start-1 xl:row-start-2 xl:flex"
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

      {/* 主区：对话 + 代码台合并为一块悬浮面板，桌面端以分割线区隔 */}
      <div
        className={cn(
          "matu-glass-strong grid min-h-0 min-w-0 flex-1 overflow-hidden rounded-2xl border border-line/90 shadow-card xl:col-start-2 xl:row-start-2",
          // 移动端切到「进度」时主面板内容全部隐藏，若仍占据 flex-1 会在底部留下大片空白卡片
          mobilePane === "tree" && "max-lg:hidden",
          showSandboxDesktop
            ? "grid-cols-1 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:grid-rows-1 lg:divide-x-2 lg:divide-line"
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
            showSandboxDesktop={showSandboxDesktop}
            onToggleSandboxDesktop={() => setShowSandboxDesktop((prev) => !prev)}
            lgDrawerOpen={lgDrawerOpen}
            onToggleLgDrawer={() => setLgDrawerOpen((prev) => !prev)}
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
