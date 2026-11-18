"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronRight, LockKeyhole } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { QuestionText } from "@/components/ui/QuestionText";
import type { PublicCourseTrackMeta } from "@/lib/curriculum-server";
import { useLearnState } from "@/lib/state/hooks";
import { nodeStatus } from "@/lib/status-presentation";
import type { NodeQuestionPrompt, PublicCourseNode } from "@/lib/types";
import { cn } from "@/lib/utils";

function revealPreview(heading: HTMLHeadingElement | null) {
  heading?.focus({ preventScroll: true });
  heading?.scrollIntoView({ block: "start" });
}

export function SqlFoundationsClient({
  track,
  nodes,
  questionsByNode,
}: {
  track: PublicCourseTrackMeta;
  nodes: PublicCourseNode[];
  questionsByNode: Record<string, NodeQuestionPrompt[]>;
}) {
  const router = useRouter();
  const { activeNodeCode, activeRequest, nodeProgress, selectNode } = useLearnState();
  const [selectedCode, setSelectedCode] = useState(activeNodeCode);
  const [error, setError] = useState("");
  const previewHeading = useRef<HTMLHeadingElement>(null);
  const focusPreviewOnChange = useRef(false);

  const node = nodes.find(({ code }) => code === selectedCode) ?? nodes[0];
  const status = nodeProgress[node.code]?.status ?? "locked";
  const questions = questionsByNode[node.code] ?? [];
  const masteredCount = nodes.filter(({ code }) => nodeProgress[code]?.status === "mastered").length;
  const prerequisites = node.prerequisites.map(
    (code) => nodes.find((item) => item.code === code)?.title ?? code
  );

  useEffect(() => {
    if (focusPreviewOnChange.current) {
      revealPreview(previewHeading.current);
      focusPreviewOnChange.current = false;
    }
  }, [selectedCode]);

  const preview = (code: string) => {
    if (window.matchMedia("(width < 64rem)").matches) {
      if (code === selectedCode) revealPreview(previewHeading.current);
      else focusPreviewOnChange.current = true;
    }
    setSelectedCode(code);
    setError("");
  };

  const startLesson = () => {
    if (node.code !== activeNodeCode) {
      const result = selectNode(node.code);
      if (!result.ok) {
        setError(result.error ?? "暂时无法打开这一节。");
        return;
      }
    }
    router.push("/learn");
  };

  return (
    <>
      <Link
        href="/courses"
        className="mb-3 inline-flex min-h-10 items-center gap-2 text-sm font-medium text-ink-muted hover:text-brand-ink hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="size-4" /> 全部课程
      </Link>
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-b border-line pb-5 sm:pb-7">
        <div>
          <h1 className="text-[clamp(1.95rem,4.2vw,3.35rem)] leading-[1.14] font-semibold tracking-[-0.05em] text-ink">
            {track.title}
          </h1>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-ink-muted">
            从表、行与主键开始，逐步掌握查询、连接与事务。
          </p>
        </div>
        <p className="whitespace-nowrap text-sm text-ink-muted">
          已掌握{" "}
          <span className="num font-mono text-base font-semibold text-ink">
            {masteredCount} / {nodes.length}
          </span>{" "}
          节
        </p>
      </header>

      <div className="grid gap-7 pt-6 sm:pt-8 lg:grid-cols-[minmax(16rem,23rem)_minmax(0,1fr)] lg:gap-12">
        <nav aria-label="SQL 章节目录" className="min-w-0">
          <h2 className="mb-2 text-sm font-semibold text-ink">章节目录</h2>
          <ol className="divide-y divide-line border-y border-line">
            {nodes.map((item) => {
              const itemStatus = nodeProgress[item.code]?.status ?? "locked";
              const selected = item.code === node.code;
              return (
                <li key={item.code}>
                  <button
                    type="button"
                    aria-current={selected ? "true" : undefined}
                    aria-controls="lesson-preview"
                    onClick={() => preview(item.code)}
                    className={cn(
                      "flex min-h-12 w-full items-center gap-3 border-l-2 px-2.5 py-2.5 text-left text-sm outline-offset-[-3px] transition-colors sm:min-h-13.5 sm:px-3",
                      selected
                        ? "border-l-brand bg-brand-soft font-semibold text-brand-ink"
                        : "border-l-transparent text-ink hover:bg-surface-muted"
                    )}
                  >
                    <span className="shrink-0 font-mono text-xs text-ink-muted">{item.code}</span>
                    <span className="flex-1">{item.title}</span>
                    {itemStatus === "mastered" && <Check aria-label="已掌握" className="size-4 shrink-0 text-success" />}
                    {itemStatus === "stuck" && <span className="text-xs text-danger">待纠正</span>}
                    {itemStatus === "locked" && <LockKeyhole aria-label="未解锁" className="size-3.5 shrink-0 text-ink-subtle" />}
                    {selected && itemStatus === "learning" && <ChevronRight aria-hidden="true" className="size-4 shrink-0" />}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <article id="lesson-preview" aria-labelledby="preview-heading" className="min-w-0">
          <Card key={node.code} radius="panel" padding="none" className="matu-enter p-4 shadow-card sm:p-7 lg:p-9">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-ink-muted">
              <span className="font-mono text-brand-ink">{node.code}</span>
              <span aria-hidden="true" className="text-ink-subtle">
                ·
              </span>
              <span className={status === "mastered" ? "text-success" : undefined}>
                {nodeStatus(status).label}
              </span>
            </div>
            <h2
              id="preview-heading"
              ref={previewHeading}
              tabIndex={-1}
              className="scroll-mt-nav mt-2 text-2xl font-semibold tracking-tight text-ink outline-none sm:text-3xl"
            >
              {node.title}
            </h2>

            <section className="mt-6" aria-label="学习目标">
              <h3 className="text-sm font-semibold text-ink">这一节会学什么</h3>
              <ul className="mt-2 space-y-1.5 pl-5 text-sm leading-relaxed text-ink-muted marker:text-brand-ink sm:text-base">
                {node.coreObjectives.map((objective) => (
                  <li key={objective} className="list-disc">
                    {objective}
                  </li>
                ))}
              </ul>
            </section>

            {questions[0] && (
              <section className="mt-6 border-t border-line pt-5" aria-label="题目预览">
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-brand-ink">示例题</h3>
                  <span className="text-xs text-ink-muted">本节 {questions.length} 题</span>
                </div>
                <div className="text-base leading-[1.8] break-words whitespace-pre-line text-ink">
                  <QuestionText text={questions[0].promptToStudent} />
                </div>
                <details className="matu-details mt-3 text-sm leading-relaxed text-ink-muted">
                  <summary className="cursor-pointer rounded-sm font-medium hover:text-brand-ink">
                    SQLite / PostgreSQL 备注
                  </summary>
                  <p className="mt-2">{node.dialectNotes}</p>
                </details>
              </section>
            )}

            <div className="mt-6 border-t border-line pt-5">
              {status === "locked" ? (
                <p className="flex items-start gap-2 text-sm leading-relaxed text-ink-muted">
                  <LockKeyhole aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  <span>先掌握「{prerequisites.join("」与「")}」，即可解锁本节。</span>
                </p>
              ) : (
                <button
                  type="button"
                  onClick={startLesson}
                  disabled={Boolean(activeRequest) && node.code !== activeNodeCode}
                  className={buttonClass({ size: "md" })}
                >
                  {activeRequest && node.code === activeNodeCode ? "返回工作台" : "开始这一节"}
                  <ArrowRight aria-hidden="true" className="size-4" />
                </button>
              )}
              {activeRequest && status !== "locked" && node.code !== activeNodeCode && (
                <p className="mt-2 text-sm text-ink-muted">请先处理工作台中的在途请求。</p>
              )}
              {error && (
                <Alert tone="warning" role="alert" className="mt-3">
                  {error}
                </Alert>
              )}
            </div>
          </Card>
        </article>
      </div>
    </>
  );
}
