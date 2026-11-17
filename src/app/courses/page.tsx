"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, BookOpen, CheckCircle2, Clock, Compass, GitBranch, Lock, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EvidenceTriad } from "@/components/ui/EvidenceTriad";
import { PageContainer } from "@/components/ui/PageContainer";
import { StatusBadge, StatusIcon } from "@/components/ui/StatusBadge";
import { MOCK_QUESTIONS_BY_NODE, SQL_CURRICULUM_NODES, SQL_TRACK_META } from "@/lib/mock-curriculum";
import { useMockState } from "@/lib/mock-state";
import { nodeStatus } from "@/lib/status-presentation";
import { cn } from "@/lib/utils";

const DAG_LAYERS = [
  { layerTitle: "L1 · 关系表基石", codes: ["SQL01"] },
  { layerTitle: "L2 · 投影与过滤", codes: ["SQL02"] },
  { layerTitle: "L3 · 三值逻辑与排序分页", codes: ["SQL03", "SQL04"] },
  { layerTitle: "L4 · 分组聚合与多表连接", codes: ["SQL05", "SQL06"] },
  { layerTitle: "L5 · 存在性判定与事务原子性", codes: ["SQL07", "SQL08"] },
];

const UPCOMING_ROADMAP = [
  {
    title: "浏览器 WASM SQL/Python 沙盒",
    stage: "Phase 2 规划中",
    desc: "支持在工作台本地执行查询并与 AI 引导联动（首版专注逻辑推导）。",
  },
  {
    title: "数据结构与算法核心路线",
    stage: "Phase 2 规划中",
    desc: "延续 DAG 前置依赖与 30/30/40 独立变式验证模式。",
  },
  {
    title: "自定义课件与模拟面试",
    stage: "Phase 3 远期规划",
    desc: "在核心闭环数据验证后再行评估开放。",
  },
];

