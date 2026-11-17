"use client";

import Link from "next/link";
import { AlertTriangle, CheckCircle2, CircleDot, ExternalLink, Lock, ShieldCheck } from "lucide-react";
import { SQL_CURRICULUM_NODES } from "@/lib/mock-curriculum";
import { useMockState } from "@/lib/mock-state";
import { cn } from "@/lib/utils";

export function KnowledgeTreePane({ onError }: { onError: (msg: string) => void }) {
  const { nodeProgress, activeNodeCode, selectNode } = useMockState();
  const activeNode = SQL_CURRICULUM_NODES.find((n) => n.code === activeNodeCode);
  const activeProg = nodeProgress[activeNodeCode];

  const handleSelect = (code: string) => {
    const res = selectNode(code);
    if (!res.ok && res.error) {
      onError(res.error);
    } else {
      onError("");
    }
  };

  return (
    <aside className="flex h-full min-h-[580px] flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">SQL 知识树与掌握证据</h2>
          <p className="mt-0.5 text-[11px] text-slate-500">
            mastered 与提示依赖独立记录
          </p>
        </div>
        <Link
          href="/courses"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        >
          <span>DAG 全景</span>
          <ExternalLink className="h-3 w-3" />
        </Link>
      </div>

      {/* Active Node Mastery Summary */}
      {activeNode && activeProg && (
        <div className="shrink-0 border-b border-slate-100 bg-slate-50/60 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-blue-600 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                {activeNode.code}
              </span>
              <span className="text-xs font-bold text-slate-900">{activeNode.title}</span>
            </div>
            <span className="font-mono text-xs font-extrabold text-blue-700">
              {activeProg.masteryScore} / 100
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all duration-300"
              style={{ width: `${activeProg.masteryScore}%` }}
            />
          </div>

          <div className="grid grid-cols-3 gap-2 text-[11px]">
            <EvidenceBadge label="概念 30" passed={activeProg.conceptPassed} />
            <EvidenceBadge label="边界 30" passed={activeProg.boundaryPassed} />
            <EvidenceBadge label="应用 40" passed={activeProg.applicationPassed} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
            <span>历史最大提示：Tier {activeProg.assistanceLevel}</span>
            {activeProg.needsIndependentCheck && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                <AlertTriangle className="h-3 w-3" />
                需独立复测
              </span>
            )}
          </div>

          <p className="rounded-xl border border-slate-200/70 bg-white px-3 py-2 text-[11px] leading-relaxed text-slate-500">
            <strong className="text-slate-700">方言备注：</strong>
            {activeNode.dialectNotes}
          </p>
        </div>
      )}

      {/* 8 Nodes List */}
      <div className="slim-scroll flex-1 space-y-2 overflow-y-auto p-4">
        {SQL_CURRICULUM_NODES.map((node) => {
          const prog = nodeProgress[node.code];
          const isCurrent = node.code === activeNodeCode;
          const isLocked = prog?.status === "locked";

          return (
            <button
              key={node.code}
              type="button"
              onClick={() => handleSelect(node.code)}
              className={cn(
                "w-full rounded-2xl border p-3 text-left transition-all",
                isCurrent
                  ? "border-blue-600 bg-blue-50/70 shadow-2xs ring-1 ring-blue-600/20"
                  : isLocked
                    ? "border-slate-200/80 bg-slate-50/70 text-slate-400 hover:border-rose-200"
                    : "border-slate-200 bg-white text-slate-800 hover:border-blue-300"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {prog?.status === "mastered" ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : prog?.status === "stuck" ? (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                  ) : prog?.status === "learning" ? (
                    <CircleDot className="h-4 w-4 shrink-0 text-blue-600" />
                  ) : (
                    <Lock className="h-4 w-4 shrink-0 text-slate-400" />
                  )}
                  <span
                    className={cn(
                      "rounded px-1.5 py-0.5 font-mono text-[11px] font-bold",
                      isCurrent ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700"
                    )}
                  >
                    {node.code}
                  </span>
                  <span className={cn("text-xs font-semibold", isLocked ? "text-slate-500" : "text-slate-900")}>
                    {node.title}
                  </span>
                </div>
                <span className="font-mono text-xs font-bold text-slate-600">
                  {prog?.masteryScore ?? 0}%
                </span>
              </div>

              <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                <span>前置：{node.prerequisites.length ? node.prerequisites.join(" + ") : "无"}</span>
                <span>
                  {prog?.status === "mastered"
                    ? "已掌握"
                    : prog?.status === "stuck"
                      ? "stuck（暴露误区）"
                      : prog?.status === "learning"
                        ? "learning"
                        : "locked（点击测拦截）"}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer Note */}
      <div className="flex shrink-0 items-start gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-[11px] text-slate-500">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
        <span>流式草稿阶段不点亮节点，结算事务确认后同步刷新进度。</span>
      </div>
    </aside>
  );
}

function EvidenceBadge({ label, passed }: { label: string; passed: boolean }) {
  return (
    <div
      className={cn(
        "rounded-lg border px-2 py-1.5 text-center font-semibold",
        passed
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-slate-200 bg-white text-slate-500"
      )}
    >
      {label} {passed ? "✓" : "○"}
    </div>
  );
}
