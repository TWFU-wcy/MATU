"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Compass,
  GitBranch,
  Layers,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { HeroInteractiveTrial } from "@/components/home/HeroInteractiveTrial";
import { SQL_CURRICULUM_NODES } from "@/lib/mock-curriculum";
import { useMockState } from "@/lib/mock-state";
import { cn } from "@/lib/utils";

const WORKFLOW_TABS = [
  {
    id: "learn",
    step: "01",
    title: "双栏苏格拉底工作台",
    subtitle: "左栏流式引导 · 右栏实时证据",
    desc: "不直接吐出标准 SQL，而是根据你的回答在 Tier 0（概念唤醒）到 Tier 2（结构脚手架）之间逐步引导。如果主动点击查看 Tier 3 核心解析，系统会记录提示依赖并切换独立变式题复测。",
    highlights: [
      "流式草稿阶段不提前点亮节点，结算事务通过后才更新掌握度",
      "支持断流状态查询恢复与主动取消，避免重复扣费或卡死",
      "首版聚焦 SQL 逻辑推导与结果预测，不设在线代码执行干扰",
    ],
    ctaLabel: "进入学习工作台",
    ctaHref: "/learn",
  },
  {
    id: "courses",
    step: "02",
    title: "有前置依赖的课程路线",
    subtitle: "8 个精编节点 · 无环 DAG 解锁",
    desc: "从主键与表结构出发，依次打通 WHERE 逻辑、NULL 三值陷阱、稳定分页、GROUP BY 聚合、LEFT JOIN 过滤，最终攻克 NOT IN 空值陷阱与事务原子性。",
    highlights: [
      "前置节点未达到 mastered，后续高阶节点保持锁定防跳关",
      "统一采用 SQLite / PostgreSQL 通用语义，方言差异显式标注",
      "每节点拆分为 概念(30) + 边界(30) + 变式应用(40) 三类检查",
    ],
    ctaLabel: "查看完整路线图",
    ctaHref: "/courses",
  },
  {
    id: "review",
    step: "03",
    title: "盲区追踪与间隔复习",
    subtitle: "每日 3 轮专属复习 · 1→3→7→14 天",
    desc: "学习过程中暴露的误区会自动进入复习队列。当存在到期盲区时，每日签到可领取最多 3 轮专用 review 额度（当日有效），通过抽查后逐步拉长复习间隔。",
    highlights: [
      "无到期盲区时不发放 review 额度，也不消耗当日签到资格",
      "review 额度仅限用于旧盲区抽查，不可用来开启新课",
      "若复测未通过，间隔重置为次日，节点退回 learning 重新巩固",
    ],
    ctaLabel: "打开盲区复习",
    ctaHref: "/review",
  },
];

const MILESTONE_GROUPS = [
  {
    stage: "阶段一 · 建模与筛选",
    nodes: ["SQL01", "SQL02"],
    desc: "建立主键唯一性直觉，厘清 SELECT 投影与 WHERE 过滤优先级。",
  },
  {
    stage: "阶段二 · 空值与秩序",
    nodes: ["SQL03", "SQL04"],
    desc: "攻克三值逻辑（UNKNOWN），用决胜主键消除分页漂移。",
  },
  {
    stage: "阶段三 · 聚合与连接",
    nodes: ["SQL05", "SQL06"],
    desc: "区分 WHERE/HAVING 时机，掌握一对多行数膨胀与 ON/WHERE 边界。",
  },
  {
    stage: "阶段四 · 存在性与事务",
    nodes: ["SQL07", "SQL08"],
    desc: "避开 NOT IN 遇 NULL 返回空集，建立 BEGIN/COMMIT 原子边界。",
  },
];

