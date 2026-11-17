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
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { SQL_CURRICULUM_NODES } from "@/lib/mock-curriculum";
import { useMockState } from "@/lib/mock-state";
import { nodeStatus } from "@/lib/status-presentation";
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
    stage: "阶段一",
    stageName: "建模与筛选",
    nodes: ["SQL01", "SQL02"],
    desc: "建立主键唯一性直觉，厘清 SELECT 投影与 WHERE 过滤优先级。",
  },
  {
    stage: "阶段二",
    stageName: "空值与秩序",
    nodes: ["SQL03", "SQL04"],
    desc: "攻克三值逻辑（UNKNOWN），用决胜主键消除分页漂移。",
  },
  {
    stage: "阶段三",
    stageName: "聚合与连接",
    nodes: ["SQL05", "SQL06"],
    desc: "区分 WHERE/HAVING 时机，掌握一对多行数膨胀与 ON/WHERE 边界。",
  },
  {
    stage: "阶段四",
    stageName: "存在性与事务",
    nodes: ["SQL07", "SQL08"],
    desc: "避开 NOT IN 遇 NULL 返回空集，建立 BEGIN/COMMIT 原子边界。",
  },
];

const PILLARS = [
  {
    icon: Layers,
    title: "Tier 0–3 分层提示",
    desc: "先概念唤醒、再定位矛盾，最后才给结构脚手架。主动查看完整解析（Tier 3）须二次确认。",
    meta: "HINT LADDER",
  },
  {
    icon: CheckCircle2,
    title: "30 / 30 / 40 证据点亮",
    desc: "概念解释 30 + 边界判断 30 + 变式应用 40。用过强提示后必须换新变式独立答对才算掌握。",
    meta: "EVIDENCE",
  },
  {
    icon: CalendarClock,
    title: "盲区沉淀与定期抽查",
    desc: "暴露的典型误区会记入盲区清单，按 1→3→7→14 天间隔提醒复习，存在盲区时每日签到可领 3 轮。",
    meta: "SPACED REVIEW",
  },
  {
    icon: Wallet,
    title: "原子预占透明账本",
    desc: "先预占再调用，成功结算、异常释放。分类展示可用与处理中余额，每一笔消耗都有流水可追溯。",
    meta: "LEDGER",
  },
];

