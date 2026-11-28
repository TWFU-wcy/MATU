"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, BookOpen, ChevronDown, RotateCcw } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { T } from "@/components/ui/T";
import { buttonClass } from "@/components/ui/Button";
import { EvidenceTriad } from "@/components/ui/EvidenceTriad";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { StatusIcon } from "@/components/ui/StatusBadge";
import { localizeNodeTitle, localizeTrackTitle } from "@/lib/curriculum-en";
import { useLocale, useT } from "@/lib/i18n/locale";
import { useLearnState } from "@/lib/state/hooks";
import { nodeStatus } from "@/lib/status-presentation";
import type { PublicCourseNode } from "@/lib/types";
import { cn } from "@/lib/utils";

const ASSISTANCE_LABEL: Record<number, { zh: string; en: string }> = {
  1: { zh: "概念轻提示", en: "light concept hint" },
  2: { zh: "思路引导", en: "guided reasoning" },
  3: { zh: "完整核心解析", en: "full worked explanation" },
};

const EYEBROW_CLASS =
  "font-mono text-[10px] font-semibold tracking-[0.16em] text-brand-ink uppercase";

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
  const locale = useLocale();
  const en = locale === "en";
  const t = useT();
  const { activeNodeCode, activeRequest, nodeProgress, selectNode } = useLearnState();
  const [error, setError] = useState("");
  const activeNode = nodes.find((node) => node.code === activeNodeCode);
  const progress = nodeProgress[activeNodeCode];

  if (!activeNode || !progress) return null;

  const activeNodeTitle = localizeNodeTitle(activeNode.code, activeNode.title, en);
  const displayTrackTitle = localizeTrackTitle(trackTitle, en);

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
      aria-label={t("课程导航和进度", "Course navigation and progress")}
      className="matu-glass-strong flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-line/90 shadow-card"
    >
      <Link
        href="/setup"
        prefetch={false}
        title={displayTrackTitle}
        className="group flex h-14 shrink-0 items-center gap-2.5 border-b border-line/80 px-4 transition-colors hover:bg-surface-muted/50"
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-brand-line bg-brand-soft text-brand-ink transition-colors group-hover:bg-brand-line/60">
          <BookOpen aria-hidden="true" className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn(EYEBROW_CLASS, "block")}>Learning path</span>
          <span className="mt-0.5 block truncate text-sm font-bold tracking-tight text-ink">
            {displayTrackTitle}
          </span>
        </span>
        <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
      </Link>

      <div className="slim-scroll min-h-0 flex-1 overflow-y-auto">
        <section className="border-b border-line/80 p-3" aria-label={t("当前节点进度", "Current node progress")}>
          <div className="rounded-xl border border-line/80 bg-surface-muted/70 p-3">
            <p className={EYEBROW_CLASS}>Current node</p>
            <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="font-mono text-xs font-semibold text-brand-ink">{activeNode.code}</span>
              <h2 className="font-display text-[15px] leading-snug font-bold tracking-tight text-ink">
                {activeNodeTitle}
              </h2>
            </div>

            <div className="mt-3 flex items-end justify-between gap-3">
              <h3 className="text-xs font-medium text-ink-muted">
                <T zh="掌握证据" en="Mastery evidence" />
              </h3>
              <span
                key={`${activeNode.code}-${progress.masteryScore}`}
                className={cn(
                  "num whitespace-nowrap font-display text-2xl leading-none font-bold tracking-tight text-ink",
                  progress.status === "mastered" && "matu-pop text-success"
                )}
              >
                {progress.masteryScore}
                <span className="ml-1 text-xs font-normal tracking-normal text-ink-muted">/ 100</span>
              </span>
            </div>
            <ProgressBar
              value={progress.masteryScore}
              label={t("节点掌握分", "Node mastery score")}
              tone={progress.status === "mastered" ? "success" : "brand"}
              className="mt-2"
            />
            <EvidenceTriad
              className="mt-3"
              colored
              values={{
                concept: progress.conceptPassed,
                boundary: progress.boundaryPassed,
                application: progress.applicationPassed,
              }}
            />
            {progress.assistanceLevel > 0 && (
              <p className="mt-2.5 text-xs text-ink-muted">
                {locale === "en" ? (
                  <>
                    Used in this node:{" "}
                    {ASSISTANCE_LABEL[progress.assistanceLevel]?.en ?? "hint guidance"}
                  </>
                ) : (
                  <>本节曾使用：{ASSISTANCE_LABEL[progress.assistanceLevel]?.zh ?? "提示引导"}</>
                )}
              </p>
            )}
            {progress.needsIndependentCheck && (
              <p className="mt-2.5 border-t border-line/70 pt-2.5 text-xs leading-relaxed text-warning">
                <T
                  zh="曾查看过核心解析，需独立完成一道变式题才能点亮掌握认证。"
                  en="You viewed the full explanation; solve one independent variant to unlock mastery."
                />
              </p>
            )}
          </div>
        </section>

        {error && (
          <Alert
            className="mx-3 mt-3"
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
                <T zh="回到当前节点" en="Back to current node" />
              </button>
            }
          >
            {error}
          </Alert>
        )}

        <details open className="matu-details group pb-2">
          <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-2 px-4 py-2 text-[13px] font-semibold text-ink outline-offset-[-3px] transition-colors hover:text-brand-ink [&::-webkit-details-marker]:hidden">
            <span>
              <T zh="章节目录" en="Chapters" />
            </span>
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
                    title={`${node.code} ${localizeNodeTitle(node.code, node.title, en)}`}
                    aria-current={isCurrent ? "step" : undefined}
                    aria-disabled={isLocked}
                    disabled={Boolean(activeRequest)}
                    onClick={() => handleSelect(node.code)}
                    className={cn(
                      "flex min-h-10 w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] outline-offset-[-3px] transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60",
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
                    <span className="shrink-0 pt-px font-mono text-xs">{node.code}</span>
                    <span className="min-w-0 flex-1 break-words leading-snug">
                      {localizeNodeTitle(node.code, node.title, en)}
                    </span>
                    {status !== "learning" && (
                      <span
                        className={cn(
                          "shrink-0 pt-px text-[11px] font-medium",
                          status === "mastered"
                            ? "text-success"
                            : isStuck
                              ? "text-danger"
                              : "text-ink-subtle"
                        )}
                      >
                        <T zh={nodeStatus(status).shortZh} en={nodeStatus(status).shortEn} />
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
        <div className="shrink-0 border-t border-line/80 px-3 py-2">
          <button
            type="button"
            disabled={Boolean(activeRequest)}
            onClick={onRequestResetRoadmap}
            className={buttonClass({
              variant: "ghost",
              size: "sm",
              className: "min-h-9 w-full justify-start text-ink-muted hover:text-danger",
            })}
          >
            <RotateCcw aria-hidden="true" className="size-3.5" />
            <T zh="重新定制学习路线" en="Restart my learning path" />
          </button>
        </div>
      )}
    </aside>
  );
}
