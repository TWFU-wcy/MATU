"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { EvidenceTriad } from "@/components/ui/EvidenceTriad";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { SQL_CURRICULUM_NODES } from "@/lib/mock-curriculum";
import { useMockState } from "@/lib/mock-state";
import { nodeStatus } from "@/lib/status-presentation";
import { cn } from "@/lib/utils";

export function KnowledgeTreePane({ onNodeSelected }: { onNodeSelected: () => void }) {
  const { activeNodeCode, activeRequest, nodeProgress, selectNode } = useMockState();
  const [error, setError] = useState("");
  const activeNode = SQL_CURRICULUM_NODES.find((node) => node.code === activeNodeCode);
  const progress = nodeProgress[activeNodeCode];

  if (!activeNode || !progress) return null;

  const handleSelect = (code: string) => {
    const result = code === activeNodeCode ? { ok: true } : selectNode(code);
    setError(result.error ?? "");
    if (result.ok) onNodeSelected();
  };

  return (
    <aside aria-label="课程进度" className="slim-scroll space-y-5 lg:max-h-full lg:overflow-y-auto">
      <section className="rounded-panel border border-line bg-surface px-5 py-5 shadow-card">
        <div className="text-xs font-medium text-ink-muted">当前节点</div>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="font-mono text-xs font-medium text-brand-ink">{activeNode.code}</span>
          <h2 className="text-lg font-semibold tracking-tight text-ink">{activeNode.title}</h2>
        </div>

        <div className="mt-6 flex items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold text-ink">掌握证据</h3>
          <span className="num font-mono text-lg font-semibold text-ink">
            {progress.masteryScore}<span className="ml-1 text-xs font-normal text-ink-muted">/ 100</span>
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
          <p className="mt-3 text-xs text-ink-muted">历史最高提示级别 {progress.assistanceLevel}</p>
        )}
        {progress.needsIndependentCheck && (
          <p className="mt-4 border-t border-line pt-3 text-sm text-warning">需要独立通过变式题</p>
        )}
      </section>

      <details className="group rounded-panel border border-line bg-surface">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-panel px-5 py-3 text-sm font-medium text-ink hover:text-brand-ink [&::-webkit-details-marker]:hidden">
          章节目录
          <ChevronDown aria-hidden="true" className="size-4 text-ink-muted transition-transform group-open:rotate-180" />
        </summary>
        <ul className="divide-y divide-line border-t border-line">
          {SQL_CURRICULUM_NODES.map((node) => {
            const status = nodeProgress[node.code]?.status ?? "locked";
            const isCurrent = node.code === activeNodeCode;
            return (
              <li key={node.code}>
                <button
                  type="button"
                  aria-current={isCurrent ? "step" : undefined}
                  disabled={Boolean(activeRequest)}
                  onClick={() => handleSelect(node.code)}
                  className={cn(
                    "flex min-h-11 w-full items-center gap-2.5 px-4 py-2 text-left text-sm outline-offset-[-3px]",
                    isCurrent ? "bg-brand-soft font-semibold text-brand-ink" : "text-ink-muted hover:bg-surface-muted"
                  )}
                >
                  <span className="shrink-0 font-mono text-xs">{node.code}</span>
                  <span className="flex-1">{node.title}</span>
                  {status !== "learning" && (
                    <span className={cn("shrink-0 text-xs", status === "mastered" && "text-success")}>{nodeStatus(status).short}</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        {error && <Alert className="m-3" tone="warning" role="alert">{error}</Alert>}
        <Link href="/courses" className="flex items-center gap-1.5 border-t border-line px-5 py-3 text-sm font-medium text-brand-ink hover:underline">
          查看课程路线
          <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </Link>
      </details>
    </aside>
  );
}