export default function HomePage() {
  const { isLoggedIn, nodeProgress } = useMockState();
  const [activeTab, setActiveTab] = useState(WORKFLOW_TABS[0].id);

  const currentTab = WORKFLOW_TABS.find((t) => t.id === activeTab) ?? WORKFLOW_TABS[0];
  const masteredCount = Object.values(nodeProgress).filter((p) => p.status === "mastered").length;

  return (
    <div>
      {/* 1. Hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="bg-ruler pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-pill border border-line bg-surface px-3 py-1 font-mono text-[12px] uppercase tracking-[0.12em] text-ink-subtle">
                <Sparkles aria-hidden="true" className="h-3 w-3 text-brand" />
                <span>苏格拉底式计算机学习工作台</span>
              </div>

              <h1 className="text-[32px] font-semibold leading-[1.18] tracking-tight text-ink sm:text-[44px]">
                不直接给你抄答案，
                <span className="block text-brand">带你想透每一行 SQL</span>
              </h1>

              <p className="max-w-xl text-[15px] leading-relaxed text-ink-muted">
                面向计算机学习者与转码求职者。将<strong className="font-medium text-ink">精编前置路线</strong>、
                <strong className="font-medium text-ink">分层启发追问</strong>与
                <strong className="font-medium text-ink">独立变式检验</strong>
                结合——只有真正通过概念、边界与应用三重验证，节点才会点亮。
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <Link href="/learn" className={buttonClass({ size: "lg" })}>
                  <span>进入学习工作台</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>

                <Link href="/courses" className={buttonClass({ variant: "secondary", size: "lg" })}>
                  <Compass aria-hidden="true" className="h-4 w-4 text-ink-subtle" />
                  <span>浏览 8 节课程路线</span>
                </Link>

                {!isLoggedIn && (
                  <Link href="/login" className={buttonClass({ variant: "ghost", size: "lg" })}>
                    <span>邮箱验证领 50 轮</span>
                    <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>

              <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-4 text-[12px] text-ink-muted">
                <li className="inline-flex items-center gap-1.5">
                  <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5 text-success" />
                  验证后一次性赠送 50 轮体验
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 text-brand" />
                  失败 / 取消自动退回额度
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <BookOpen aria-hidden="true" className="h-3.5 w-3.5 text-ink-subtle" />
                  SQLite / PostgreSQL 通用语义
                </li>
              </ul>
            </div>

            <div className="lg:col-span-6">
              <HeroInteractiveTrial />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Pillars — ruled 2x2 table */}
      <section className="border-b border-line">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <span className="font-mono text-[12px] uppercase tracking-[0.14em] text-ink-subtle">
                WHY MATU
              </span>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">
                为什么不用通用聊天框直接学？
              </h2>
            </div>
            <p className="max-w-md text-[13px] leading-relaxed text-ink-muted">
              通用 AI 往往“一问就给完整代码”，让你产生“看懂了”的错觉。码途用工程化的教学规则，把每一轮对话变成可验证的理解进度。
            </p>
          </div>

          <div className="mt-8 grid border-t border-line sm:grid-cols-2">
            {PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className={cn(
                    "flex gap-4 border-b border-line px-1 py-5 sm:px-5",
                    idx % 2 === 1 && "sm:border-l"
                  )}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control border border-line bg-surface text-ink-muted">
                    <Icon aria-hidden="true" className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[15px] font-semibold text-ink">{pillar.title}</h3>
                      <span className="font-mono text-[12px] uppercase tracking-[0.12em] text-ink-subtle">
                        {pillar.meta}
                      </span>
                    </div>
                    <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">{pillar.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Workspace showcase */}
      <section className="border-b border-line bg-surface-muted/40">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="font-mono text-[12px] uppercase tracking-[0.14em] text-ink-subtle">
                MODULAR WORKSPACE
              </span>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">
                按学习阶段拆分工作区，专注每一步
              </h2>
            </div>
            <p className="max-w-md text-[13px] leading-relaxed text-ink-muted">
              路线规划、苏格拉底对话、盲区复习与算力账本各自独立页面，互不挤占视野。
            </p>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Tabs
                label="工作区阶段"
                className="mb-3 w-full justify-start"
                value={activeTab}
                onChange={setActiveTab}
                items={WORKFLOW_TABS.map((tab) => ({
                  value: tab.id,
                  label: `${tab.step} · ${tab.title}`,
                }))}
              />

              <ul className="overflow-hidden rounded-card border border-line bg-surface">
                {WORKFLOW_TABS.map((tab) => {
                  const isActive = tab.id === activeTab;
                  return (
                    <li key={tab.id}>
                      <button
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        aria-pressed={isActive}
                        className={cn(
                          "w-full border-b border-l-2 px-4 py-3 text-left transition-colors duration-150 last:border-b-0",
                          isActive
                            ? "border-l-brand bg-brand-soft"
                            : "border-l-transparent bg-surface hover:bg-surface-muted"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={cn(
                              "num font-mono text-[12px] font-medium tracking-[0.1em]",
                              isActive ? "text-brand-ink" : "text-ink-subtle"
                            )}
                          >
                            STEP {tab.step}
                          </span>
                          <span className="text-[12px] text-ink-subtle">{tab.subtitle}</span>
                        </div>
                        <div className="mt-1 text-[14px] font-medium text-ink">{tab.title}</div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="flex flex-col justify-between rounded-card border border-line bg-surface p-5 sm:p-6 lg:col-span-7">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="brand">{currentTab.subtitle}</Badge>
                  <span className="num font-mono text-[12px] text-ink-subtle">STEP {currentTab.step}</span>
                </div>

                <h3 className="text-xl font-semibold tracking-tight text-ink">{currentTab.title}</h3>
                <p className="text-[13px] leading-relaxed text-ink-muted">{currentTab.desc}</p>

                <ul className="space-y-2.5 border-t border-line pt-4">
                  {currentTab.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-[13px] text-ink-muted">
                      <CheckCircle2 aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <span className="num text-[12px] text-ink-subtle">
                  当前进度：{masteredCount} / 8 节点已掌握
                </span>
                <Link href={currentTab.ctaHref} className={buttonClass({ variant: "inverse", size: "md" })}>
                  <span>{currentTab.ctaLabel}</span>
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Curriculum stations */}
      <section className="border-b border-line">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="font-mono text-[12px] uppercase tracking-[0.14em] text-ink-subtle">
                CURRICULUM PREVIEW
              </span>
              <h2 className="mt-2 flex items-center gap-2 text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">
                <GitBranch aria-hidden="true" className="h-5 w-5 text-brand" />
                <span>首版路线：SQL 与数据库基础（8 节点）</span>
              </h2>
              <p className="mt-2 text-[13px] text-ink-muted">
                按前置依赖编排的四阶学习路径，点击进入路线图查看每节点考纲、常见误区与方言差异。
              </p>
            </div>
            <Link
              href="/courses"
              className={buttonClass({ variant: "secondary", size: "md", className: "shrink-0" })}
            >
              <span>浏览完整路线图与考纲</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>

          <ol className="mt-8 grid gap-0 border-t border-line sm:grid-cols-2 lg:grid-cols-4">
            {MILESTONE_GROUPS.map((group, idx) => (
              <li
                key={group.stage}
                className={cn(
                  "border-b border-line px-1 py-5 sm:px-5",
                  idx > 0 && "lg:border-l"
                )}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[13px] font-semibold text-ink">
                    {group.stage} · {group.stageName}
                  </span>
                  <span className="num font-mono text-[12px] uppercase tracking-[0.1em] text-ink-subtle">
                    L{idx + 1}
                  </span>
                </div>

                <ul className="mt-3 space-y-2">
                  {group.nodes.map((code) => {
                    const node = SQL_CURRICULUM_NODES.find((n) => n.code === code);
                    const status = nodeProgress[code]?.status ?? "locked";
                    const meta = nodeStatus(status);
                    return (
                      <li key={code} className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            aria-hidden="true"
                            className={cn(
                              "h-2 w-2 shrink-0 rounded-full",
                              meta.tone === "success" && "bg-success",
                              meta.tone === "brand" && "bg-brand",
                              meta.tone === "danger" && "bg-danger",
                              meta.tone === "neutral" && "border border-line-strong/60 bg-transparent"
                            )}
                          />
                          <span className="font-mono text-[12px] text-ink-subtle">{code}</span>
                          <span className="truncate text-[12px] text-ink-muted">{node?.title}</span>
                        </span>
                        <span className="shrink-0 text-[12px] text-ink-subtle">{meta.short}</span>
                      </li>
                    );
                  })}
                </ul>

                <p className="mt-3 text-[12px] leading-relaxed text-ink-subtle">{group.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 5. Pricing */}
      <section className="border-b border-line bg-surface-muted/40">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="font-mono text-[12px] uppercase tracking-[0.14em] text-ink-subtle">
              SIMPLE PRICING
            </span>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">
              清晰透明的首版权益，绝不捆绑未上线功能
            </h2>
            <p className="mt-2 text-[13px] text-ink-muted">
              先用免费赠送的 50 轮完整体验工作台，觉得适合自己再按需补充轻量算力包。
            </p>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-2">
            <div className="flex flex-col justify-between rounded-card border border-line bg-surface p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[15px] font-semibold text-ink">Free 探索体验</h3>
                  <span className="num font-mono text-xl font-semibold text-ink">¥0</span>
                </div>
                <p className="mt-1 text-[12px] text-ink-subtle">邮箱验证通过即享，覆盖全套 8 节点路线</p>
                <ul className="mt-4 space-y-2.5 text-[13px] leading-relaxed text-ink-muted">
                  {[
                    "一次性赠送 50 轮基础苏格拉底教学额度",
                    "存在到期盲区时，每日签到最多领 3 轮复习额度",
                    "云端进度与盲区历史长期保留（不设 7 天截断）",
                  ].map((text) => (
                    <li key={text} className="flex items-start gap-2">
                      <CheckCircle2 aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href="/login"
                className={buttonClass({ variant: "secondary", size: "md", className: "mt-5 w-full" })}
              >
                <span>去邮箱验证领 50 轮</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="flex flex-col justify-between overflow-hidden rounded-card border border-line bg-surface">
              <div className="h-1 w-full bg-brand" />
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h3 className="text-[15px] font-semibold text-ink">轻量算力包</h3>
                      <Badge tone="brand">首版唯一在售</Badge>
                    </div>
                    <div className="text-right">
                      <span className="num font-mono text-xl font-semibold text-ink">¥9.9</span>
                      <span className="ml-1 num font-mono text-[12px] text-ink-subtle">/ 300 轮</span>
                    </div>
                  </div>
                  <p className="mt-1 text-[12px] text-ink-subtle">一次性补充算力，不设额度到期日</p>
                  <ul className="mt-4 space-y-2.5 text-[13px] leading-relaxed text-ink-muted">
                    {[
                      "额外增加 300 轮基础教学对话与简化复习额度",
                      "失败、超时、取消或评估异常自动释放，绝不扣轮数",
                      "支持兑换码核销与按未消费余额规则申请退款",
                    ].map((text) => (
                      <li key={text} className="flex items-start gap-2">
                        <ShieldCheck aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                        <span>{text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link href="/billing" className={buttonClass({ size: "md", className: "mt-5 w-full" })}>
                  <span>查看算力包与兑换入口</span>
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}