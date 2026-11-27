"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, BookOpen, ChevronDown } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { EvidenceTriad } from "@/components/ui/EvidenceTriad";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useLearnState } from "@/lib/state/hooks";
import { nodeStatus } from "@/lib/status-presentation";
import type { PublicCourseNode } from "@/lib/types";
import { cn } from "@/lib/utils";

export function KnowledgeTreePane({
  onNodeSelected,
  trackTitle,
  nodes,
}: {
  onNodeSelected: () => void;
  trackTitle: string;
  nodes: PublicCourseNode[];
}) {
  const { activeNodeCode, activeRequest, nodeProgress, selectNode } = useLearnState();
  const [error, setError] = useState("");
  const activeNode = nodes.find((node) => node.code === activeNodeCode);
  const progress = nodeProgress[activeNodeCode];

  if (!activeNode || !progress) return null;

  const handleSelect = (code: string) => {
    const result = code === activeNodeCode ? { ok: true } : selectNode(code);
    setError(result.error ?? "");
    if (result.ok) onNodeSelected();
  };

  return (
    <aside aria-label="课程导航和进度" className="slim-scroll matu-glass-strong overflow-hidden rounded-panel border border-line/90 lg:h-full lg:overflow-y-auto lg:rounded-none lg:border-0 lg:bg-transparent lg:backdrop-blur-none">
      <Link
        href="/setup"
        prefetch={false}
        title={trackTitle}
        className="flex min-h-12 items-center gap-2 border-b border-line px-5 py-3 text-sm font-semibold text-ink transition-colors hover:text-brand-ink lg:min-h-14"
      >
        <BookOpen aria-hidden="true" className="size-4 shrink-0 text-brand-ink" />
        <span className="min-w-0 flex-1 line-clamp-2 break-words leading-snug">{trackTitle}</span>
        <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0 text-ink-muted" />
      </Link>
      <section className="border-b border-line px-5 py-4">
        <div className="text-xs font-medium text-ink-muted">当前节点</div>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="font-mono text-xs font-medium text-brand-ink">{activeNode.code}</span>
          <h2 className="text-lg font-semibold tracking-tight text-ink">{activeNode.title}</h2>
        </div>

        <div className="mt-4 flex items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold text-ink">掌握证据</h3>
          <span
            key={`${activeNode.code}-${progress.masteryScore}`}
            className={cn("num font-mono text-lg font-semibold text-ink", progress.status === "mastered" && "matu-pop text-success")}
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
          <p className="mt-3 text-xs text-ink-muted">历史最高提示级别 Tier {progress.assistanceLevel}</p>
        )}
        {progress.needsIndependentCheck && (
          <p className="mt-4 border-t border-line pt-3 text-sm text-warning">需要独立通过变式题</p>
        )}
      </section>

      {error && (
        <Alert className="mx-4 mt-3" tone="warning" role="alert">
          {error}
        </Alert>
      )}

      <details open className="matu-details group pb-3">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-5 py-3 text-sm font-medium text-ink outline-offset-[-3px] transition-colors hover:text-brand-ink [&::-webkit-details-marker]:hidden">
          <span>章节目录</span>
          <ChevronDown aria-hidden="true" className="size-4 text-ink-muted transition-transform duration-200 group-open:rotate-180" />
        </summary>
        <ul className="space-y-0.5 px-2">
          {nodes.map((node) => {
            const status = nodeProgress[node.code]?.status ?? "locked";
            const isCurrent = node.code === activeNodeCode;
            return (
              <li key={node.code}>
                <button
                  type="button"
                  title={`${node.code} ${node.title}`}
                  aria-current={isCurrent ? "step" : undefined}
                  disabled={Boolean(activeRequest)}
                  onClick={() => handleSelect(node.code)}
                  className={cn(
                    "flex min-h-10 w-full items-start gap-2.5 rounded-control px-3 py-2 text-left text-sm outline-offset-[-3px] transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60",
                    isCurrent ? "bg-brand-soft font-semibold text-brand-ink" : "text-ink-muted hover:bg-surface-muted"
                  )}
                >
                  <span className="shrink-0 pt-0.5 font-mono text-xs">{node.code}</span>
                  <span className="min-w-0 flex-1 line-clamp-2 break-words leading-snug">
                    {node.title}
                  </span>
                  {status !== "learning" && (
                    <span className={cn("shrink-0 pt-0.5 text-xs", status === "mastered" && "text-success")}>
                      {nodeStatus(status).short}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </details>
    </aside>
  );
}
