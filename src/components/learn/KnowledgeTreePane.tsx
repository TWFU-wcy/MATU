"use client";

import { AlertTriangle, CheckCircle2, CircleDot, Lock, ShieldCheck } from "lucide-react";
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
    <aside className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
      <div>
        <h2 className="text-base font-bold text-slate-900">SQL 课程路线图与掌握度</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          需依次通过前置依赖才解锁；掌握（mastered）与提示依赖分开记录。
        </p>
      </div>

      {/* 当前节点 30/30/40 证据面板 */}
      {activeNode && activeProg && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">
              当前目标：{activeNode.code} {activeNode.title}
            </span>
            <span className="font-mono text-xs font-bold text-slate-900">{activeProg.masteryScore} / 100</span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${activeProg.masteryScore}%` }}
            />
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-[11px]">
            <EvidenceBadge label="概念 30" passed={activeProg.conceptPassed} />
            <EvidenceBadge label="边界 30" passed={activeProg.boundaryPassed} />
            <EvidenceBadge label="应用 40" passed={activeProg.applicationPassed} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-600">
            <span>历史最大提示层级：Tier {activeProg.assistanceLevel}</span>
            {activeProg.needsIndependentCheck && (
              <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-800">
                <AlertTriangle className="h-3 w-3" />
                需独立换题复测
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 border-t border-slate-200 pt-2">
            方言备注：{activeNode.dialectNotes}
          </p>
        </div>
      )}

      {/* 8 节点列表 */}
      <div className="space-y-2">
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
                "w-full rounded-xl border p-3 text-left transition-all",
                isCurrent
                  ? "border-slate-900 bg-slate-900 text-white"
                  : isLocked
                    ? "border-slate-200 bg-slate-50 text-slate-400 hover:border-rose-200"
                    : "border-slate-200 bg-white text-slate-800 hover:border-slate-400"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {prog?.status === "mastered" ? (
                    <CheckCircle2 className={cn("h-4 w-4", isCurrent ? "text-emerald-400" : "text-emerald-600")} />
                  ) : prog?.status === "stuck" ? (
                    <AlertTriangle className={cn("h-4 w-4", isCurrent ? "text-rose-300" : "text-rose-600")} />
                  ) : prog?.status === "learning" ? (
                    <CircleDot className={cn("h-4 w-4", isCurrent ? "text-sky-300" : "text-sky-600")} />
                  ) : (
                    <Lock className="h-4 w-4" />
                  )}
                  <span className="font-mono text-xs font-semibold">{node.code}</span>
                  <span className="text-sm font-medium">{node.title}</span>
                </div>
                <span className={cn("text-xs", isCurrent ? "text-slate-300" : "text-slate-500")}>
                  {prog?.masteryScore ?? 0}%
                </span>
              </div>
              <div className={cn("mt-1 flex items-center justify-between text-[11px]", isCurrent ? "text-slate-300" : "text-slate-500")}>
                <span>前置：{node.prerequisites.length ? node.prerequisites.join(", ") : "无"}</span>
                <span>
                  {prog?.status === "mastered"
                    ? "已掌握"
                    : prog?.status === "stuck"
                      ? "stuck（暴露误区）"
                      : prog?.status === "learning"
                        ? "learning"
                        : "locked（点击测试拦截）"}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex items-start gap-2 rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-500">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-600" />
        <span>节点点亮仅在服务端完成结算事务后刷新，流式文字生成过程中不会提前改变状态。</span>
      </div>
    </aside>
  );
}

function EvidenceBadge({ label, passed }: { label: string; passed: boolean }) {
  return (
    <div
      className={cn(
        "rounded-md border px-2 py-1 text-center font-medium",
        passed
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-slate-200 bg-white text-slate-500"
      )}
    >
      {label} {passed ? "✓" : "○"}
    </div>
  );
}
