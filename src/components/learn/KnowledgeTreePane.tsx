"use client";

import Link from "next/link";
import { AlertTriangle, ExternalLink, ShieldCheck } from "lucide-react";
import { EvidenceTriad } from "@/components/ui/EvidenceTriad";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { StatusIcon } from "@/components/ui/StatusBadge";
import { SQL_CURRICULUM_NODES } from "@/lib/mock-curriculum";
import { useMockState } from "@/lib/mock-state";
import { nodeStatus } from "@/lib/status-presentation";
import { cn } from "@/lib/utils";

export function KnowledgeTreePane({ onError }: { onError: (msg: string) => void }) {
  const { nodeProgress, activeNodeCode, selectNode } = useMockState();
  const activeNode = SQL_CURRICULUM_NODES.find((n) => n.code === activeNodeCode);
  const activeProg = nodeProgress[activeNodeCode];

  const handleSelect = (code: string) => {
    const res = selectNode(code);
    onError(res.ok ? "" : res.error ?? "");
  };

  return (
    <aside className="flex h-full min-h-[520px] flex-col overflow-hidden rounded-card border border-line bg-surface">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-[13px] font-semibold text-ink">SQL 知识树与掌握证据</h2>
          <p className="mt-0.5 text-[12px] text-ink-subtle">mastered 与提示依赖独立记录</p>
        </div>
        <Link
          href="/courses"
          className="inline-flex shrink-0 items-center gap-1 rounded-control border border-line px-2 py-1 text-[12px] font-medium text-ink-muted transition-colors duration-150 hover:border-line-strong hover:text-ink"
        >
          <span>DAG 全景</span>
          <ExternalLink aria-hidden="true" className="h-3 w-3" />
        </Link>
      </div>

      {activeNode && activeProg && (
        <div className="shrink-0 space-y-3 border-b border-line bg-surface-muted/60 px-4 py-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <span className="rounded-chip bg-brand px-1.5 py-0.5 font-mono text-[12px] font-semibold text-on-brand">
                {activeNode.code}
              </span>
              <span className="truncate text-[13px] font-medium text-ink">{activeNode.title}</span>
            </div>
            <span className="num shrink-0 font-mono text-[13px] font-semibold text-ink">
              {activeProg.masteryScore}
              <span className="text-[12px] font-normal text-ink-subtle"> / 100</span>
            </span>
          </div>

          <ProgressBar
            value={activeProg.masteryScore}
            label="节点掌握分"
            tone={activeProg.masteryScore >= 100 ? "success" : "brand"}
          />

          <EvidenceTriad
            variant="bar"
            values={{
              concept: activeProg.conceptPassed,
              boundary: activeProg.boundaryPassed,
              application: activeProg.applicationPassed,
            }}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-ink-muted">
            <span className="num">
              历史最大提示：Tier {activeProg.assistanceLevel}
            </span>
            {activeProg.needsIndependentCheck && (
              <span className="inline-flex items-center gap-1 rounded-pill border border-warning-line bg-warning-soft px-2 py-0.5 font-medium text-warning">
                <AlertTriangle aria-hidden="true" className="h-3 w-3" />
                需独立复测
              </span>
            )}
          </div>

          <p className="rounded-control border border-line bg-surface px-2.5 py-2 text-[12px] leading-relaxed text-ink-muted">
            <strong className="font-medium text-ink">方言备注：</strong>
            {activeNode.dialectNotes}
          </p>
        </div>
      )}

      <ul className="slim-scroll flex-1 overflow-y-auto">
        {SQL_CURRICULUM_NODES.map((node) => {
          const prog = nodeProgress[node.code];
          const isCurrent = node.code === activeNodeCode;
          const meta = nodeStatus(prog?.status);
          const isLocked = (prog?.status ?? "locked") === "locked";

          return (
            <li key={node.code}>
              <button
                type="button"
                onClick={() => handleSelect(node.code)}
                aria-current={isCurrent ? "true" : undefined}
                className={cn(
                  "w-full border-b border-line px-4 py-2.5 text-left transition-colors duration-150",
                  isCurrent
                    ? "bg-brand-soft"
                    : "bg-surface hover:bg-surface-muted",
                  isLocked && !isCurrent && "opacity-70"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-2">
                    <StatusIcon
                      status={prog?.status ?? "locked"}
                      className={cn(
                        meta.tone === "success" && "text-success",
                        meta.tone === "danger" && "text-danger",
                        meta.tone === "brand" && "text-brand",
                        meta.tone === "neutral" && "text-ink-subtle"
                      )}
                    />
                    <span
                      className={cn(
                        "rounded-chip px-1.5 py-0.5 font-mono text-[12px] font-semibold",
                        isCurrent ? "bg-brand text-on-brand" : "bg-surface-sunken text-ink-muted"
                      )}
                    >
                      {node.code}
                    </span>
                    <span className="truncate text-[12px] font-medium text-ink">{node.title}</span>
                  </span>
                  <span className="num shrink-0 font-mono text-[12px] text-ink-muted">
                    {prog?.masteryScore ?? 0}%
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 pl-6 text-[12px] text-ink-subtle">
                  <span className="truncate">
                    前置：{node.prerequisites.length ? node.prerequisites.join(" + ") : "无"}
                  </span>
                  <span className="shrink-0">{meta.label}</span>
                </div>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="flex shrink-0 items-start gap-2 border-t border-line bg-surface-muted/70 px-4 py-2.5 text-[12px] text-ink-subtle">
        <ShieldCheck aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
        <span>流式草稿阶段不点亮节点，结算事务确认后同步刷新进度。</span>
      </div>
    </aside>
  );
}