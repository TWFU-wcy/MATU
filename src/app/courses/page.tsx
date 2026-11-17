"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CircleDot,
  Clock,
  Compass,
  GitBranch,
  Lock,
  Sparkles,
} from "lucide-react";
import {
  MOCK_QUESTIONS_BY_NODE,
  SQL_CURRICULUM_NODES,
  SQL_TRACK_META,
} from "@/lib/mock-curriculum";
import { useMockState } from "@/lib/mock-state";
import { cn } from "@/lib/utils";

const DAG_LAYERS = [
  {
    layerTitle: "L1 · 关系表基石",
    codes: ["SQL01"],
  },
  {
    layerTitle: "L2 · 投影与过滤",
    codes: ["SQL02"],
  },
  {
    layerTitle: "L3 · 三值逻辑与排序分页",
    codes: ["SQL03", "SQL04"],
  },
  {
    layerTitle: "L4 · 分组聚合与多表连接",
    codes: ["SQL05", "SQL06"],
  },
  {
    layerTitle: "L5 · 存在性判定与事务原子性",
    codes: ["SQL07", "SQL08"],
  },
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
    if (res.ok) {
      router.push("/learn");
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-10">
      {/* Header Summary */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-r from-white via-sky-50/50 to-indigo-50/50 p-6 shadow-xs sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-semibold text-blue-700">
              <Compass className="h-3.5 w-3.5" />
              <span>已发布课程路线 · MVP v0.1</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {SQL_TRACK_META.title}（8 个精编节点）
            </h1>
            <p className="text-sm leading-relaxed text-slate-600">{SQL_TRACK_META.dialectPolicy}</p>
          </div>

          <div className="flex items-center gap-6 rounded-2xl border border-slate-200/80 bg-white/90 px-6 py-4 shadow-xs">
            <div>
              <div className="text-xs text-slate-500">当前掌握进度</div>
              <div className="mt-0.5 font-mono text-2xl font-extrabold text-slate-900">
                {masteredCount} <span className="text-sm font-medium text-slate-400">/ 8 节点</span>
              </div>
            </div>
            <div className="h-10 w-px bg-slate-200" />
            <div>
              <div className="text-xs text-slate-500">浏览权限</div>
              <div className="mt-0.5 text-sm font-semibold text-emerald-700">支持未登录浏览</div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Split: Left DAG Map + Right Syllabus Inspector */}
      <section className="grid gap-8 lg:grid-cols-12">
        {/* Left: Visual DAG Layers */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <GitBranch className="h-5 w-5 text-blue-600" />
              <span>前置依赖路线图（DAG）</span>
            </h2>
            <span className="text-xs text-slate-500">点击任意节点查看考纲与题型预览</span>
          </div>

          <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            {DAG_LAYERS.map((layer, layerIdx) => (
              <div key={layer.layerTitle} className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-500">{layer.layerTitle}</span>
                  {layerIdx > 0 && (
                    <span className="text-[11px] text-slate-400">↓ 需前置节点达到 mastered</span>
                  )}
                </div>

                <div
                  className={cn(
                    "grid gap-3",
                    layer.codes.length === 2 ? "sm:grid-cols-2" : "grid-cols-1"
                  )}
                >
                  {layer.codes.map((code) => {
                    const node = SQL_CURRICULUM_NODES.find((n) => n.code === code)!;
                    const prog = nodeProgress[code];
                    const status = prog?.status ?? "locked";
                    const isSelected = selectedCode === code;

                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setSelectedCode(code)}
                        className={cn(
                          "group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all",
                          isSelected
                            ? "border-blue-600 bg-blue-50/60 ring-2 ring-blue-600/15"
                            : status === "locked"
                              ? "border-slate-200 bg-slate-50/70 text-slate-500 hover:border-slate-300"
                              : "border-slate-200 bg-white hover:border-blue-300 hover:shadow-xs"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <StatusIcon status={status} />
                            <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                              {node.code}
                            </span>
                            <span className="font-semibold text-slate-900">{node.title}</span>
                          </div>
                          <span className="font-mono text-xs font-bold text-slate-600">
                            {prog?.masteryScore ?? 0}%
                          </span>
                        </div>

                        <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                          <span>
                            前置：{node.prerequisites.length > 0 ? node.prerequisites.join(" + ") : "无前置"}
                          </span>
                          <StatusLabel status={status} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Node Syllabus Inspector */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-blue-600 px-2.5 py-1 font-mono text-xs font-bold text-white">
                    {selectedNode.code}
                  </span>
                  <StatusLabel status={selectedProg?.status ?? "locked"} />
                </div>
                <h3 className="mt-2 text-xl font-bold text-slate-900">{selectedNode.title}</h3>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-slate-400">当前掌握分</div>
                <div className="font-mono text-xl font-extrabold text-slate-900">
                  {selectedProg?.masteryScore ?? 0}
                  <span className="text-xs font-normal text-slate-400"> / 100</span>
                </div>
              </div>
            </div>

            {/* 30 / 30 / 40 Breakdown */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div
                className={cn(
                  "rounded-xl border p-2.5",
                  selectedProg?.conceptPassed
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 bg-slate-50 text-slate-600"
                )}
              >
                <div className="font-bold">概念 30</div>
                <div className="mt-0.5 text-[11px]">
                  {selectedProg?.conceptPassed ? "已通过 ✓" : "待检验"}
                </div>
              </div>
              <div
                className={cn(
                  "rounded-xl border p-2.5",
                  selectedProg?.boundaryPassed
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 bg-slate-50 text-slate-600"
                )}
              >
                <div className="font-bold">边界 30</div>
                <div className="mt-0.5 text-[11px]">
                  {selectedProg?.boundaryPassed ? "已通过 ✓" : "待检验"}
                </div>
              </div>
              <div
                className={cn(
                  "rounded-xl border p-2.5",
                  selectedProg?.applicationPassed
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 bg-slate-50 text-slate-600"
                )}
              >
                <div className="font-bold">应用 40</div>
                <div className="mt-0.5 text-[11px]">
                  {selectedProg?.applicationPassed ? "已通过 ✓" : "待检验"}
                </div>
              </div>
            </div>

            {/* Core Objectives */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-900">核心考纲与能力目标</div>
              <ul className="space-y-2 text-sm text-slate-600">
                {selectedNode.coreObjectives.map((obj, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Dialect Notes */}
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
              <div className="mb-1 flex items-center gap-1.5 font-semibold text-slate-800">
                <BookOpen className="h-3.5 w-3.5 text-blue-600" />
                <span>SQLite / PostgreSQL 方言说明</span>
              </div>
              {selectedNode.dialectNotes}
            </div>

            {/* Question Prompt Preview (No Reference Answers) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-900">节点题型结构（共 {selectedQuestions.length} 题）</span>
                <span className="text-[11px] text-slate-400">参考答案仅存服务端</span>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs leading-relaxed text-slate-700">
                <span className="mr-1.5 inline-block rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                  首题预览
                </span>
                {selectedQuestions[0]?.promptToStudent}
              </div>
            </div>

            {/* CTA */}
            {selectedProg?.status === "locked" ? (
              <div className="space-y-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                <div className="flex items-center gap-1.5 font-bold">
                  <Lock className="h-4 w-4" />
                  <span>节点尚未解锁</span>
                </div>
                <p>
                  需先在工作台独立掌握前置节点{" "}
                  <strong className="font-mono">{selectedNode.prerequisites.join("、")}</strong>{" "}
                  后自动解锁。
                </p>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleGoToLearn}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                <span>在工作台学习 {selectedNode.code}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Upcoming Roadmap (Transparent, no purchase buttons) */}
      <section className="rounded-3xl border border-dashed border-slate-300 bg-white/70 p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-slate-500" />
            <h2 className="text-base font-bold text-slate-900">后续路线规划（暂未开放）</h2>
          </div>
          <span className="text-xs text-slate-500">以下能力处于规划阶段，首版不提供购买或开启入口</span>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {UPCOMING_ROADMAP.map((item) => (
            <div key={item.title} className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-800">{item.title}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                  <Clock className="h-3 w-3" />
                  {item.stage}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function StatusIcon({ status }: { status: string }) {
  if (status === "mastered") return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
  if (status === "stuck") return <AlertTriangle className="h-4 w-4 text-rose-600" />;
  if (status === "learning") return <CircleDot className="h-4 w-4 text-blue-600" />;
  return <Lock className="h-4 w-4 text-slate-400" />;
}

function StatusLabel({ status }: { status: string }) {
  if (status === "mastered") {
    return (
      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
        已掌握
      </span>
    );
  }
  if (status === "stuck") {
    return (
      <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700">
        暴露误区 stuck
      </span>
    );
  }
  if (status === "learning") {
    return (
      <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
        学习中
      </span>
    );
  }
  return (
    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
      未解锁
    </span>
  );
}