export default function HomePage() {
  const { isLoggedIn, nodeProgress } = useMockState();
  const [activeTab, setActiveTab] = useState(WORKFLOW_TABS[0].id);

  const currentTab = WORKFLOW_TABS.find((t) => t.id === activeTab) ?? WORKFLOW_TABS[0];
  const masteredCount = Object.values(nodeProgress).filter((p) => p.status === "mastered").length;

  return (
    <div className="bg-white">
      {/* 1. Hero Section — Airy, bright, spacious split */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-sky-50/80 via-white to-white">
        <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* Left Copy */}
            <div className="space-y-6 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/90 px-3.5 py-1.5 text-xs font-medium text-blue-700 shadow-xs">
                <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                <span>码途 MATU · 苏格拉底式计算机学习工作台</span>
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:leading-[1.15]">
                不直接给你抄答案，
                <span className="block bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  带你想透每一行 SQL
                </span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                面向计算机学习者与转码求职者。将<strong className="font-semibold text-slate-800">精编前置路线</strong>、
                <strong className="font-semibold text-slate-800">分层启发追问</strong>与
                <strong className="font-semibold text-slate-800">独立变式检验</strong>结合——只有真正通过概念、边界与应用三重验证，节点才会点亮。
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  href="/learn"
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700"
                >
                  <span>进入学习工作台</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <Link
                  href="/courses"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-50"
                >
                  <Compass className="h-4 w-4 text-blue-600" />
                  <span>浏览 8 节课程路线</span>
                </Link>

                {!isLoggedIn && (
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 px-2 py-2 text-sm font-semibold text-blue-700 hover:underline"
                  >
                    <span>邮箱验证领 50 轮 →</span>
                  </Link>
                )}
              </div>

              {/* Concise Trust Facts */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  验证后一次性赠送 50 轮体验
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-blue-500" />
                  失败 / 取消自动退回额度
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4 text-indigo-500" />
                  SQLite / PostgreSQL 通用语义
                </span>
              </div>
            </div>

            {/* Right Interactive Sandbox */}
            <div className="lg:col-span-6">
              <HeroInteractiveTrial />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Core Product Pillars */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold tracking-wider text-blue-600 uppercase">WHY MATU</span>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            为什么不用通用聊天框直接学？
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            通用 AI 往往“一问就给完整代码”，让你产生“看懂了”的错觉。码途用工程化的教学规则，把每一轮对话变成可验证的理解进度。
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <PillarCard
            icon={<Layers className="h-5 w-5 text-blue-600" />}
            iconBg="bg-blue-50"
            title="Tier 0–3 分层提示"
            desc="先概念唤醒、再定位矛盾，最后才给结构脚手架。主动查看完整解析（Tier 3）须二次确认。"
          />
          <PillarCard
            icon={<CheckCircle2 className="h-5 w-5 text-emerald-600" />}
            iconBg="bg-emerald-50"
            title="30 / 30 / 40 证据点亮"
            desc="概念解释 30 + 边界判断 30 + 变式应用 40。用过强提示后必须换新变式独立答对才算掌握。"
          />
          <PillarCard
            icon={<CalendarClock className="h-5 w-5 text-amber-600" />}
            iconBg="bg-amber-50"
            title="盲区沉淀与定期抽查"
            desc="暴露的典型误区会记入盲区清单，按 1→3→7→14 天间隔提醒复习，存在盲区时每日签到可领 3 轮。"
          />
          <PillarCard
            icon={<Wallet className="h-5 w-5 text-indigo-600" />}
            iconBg="bg-indigo-50"
            title="原子预占透明账本"
            desc="先预占再调用，成功结算、异常释放。分类展示可用与处理中余额，每一笔消耗都有流水可追溯。"
          />
        </div>
      </section>

      {/* 3. Functional Classification Showcase (Clean interactive tabs instead of crowding all pages together) */}
      <section className="border-y border-slate-200/70 bg-slate-50/70 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="text-xs font-bold tracking-wider text-blue-600 uppercase">MODULAR WORKSPACE</span>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                按学习阶段拆分工作区，专注每一步
              </h2>
            </div>
            <p className="max-w-md text-sm text-slate-600">
              路线规划、苏格拉底对话、盲区复习与算力账本各自独立页面，互不挤占视野。
            </p>
          </div>

          <div className="mt-10 grid gap-8 lg:grid-cols-12">
            {/* Left Tab Selectors */}
            <div className="space-y-3 lg:col-span-5">
              {WORKFLOW_TABS.map((tab) => {
                const isActive = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "w-full rounded-2xl border p-5 text-left transition-all",
                      isActive
                        ? "border-blue-600 bg-white shadow-md shadow-blue-950/5"
                        : "border-slate-200/80 bg-white/60 hover:border-slate-300 hover:bg-white"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          "font-mono text-xs font-bold",
                          isActive ? "text-blue-600" : "text-slate-400"
                        )}
                      >
                        STEP {tab.step}
                      </span>
                      <span className="text-xs text-slate-500">{tab.subtitle}</span>
                    </div>
                    <div className="mt-1.5 text-base font-bold text-slate-900">{tab.title}</div>
                  </button>
                );
              })}
            </div>

            {/* Right Focused Detail Card */}
            <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-blue-50 px-3 py-1 font-mono text-xs font-semibold text-blue-700">
                    {currentTab.subtitle}
                  </span>
                  <span className="font-mono text-xs text-slate-400">STEP {currentTab.step}</span>
                </div>

                <h3 className="text-2xl font-bold text-slate-900">{currentTab.title}</h3>
                <p className="text-sm leading-relaxed text-slate-600 sm:text-base">{currentTab.desc}</p>

                <ul className="space-y-3 border-t border-slate-100 pt-5">
                  {currentTab.highlights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5">
                <span className="text-xs text-slate-500">当前进度：{masteredCount} / 8 节点已掌握</span>
                <Link
                  href={currentTab.ctaHref}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  <span>{currentTab.ctaLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Curriculum Preview Strip (Points to dedicated /courses page) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold tracking-wider text-blue-600 uppercase">CURRICULUM PREVIEW</span>
            <h2 className="mt-2 flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              <GitBranch className="h-6 w-6 text-blue-600" />
              <span>首版路线：SQL 与数据库基础（8 节点）</span>
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              按前置依赖编排的四阶学习路径，点击进入路线图查看每节点考纲、常见误区与方言差异。
            </p>
          </div>
          <Link
            href="/courses"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100/80"
          >
            <span>浏览完整路线图与考纲</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {MILESTONE_GROUPS.map((group) => (
            <div
              key={group.stage}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-200 hover:shadow-md"
            >
              <div className="space-y-3">
                <div className="text-xs font-bold text-blue-600">{group.stage}</div>
                <div className="space-y-2">
                  {group.nodes.map((code) => {
                    const node = SQL_CURRICULUM_NODES.find((n) => n.code === code);
                    const status = nodeProgress[code]?.status ?? "locked";
                    return (
                      <div
                        key={code}
                        className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-700">{code}</span>
                          <span className="font-medium text-slate-900">{node?.title}</span>
                        </div>
                        <span
                          className={cn(
                            "h-2 w-2 rounded-full",
                            status === "mastered"
                              ? "bg-emerald-500"
                              : status === "learning"
                                ? "bg-blue-500"
                                : status === "stuck"
                                  ? "bg-rose-500"
                                  : "bg-slate-300"
                          )}
                        />
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs leading-relaxed text-slate-500">{group.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Pricing / Entitlements Preview (Strictly MVP v0.1 scope) */}
      <section className="border-t border-slate-200/70 bg-gradient-to-b from-slate-50/80 to-white py-16 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-bold tracking-wider text-blue-600 uppercase">SIMPLE PRICING</span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              清晰透明的首版权益，绝不捆绑未上线功能
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              先用免费赠送的 50 轮完整体验工作台，觉得适合自己再按需补充轻量算力包。
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {/* Free Tier */}
            <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-7 shadow-xs">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-900">Free 探索体验</h3>
                  <span className="text-2xl font-extrabold text-slate-900">¥0</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">邮箱验证通过即享，覆盖全套 8 节点路线</p>
                <ul className="mt-6 space-y-3 text-sm text-slate-600">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>一次性赠送 50 轮基础苏格拉底教学额度</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>存在到期盲区时，每日签到最多领 3 轮复习额度</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>云端进度与盲区历史长期保留（不设 7 天截断）</span>
                  </li>
                </ul>
              </div>
              <div className="mt-8">
                <Link
                  href="/login"
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
                >
                  <span>去邮箱验证领 50 轮</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Compute Pack */}
            <div className="flex flex-col justify-between rounded-3xl border-2 border-blue-600 bg-white p-7 shadow-lg shadow-blue-950/5">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-slate-900">轻量算力包</h3>
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                      首版唯一在售
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-extrabold text-slate-900">¥9.9</span>
                    <span className="ml-1 text-xs text-slate-500">/ 300 轮</span>
                  </div>
                </div>
                <p className="mt-1 text-xs text-slate-500">一次性补充算力，不设额度到期日</p>
                <ul className="mt-6 space-y-3 text-sm text-slate-600">
                  <li className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                    <span>额外增加 300 轮基础教学对话与简化复习额度</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                    <span>失败、超时、取消或评估异常自动释放，绝不扣轮数</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                    <span>支持兑换码核销与按未消费余额规则申请退款</span>
                  </li>
                </ul>
              </div>
              <div className="mt-8">
                <Link
                  href="/billing"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  <span>查看算力包与兑换入口</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function PillarCard({
  icon,
  iconBg,
  title,
  desc,
}: {
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  desc: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md">
      <div className={cn("inline-flex h-11 w-11 items-center justify-center rounded-xl", iconBg)}>
        {icon}
      </div>
      <h3 className="mt-4 text-base font-bold text-slate-900">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{desc}</p>
    </div>
  );
}
