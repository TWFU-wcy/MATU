"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, BookOpen, ChevronDown, RotateCcw } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { buttonClass } from "@/components/ui/Button";
import { EvidenceTriad } from "@/components/ui/EvidenceTriad";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { StatusIcon } from "@/components/ui/StatusBadge";
import { useLearnState } from "@/lib/state/hooks";
import { nodeStatus } from "@/lib/status-presentation";
import type { PublicCourseNode } from "@/lib/types";
import { cn } from "@/lib/utils";

const ASSISTANCE_LABEL: Record<number, string> = {
  1: "概念轻提示",
  2: "思路引导",
  3: "完整核心解析",
};

export function KnowledgeTreePane({
  onNodeSelected,
  onRequestResetRoadmap,
  trackTitle,
  nodes,
}: {
  onNodeSelected: () => void;
  onRequestResetRoadmap?: () => void;
  trackTitle: string;
  nodes: PublicCourseNode[];
}) {
  const { activeNodeCode, activeRequest, nodeProgress, selectNode } = useLearnState();
  const [error, setError] = useState("");
  const activeNode = nodes.find((node) => node.code === activeNodeCode);
  const progress = nodeProgress[activeNodeCode];

  if (!activeNode || !progress) return null;

  const currentUnlockableNode =
    nodes.find((n) => {
      const s = nodeProgress[n.code]?.status;
      return s === "learning" || s === "stuck";
    }) ?? activeNode;

  const handleSelect = (code: string) => {
    const result = code === activeNodeCode ? { ok: true } : selectNode(code);
    setError(result.error ?? "");
    if (result.ok) onNodeSelected();
  };

  return (
    <aside
      aria-label="课程导航和进度"
      className="slim-scroll matu-glass-strong flex flex-col overflow-hidden rounded-panel border border-line/90 xl:h-full xl:rounded-none xl:border-0 xl:bg-transparent xl:backdrop-blur-none"
    >
      <Link
        href="/setup"
        prefetch={false}
        title={trackTitle}
        className="flex min-h-12 shrink-0 items-center gap-2 border-b border-line px-5 py-3 text-sm font-semibold text-ink transition-colors hover:text-brand-ink xl:min-h-14"
      >
        <BookOpen aria-hidden="true" className="size-4 shrink-0 text-brand-ink" />
        <span className="min-w-0 flex-1 line-clamp-2 break-words leading-snug">{trackTitle}</span>
        <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0 text-ink-muted" />
      </Link>

      <div className="slim-scroll min-h-0 flex-1 overflow-y-auto">
        <section className="border-b border-line px-5 py-4">
          <div className="text-xs font-medium text-ink-muted">当前节点</div>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="font-mono text-xs font-medium text-brand-ink">{activeNode.code}</span>
            <h2 className="text-lg font-semibold tracking-tight text-ink">{activeNode.title}</h2>
          </div>

          <div className="mt-4 flex items-baseline justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-ink">掌握证据</h3>
              <p className="text-[11px] text-ink-subtle">概念 30 · 边界 30 · 应用 40</p>
            </div>
            <span
              key={`${activeNode.code}-${progress.masteryScore}`}
              className={cn(
                "num font-mono text-lg font-semibold text-ink",
                progress.status === "mastered" && "matu-pop text-success"
              )}
            >
              {progress.masteryScore}
              <span className="ml-1 text-xs font-normal text-ink-muted">/ 100</span>
            </span>
          </div>
          <ProgressBar
            value={progress.masteryScore}
            label="节点掌握分"
            tone={progress.status === "mastered" ? "success" : "brand"}
            className="mt-2"
          />
          <EvidenceTriad
            className="mt-4"
            values={{
              concept: progress.conceptPassed,
              boundary: progress.boundaryPassed,
              application: progress.applicationPassed,
            }}
          />
          {progress.assistanceLevel > 0 && (
            <p className="mt-3 text-xs text-ink-muted">
              本节曾使用：{ASSISTANCE_LABEL[progress.assistanceLevel] ?? "提示引导"}
            </p>
          )}
          {progress.needsIndependentCheck && (
            <p className="mt-3 border-t border-line pt-2.5 text-xs leading-relaxed text-warning">
              曾查看过核心解析，需独立完成一道变式题才能点亮掌握认证。
            </p>
          )}
        </section>

        {error && (
          <Alert
            className="mx-4 mt-3"
            tone="warning"
            role="alert"
            actions={
              <button
                type="button"
                onClick={() => {
                  setError("");
                  if (currentUnlockableNode.code !== activeNodeCode) {
                    selectNode(currentUnlockableNode.code);
                  }
                  onNodeSelected();
                }}
                className="text-xs font-semibold text-brand-ink hover:underline"
              >
                回到当前节点
              </button>
            }
          >
            {error}
          </Alert>
        )}

        <details open className="matu-details group pb-3">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-5 py-3 text-sm font-medium text-ink outline-offset-[-3px] transition-colors hover:text-brand-ink [&::-webkit-details-marker]:hidden">
            <span>章节目录</span>
            <ChevronDown
              aria-hidden="true"
              className="size-4 text-ink-muted transition-transform duration-200 group-open:rotate-180"
            />
          </summary>
          <ul className="space-y-0.5 px-2">
            {nodes.map((node) => {
              const status = nodeProgress[node.code]?.status ?? "locked";
              const isCurrent = node.code === activeNodeCode;
              const isLocked = status === "locked";
              const isStuck = status === "stuck";
              return (
                <li key={node.code}>
                  <button
                    type="button"
                    title={`${node.code} ${node.title}`}
                    aria-current={isCurrent ? "step" : undefined}
                    aria-disabled={isLocked}
                    disabled={Boolean(activeRequest)}
                    onClick={() => handleSelect(node.code)}
                    className={cn(
                      "flex min-h-10 w-full items-start gap-2 rounded-control px-3 py-2 text-left text-sm outline-offset-[-3px] transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60",
                      isCurrent
                        ? "bg-brand-soft font-semibold text-brand-ink"
                        : isLocked
                          ? "text-ink-subtle hover:bg-surface-muted/60"
                          : isStuck
                            ? "text-danger hover:bg-danger-soft/45"
                            : "text-ink-muted hover:bg-surface-muted"
                    )}
                  >
                    <StatusIcon
                      status={status}
                      className={cn(
                        "mt-0.5 size-3.5",
                        status === "mastered"
                          ? "text-success"
                          : isStuck
                            ? "text-danger"
                            : isCurrent
                              ? "text-brand-ink"
                              : "text-ink-subtle"
                      )}
                    />
                    <span className="shrink-0 pt-0.5 font-mono text-xs">{node.code}</span>
                    <span className="min-w-0 flex-1 break-words leading-snug">{node.title}</span>
                    {status !== "learning" && (
                      <span
                        className={cn(
                          "shrink-0 pt-0.5 text-[11px] font-medium",
                          status === "mastered"
                            ? "text-success"
                            : isStuck
                              ? "text-danger"
                              : "text-ink-subtle"
                        )}
                      >
                        {nodeStatus(status).short}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </details>
      </div>

      {onRequestResetRoadmap && (
        <div className="shrink-0 border-t border-line px-4 py-3">
          <button
            type="button"
            disabled={Boolean(activeRequest)}
            onClick={onRequestResetRoadmap}
            className={buttonClass({
              variant: "ghost",
              size: "sm",
              className: "min-h-10 w-full justify-start text-ink-muted hover:text-danger",
            })}
          >
            <RotateCcw aria-hidden="true" className="size-3.5" />
            重新定制学习路线
          </button>
        </div>
      )}
    </aside>
  );
}