export default function CoursesPage() {
  const router = useRouter();
  const { nodeProgress, activeNodeCode, selectNode } = useMockState();
  const [selectedCode, setSelectedCode] = useState(activeNodeCode || "SQL01");

  const selectedNode =
    SQL_CURRICULUM_NODES.find((n) => n.code === selectedCode) ?? SQL_CURRICULUM_NODES[0];
  const selectedProg = nodeProgress[selectedNode.code];
  const selectedQuestions = MOCK_QUESTIONS_BY_NODE[selectedNode.code] ?? [];
  const masteredCount = Object.values(nodeProgress).filter((p) => p.status === "mastered").length;

  const handleGoToLearn = () => {
    const res = selectNode(selectedNode.code);
    if (res.ok) router.push("/learn");
  };

  return (
    <PageContainer width="wide" className="space-y-8">
      <header className="border-b border-line pb-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[12px] uppercase tracking-[0.14em] text-ink-subtle">
              <Compass aria-hidden="true" className="h-3.5 w-3.5" />
              <span>已发布课程路线 · MVP v0.1</span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">
              {SQL_TRACK_META.title}（8 个精编节点）
            </h1>
            <p className="text-sm leading-relaxed text-ink-muted">{SQL_TRACK_META.dialectPolicy}</p>
          </div>

          <dl className="flex items-stretch gap-6 rounded-card border border-line bg-surface px-5 py-3.5">
            <div>
              <dt className="text-[12px] text-ink-subtle">当前掌握进度</dt>
              <dd className="num mt-1 font-mono text-xl font-semibold text-ink">
                {masteredCount}
                <span className="text-[12px] font-normal text-ink-subtle"> / 8 节点</span>
              </dd>
            </div>
            <div className="w-px bg-line" />
            <div>
              <dt className="text-[12px] text-ink-subtle">浏览权限</dt>
              <dd className="mt-1 flex items-center gap-1.5 text-[13px] font-medium text-success">
                <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                支持未登录浏览
              </dd>
            </div>
          </dl>
        </div>
      </header>

      <section className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink">
              <GitBranch aria-hidden="true" className="h-4 w-4 text-brand" />
              <span>前置依赖路线图（DAG）</span>
            </h2>
            <span className="text-[12px] text-ink-subtle">点击任意节点查看考纲与题型预览</span>
          </div>

          <Card padding="none" className="divide-y divide-line">
            {DAG_LAYERS.map((layer, layerIdx) => (
              <div key={layer.layerTitle} className="px-4 py-3.5 sm:px-5">
                <div className="mb-2.5 flex items-center justify-between gap-3 text-[12px]">
                  <span className="font-mono font-medium uppercase tracking-[0.1em] text-ink-subtle">
                    {layer.layerTitle}
                  </span>
                  {layerIdx > 0 && <span className="text-ink-subtle">↑ 需前置节点达到 mastered</span>}
                </div>

                <div className={cn("grid gap-2.5", layer.codes.length === 2 ? "sm:grid-cols-2" : "grid-cols-1")}>
                  {layer.codes.map((code) => {
                    const node = SQL_CURRICULUM_NODES.find((n) => n.code === code)!;
                    const prog = nodeProgress[code];
                    const status = prog?.status ?? "locked";
                    const isSelected = selectedCode === code;
                    const meta = nodeStatus(status);

                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setSelectedCode(code)}
                        aria-pressed={isSelected}
                        className={cn(
                          "rounded-control border px-3.5 py-2.5 text-left transition-[border-color,background-color] duration-150",
                          isSelected
                            ? "border-brand bg-brand-soft"
                            : status === "locked"
                              ? "border-line bg-surface-muted/60 hover:border-line-strong"
                              : "border-line bg-surface hover:border-line-strong hover:bg-surface-muted/60"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex min-w-0 items-center gap-2">
                            <StatusIcon
                              status={status}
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
                                isSelected ? "bg-brand text-on-brand" : "bg-surface-sunken text-ink-muted"
                              )}
                            >
                              {node.code}
                            </span>
                            <span className="truncate text-[13px] font-medium text-ink">{node.title}</span>
                          </span>
                          <span className="num shrink-0 font-mono text-[12px] text-ink-muted">
                            {prog?.masteryScore ?? 0}%
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between gap-2 text-[12px] text-ink-subtle">
                          <span className="truncate">
                            前置：{node.prerequisites.length > 0 ? node.prerequisites.join(" + ") : "无前置"}
                          </span>
                          <span className="shrink-0">{meta.label}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </Card>
        </div>

        <div className="lg:col-span-5">
          <div className="sticky top-[calc(var(--nav-h)+1rem)] space-y-4 rounded-card border border-line bg-surface p-5">
            <div className="flex items-start justify-between gap-3 border-b border-line pb-3.5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-chip bg-brand px-2 py-0.5 font-mono text-[12px] font-semibold text-on-brand">
                    {selectedNode.code}
                  </span>
                  <StatusBadge status={selectedProg?.status ?? "locked"} />
                </div>
                <h3 className="mt-1.5 text-lg font-semibold text-ink">{selectedNode.title}</h3>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-[12px] text-ink-subtle">当前掌握分</div>
                <div className="num font-mono text-lg font-semibold text-ink">
                  {selectedProg?.masteryScore ?? 0}
                  <span className="text-[12px] font-normal text-ink-subtle"> / 100</span>
                </div>
              </div>
            </div>

            <EvidenceTriad
              variant="card"
              values={{
                concept: Boolean(selectedProg?.conceptPassed),
                boundary: Boolean(selectedProg?.boundaryPassed),
                application: Boolean(selectedProg?.applicationPassed),
              }}
            />

            <div className="space-y-1.5">
              <div className="text-[12px] font-semibold text-ink">核心考纲与能力目标</div>
              <ul className="space-y-1.5 text-[13px] leading-relaxed text-ink-muted">
                {selectedNode.coreObjectives.map((obj, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-control border border-line bg-surface-muted px-3 py-2.5 text-[12px] leading-relaxed text-ink-muted">
              <div className="mb-1 flex items-center gap-1.5 font-medium text-ink">
                <BookOpen aria-hidden="true" className="h-3.5 w-3.5 text-ink-subtle" />
                <span>SQLite / PostgreSQL 方言说明</span>
              </div>
              {selectedNode.dialectNotes}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className="font-semibold text-ink">
                  节点题型结构（共 {selectedQuestions.length} 题）
                </span>
                <span className="text-[12px] text-ink-subtle">参考答案仅存服务端</span>
              </div>
              <div className="rounded-control border border-line bg-surface-muted/60 px-3 py-2.5 text-[12px] leading-relaxed text-ink-muted">
                <span className="mr-1.5 inline-block rounded-chip bg-surface-sunken px-1.5 py-0.5 font-mono text-[12px] font-medium text-ink-muted">
                  首题预览
                </span>
                {selectedQuestions[0]?.promptToStudent}
              </div>
            </div>

            {selectedProg?.status === "locked" ? (
              <div className="space-y-1.5 rounded-control border border-warning-line bg-warning-soft px-3.5 py-2.5 text-[12px] leading-relaxed text-warning">
                <div className="flex items-center gap-1.5 font-semibold">
                  <Lock aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>节点尚未解锁</span>
                </div>
                <p>
                  需先在工作台独立掌握前置节点{" "}
                  <strong className="font-mono">{selectedNode.prerequisites.join("、")}</strong> 后自动解锁。
                </p>
              </div>
            ) : (
              <button type="button" onClick={handleGoToLearn} className={buttonClass({ className: "w-full" })}>
                <span>在工作台学习 {selectedNode.code}</span>
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-card border border-dashed border-line-strong/50 bg-surface/60 p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Sparkles aria-hidden="true" className="h-4 w-4 text-ink-subtle" />
            <h2 className="text-[15px] font-semibold text-ink">后续路线规划（暂未开放）</h2>
          </div>
          <span className="text-[12px] text-ink-subtle">以下能力处于规划阶段，首版不提供购买或开启入口</span>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {UPCOMING_ROADMAP.map((item) => (
            <div key={item.title} className="rounded-control border border-line bg-surface-muted/60 p-3.5">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[13px] font-medium text-ink">{item.title}</span>
                <Badge tone="neutral" className="shrink-0">
                  <Clock aria-hidden="true" className="h-3 w-3" />
                  {item.stage}
                </Badge>
              </div>
              <p className="mt-1.5 text-[12px] leading-relaxed text-ink-subtle">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </PageContainer>
  );
}