import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  Ban,
  Brain,
  CheckCircle2,
  Code2,
  Compass,
  GitBranch,
  KeyRound,
  MessageCircleQuestion,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { HeroTechBackground } from "@/components/AmbientTechBackground";
import { HeroInteractiveTrial } from "@/components/home/HeroInteractiveTrial";
import { HomeFinalCta } from "@/components/home/HomeFinalCta";
import { HomeScrollOrchestrator, type HomeStageMeta } from "@/components/home/HomeScrollStage";
import { ButtonLink } from "@/components/ui/Button";
import { PageContainer } from "@/components/ui/PageContainer";
import { Reveal } from "@/components/ui/Reveal";

const HOME_STAGES: readonly HomeStageMeta[] = [
  { id: "stage-hero", code: "01", label: "领航" },
  { id: "stage-try", code: "02", label: "体验" },
  { id: "method", code: "03", label: "方法" },
  { id: "stage-start", code: "04", label: "起航" },
];

const SOCRATIC_PILLARS = [
  {
    badge: "绝不剧透代码",
    title: "先定级，再引导你自己想通",
    description: "按真实作答定位卡点并逐层反问，带你自己推导出核心边界。",
    icon: MessageCircleQuestion,
    toneClass: "bg-brand-soft text-brand-ink border-brand-line",
  },
  {
    badge: "三维验证过关",
    title: "概念 + 边界 + 实战全过才解锁",
    description: "原理口述、边界反例与沙盒实操三项验证通过，才能进入下一关口。",
    icon: ShieldCheck,
    toneClass: "bg-teal-soft text-teal border-teal-line",
  },
  {
    badge: "1 → 3 → 7 → 14 天",
    title: "误区入库，按间隔变式清零",
    description: "卡点自动生成变式抽查题并排入复习日程，换道新题依然能做对。",
    icon: Brain,
    toneClass: "bg-violet-soft text-violet border-violet-line",
  },
];

const LEARNING_STEPS = [
  {
    step: "01",
    title: "选领域 · 3 题秒测摸底",
    description: "覆盖 14 大主流学科并支持自定义方向，快速测出真实薄弱点与专属起点。",
    icon: Compass,
  },
  {
    step: "02",
    title: "AI 编排当前阶段知识树",
    description: "跳过已掌握基础，仅保留当下最关键的 5～6 个前置关口与配套模板。",
    icon: GitBranch,
  },
  {
    step: "03",
    title: "追问带练 · 沙盒实操 · 复查清零",
    description: "对话推演与浏览器真跑代码并行，暴露的盲区自动排入 1→3→7→14 天队列。",
    icon: MessageCircleQuestion,
  },
];

const SANDBOX_RUNTIMES = [
  { name: "SQLite WASM", note: "本地全真建表执行" },
  { name: "Pyodide Python", note: "浏览器真跑解释器" },
  { name: "JS 隔离沙盒", note: "覆盖多学科实战" },
] as const;

const DISCIPLINE_TAGS = [
  "SQL 与关系数据库",
  "Python 编程",
  "Go 并发后端",
  "Java 与 Spring",
  "Node.js API",
  "HTML / CSS / JS",
  "React 与 TS",
  "C / C++ 内存模型",
  "Rust 所有权",
  "数据结构与算法",
  "计算机网络",
  "操作系统与 Linux",
  "大模型与 Agent",
  "Git 与工程部署",
] as const;

const TRUST_GUARANTEES = [
  {
    icon: Sparkles,
    title: "免登录赠 15 轮真实 AI 对话",
    description: "打开即测即学，定级摸底与本地代码沙盒运行均不消耗体验轮次。",
  },
  {
    icon: Code2,
    title: "浏览器真跑 · 密钥零落盘",
    description: "代码在本地沙盒直接执行出结果；自备 API Key 仅存当前浏览器内存。",
  },
  {
    icon: KeyRound,
    title: "盲区沉淀 · 独立变式抽查",
    description: "历史卡点隔日换题反问复查，确保从“看懂”迈向独立迁移掌握。",
  },
] as const;

export default function HomePage() {
  return (
    <HomeScrollOrchestrator stages={HOME_STAGES}>
      {/* 第 1 屏：无宽限全屏主舞台（内置可互动漂浮计算机图标画布） */}
      <section
        id="stage-hero"
        data-home-stage="0"
        className="relative isolate flex items-center overflow-hidden bg-hero-bg text-hero-ink shadow-[0_24px_60px_-28px_rgba(12,24,58,0.45)] lg:min-h-[calc(100svh-var(--nav-h))]"
        aria-labelledby="home-heading"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_80%_18%,var(--matu-hero-glow)_0%,transparent_58%),linear-gradient(132deg,var(--matu-hero-bg)_42%,var(--matu-hero-bg-end)_100%)]"
        />
        <HeroTechBackground />
        <div
          aria-hidden="true"
          className="matu-orb-drift pointer-events-none absolute -top-60 -right-28 -z-10 aspect-square w-[48rem] rounded-full border border-hero-line/35 shadow-[0_0_0_60px_rgba(30,75,224,0.03),0_0_0_120px_rgba(30,75,224,0.015)] max-sm:hidden dark:border-white/10 dark:shadow-[0_0_0_60px_#ffffff07,0_0_0_120px_#ffffff04]"
        />

        <PageContainer
          width="fluid"
          className="grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[minmax(0,0.96fr)_minmax(0,1.04fr)] lg:gap-14 lg:py-8 xl:gap-20 2xl:gap-28"
        >
          <div className="matu-hero-stagger min-w-0">
            <div className="mb-6 inline-flex max-w-full items-center gap-2 rounded-pill border border-hero-line/80 bg-hero-panel/85 px-4 py-1.5 text-xs font-semibold tracking-wide text-hero-ink-accent shadow-xs">
              <span className="size-2 shrink-0 rounded-full bg-hero-dot-2" aria-hidden="true" />
              <span>AI 编程学习平台 · 苏格拉底启发式导师</span>
            </div>

            <h1
              id="home-heading"
              className="font-display text-[clamp(2.4rem,6vw,3.3rem)] leading-[1.12] font-bold tracking-[-0.038em] lg:text-[clamp(2.9rem,4vw,4.55rem)]"
            >
              <span className="block">码途</span>
              <span className="mt-2.5 block text-hero-ink-accent">
                你的编程学习 AI 领航员
              </span>
            </h1>

            <p className="mt-6 max-w-[38rem] text-base leading-[1.8] text-pretty text-hero-ink-soft sm:text-lg">
              3 题摸底定制专属知识树，再用{" "}
              <strong className="font-semibold text-hero-ink">不直接贴答案的苏格拉底追问</strong>{" "}
              与在线代码台带你亲手跑通原理，写完即查、查完即悟。
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <ButtonLink
                href="/setup"
                variant="primary"
                size="lg"
                className="min-h-13 bg-hero-btn-bg px-7 font-display text-[15.5px] font-bold text-hero-btn-ink shadow-pop hover:bg-hero-btn-hover motion-safe:hover:-translate-y-px"
              >
                <Sparkles aria-hidden="true" className="size-4.5" />
                定制我的学习路线
                <ArrowRight aria-hidden="true" className="size-4.5" />
              </ButtonLink>
              <a
                href="#try-socratic"
                className="inline-flex min-h-13 items-center gap-2 rounded-control border border-hero-line bg-hero-panel/75 px-5 py-2.5 text-sm font-semibold text-hero-ink transition-colors hover:border-hero-ink-accent hover:bg-hero-quote"
              >
                10 秒体验启发式追问 <ArrowDown aria-hidden="true" className="size-4" />
              </a>
            </div>

            <dl className="mt-10 grid max-w-2xl grid-cols-3 gap-6 border-t border-hero-line-soft/80 pt-6">
              <div>
                <dt className="text-xs font-medium text-hero-ink-caption">学科与沙盒</dt>
                <dd className="num mt-1.5 font-display text-xl font-bold text-hero-ink sm:text-2xl">
                  14+ <span className="text-xs font-medium text-hero-ink-accent">真跑环境</span>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-hero-ink-caption">三维检验</dt>
                <dd className="num mt-1.5 font-display text-xl font-bold text-hero-ink sm:text-2xl">
                  30·30·40
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-hero-ink-caption">免登录体验</dt>
                <dd className="num mt-1.5 font-display text-xl font-bold text-hero-ink sm:text-2xl">
                  15 轮 <span className="text-xs font-medium text-hero-dot-2">真 AI 追问</span>
                </dd>
              </div>
            </dl>
          </div>

          <figure className="matu-enter matu-hero-parallax min-w-0 overflow-hidden rounded-3xl border border-hero-line bg-hero-panel/95 shadow-elevated transition-[border-color] duration-300 hover:border-hero-ink-accent/60 dark:shadow-[0_28px_68px_-22px_#060c1a]">
            <figcaption className="flex items-center justify-between gap-3 border-b border-hero-line-soft bg-hero-bg/55 px-6 py-4.5 sm:px-8 sm:py-5">
              <span className="inline-flex items-center gap-2.5 font-display text-base font-bold text-hero-ink">
                <MessageCircleQuestion aria-hidden="true" className="size-5 shrink-0 text-hero-dot-1" />
                为什么不像普通 AI 直接贴代码？
              </span>
              <span className="shrink-0 rounded-pill border border-hero-line bg-hero-quote px-3.5 py-1 text-xs font-semibold text-hero-ink-accent">
                苏格拉底启发
              </span>
            </figcaption>

            <div className="matu-hero-rows divide-y divide-hero-line-soft/80">
              <div className="flex items-start gap-3 bg-hero-bg/40 px-6 py-4.5 text-sm leading-[1.75] text-hero-ink-detail sm:px-8 sm:py-5 sm:text-[15px]">
                <Ban aria-hidden="true" className="mt-1 size-4.5 shrink-0 text-[#ff85a6]" />
                <div className="min-w-0">
                  <span className="font-semibold text-hero-ink">普通 AI：</span>
                  直接贴{" "}
                  <code className="rounded bg-hero-quote px-2 py-0.5 font-mono text-[13px] text-hero-ink-accent">
                    WHERE email IS NULL
                  </code>
                  ，看懂就忘，换题仍错。
                </div>
              </div>

              <div className="px-6 py-4.5 sm:px-8 sm:py-5">
                <span className="text-xs font-semibold tracking-wide text-hero-ink-muted">
                  ① 你的第一反应
                </span>
                <p className="mt-1.5 text-[15px] leading-[1.75] text-hero-ink sm:text-base">
                  “写{" "}
                  <code className="rounded bg-hero-quote px-2 py-0.5 font-mono text-[13px] text-hero-ink-accent">
                    WHERE email = NULL
                  </code>{" "}
                  就能查出空邮箱吧？”
                </p>
              </div>

              <div className="bg-hero-quote/90 px-6 py-5 sm:px-8 sm:py-6">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-hero-ink-accent">
                  <Sparkles aria-hidden="true" className="size-3.5 shrink-0" />
                  ② 码途反问（不剧透代码）
                </span>
                <p className="mt-1.5 text-[15px] leading-[1.78] text-hero-ink sm:text-base">
                  “先别急着改——当{" "}
                  <code className="rounded bg-hero-bg/70 px-1.5 py-0.5 font-mono text-[13px] text-hero-ink-accent">
                    email
                  </code>{" "}
                  代表‘未知’的 NULL 时，两个未知用{" "}
                  <code className="rounded bg-hero-bg/70 px-1.5 py-0.5 font-mono text-[13px]">
                    =
                  </code>{" "}
                  比较是 TRUE，还是第三种状态？”
                </p>
              </div>

              <div className="px-6 py-4.5 sm:px-8 sm:py-5">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold tracking-wide text-hero-dot-2">
                  <span>③ 自己推导顿悟 · 盲区自动入库</span>
                  <CheckCircle2 aria-hidden="true" className="size-4.5 shrink-0" />
                </div>
                <p className="mt-1.5 text-[15px] leading-[1.75] text-hero-ink-soft sm:text-base">
                  “原来得到 UNKNOWN 会被 WHERE 过滤，必须用{" "}
                  <code className="rounded bg-hero-quote px-2 py-0.5 font-mono text-[13px] text-hero-ink">
                    IS NULL
                  </code>
                  ！”
                </p>
              </div>
            </div>
          </figure>
        </PageContainer>
      </section>

      {/* 第 2 屏：全宽呼吸感重构（左侧 36% 极简三支柱 + 右侧 64% 大尺度交互演练台） */}
      <section
        id="stage-try"
        data-home-stage="1"
        aria-labelledby="try-heading"
        className="relative isolate flex items-center lg:min-h-[calc(100svh-var(--nav-h))]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_70%_32%_at_50%_0%,color-mix(in_oklab,var(--matu-hero-bg-end)_12%,transparent)_0%,transparent_100%),radial-gradient(ellipse_52%_48%_at_14%_56%,color-mix(in_oklab,var(--matu-accent-teal)_11%,transparent)_0%,transparent_72%)]"
        />
        <PageContainer width="fluid" className="py-12 sm:py-16 lg:py-10">
          <Reveal variant="up" delayMs={40}>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="font-mono text-xs font-semibold tracking-[0.16em] text-brand-ink uppercase">
                  SOCRATIC ENGINE
                </p>
                <h2
                  id="try-heading"
                  className="mt-2 font-display text-[clamp(1.9rem,3.4vw,3rem)] leading-[1.15] font-bold tracking-[-0.035em] text-ink"
                >
                  苏格拉底式追问，如何让你真正学会？
                </h2>
              </div>
              <p className="max-w-lg text-sm leading-relaxed text-ink-muted sm:text-[15px]">
                顺着你的直觉定位误区，用反问与真跑沙盒带你亲手推通原理与边界。
              </p>
            </div>
          </Reveal>

          <div className="mt-8 grid items-center gap-8 lg:grid-cols-[minmax(0,0.35fr)_minmax(0,0.65fr)] lg:gap-10 xl:mt-10 xl:gap-14">
            <ul className="space-y-4">
              {SOCRATIC_PILLARS.map(({ badge, title, description, icon: Icon, toneClass }, idx) => (
                <li key={title}>
                  <Reveal delayMs={120 + idx * 120} variant="left">
                    <div className="matu-glass-strong flex items-start gap-4 rounded-panel border border-line/90 p-5 shadow-card transition-[border-color,box-shadow,transform] duration-300 hover:border-brand-line hover:shadow-elevated motion-safe:hover:translate-x-1 xl:p-6">
                      <span
                        className={`mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-xl border ${toneClass}`}
                      >
                        <Icon aria-hidden="true" className="size-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-display text-base font-bold text-ink">{title}</h3>
                          <span className="num shrink-0 rounded-pill border border-line/85 bg-surface-muted/75 px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted">
                            {badge}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                          {description}
                        </p>
                      </div>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ul>

            <div id="try-socratic" className="min-w-0 scroll-mt-nav">
              <Reveal delayMs={200} variant="right">
                <HeroInteractiveTrial />
              </Reveal>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* 第 3 屏：全宽大气展示舞台（精简文案密度、放大卡片留白与视觉秩序） */}
      <section
        id="method"
        data-home-stage="2"
        aria-labelledby="method-heading"
        className="relative isolate flex scroll-mt-nav items-center lg:min-h-[calc(100svh-var(--nav-h))]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_55%_48%_at_84%_52%,color-mix(in_oklab,var(--matu-accent-violet)_11%,transparent)_0%,transparent_72%)]"
        />
        <PageContainer width="fluid" className="py-12 sm:py-16 lg:py-10">
          <Reveal variant="up" delayMs={40}>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="font-mono text-xs font-semibold tracking-[0.16em] text-brand-ink uppercase">
                  PATHWAY &amp; SANDBOX
                </p>
                <h2
                  id="method-heading"
                  className="mt-2 font-display text-[clamp(1.9rem,3.4vw,3rem)] leading-[1.15] font-bold tracking-[-0.035em] text-ink"
                >
                  三步跑通“定级 → 追问 → 清零盲区”
                </h2>
              </div>
              <p className="max-w-lg text-sm leading-relaxed text-ink-muted sm:text-[15px]">
                只学当下最缺的 5～6 个核心关口，边问边写边在浏览器真跑验证。
              </p>
            </div>
          </Reveal>

          <ol className="mt-8 grid items-stretch gap-5 md:grid-cols-3 md:gap-6 xl:mt-10 xl:gap-8">
            {LEARNING_STEPS.map(({ step, title, description, icon: Icon }, index) => (
              <li key={title} className="h-full">
                <Reveal
                  delayMs={100 + index * 120}
                  variant={index === 0 ? "left" : index === 2 ? "right" : "up"}
                  className="h-full"
                >
                  <div className="matu-glass-strong group/card relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-line/90 p-7 shadow-card transition-[border-color,box-shadow,transform] duration-300 hover:border-brand/45 hover:shadow-elevated motion-safe:hover:-translate-y-0.5 xl:p-9">
                    <span
                      aria-hidden="true"
                      className="num pointer-events-none absolute top-4 right-6 font-display text-6xl font-bold tracking-tighter text-ink/[0.05] select-none xl:text-7xl"
                    >
                      {step}
                    </span>
                    <div>
                      <span className="flex size-12 items-center justify-center rounded-2xl border border-line bg-surface-muted/85 text-ink-muted transition-colors duration-200 group-hover/card:border-brand-line group-hover/card:bg-brand-soft group-hover/card:text-brand-ink">
                        <Icon aria-hidden="true" className="size-6" />
                      </span>
                      <h3 className="mt-6 font-display text-xl font-bold tracking-tight text-ink">
                        {title}
                      </h3>
                      <p className="mt-3 text-sm leading-[1.75] text-ink-muted sm:text-[15px]">
                        {description}
                      </p>
                    </div>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>

          <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,0.4fr)_minmax(0,0.6fr)] xl:mt-8 xl:gap-8">
            <Reveal delayMs={320} variant="left" className="h-full">
              <div className="matu-glass-soft flex h-full flex-col justify-between rounded-3xl border border-line/85 p-6 xl:p-7">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-ink">浏览器原生沙盒引擎</h3>
                  <span className="rounded-pill border border-teal-line bg-teal-soft px-3 py-0.5 text-xs font-semibold text-teal">
                    免装即跑
                  </span>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {SANDBOX_RUNTIMES.map((rt) => (
                    <div
                      key={rt.name}
                      className="rounded-2xl border border-line/80 bg-surface/85 px-4 py-3.5"
                    >
                      <p className="font-mono text-xs font-bold text-brand-ink">{rt.name}</p>
                      <p className="mt-1 text-xs text-ink-muted">{rt.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>

            <Reveal delayMs={390} variant="right" className="h-full">
              <div className="matu-glass-strong flex h-full flex-col justify-between rounded-3xl border border-line/90 p-6 xl:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-ink">
                    14 大学科全覆盖（+ 自定义任意方向）
                  </h3>
                  <Link
                    href="/setup"
                    prefetch={false}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-ink hover:underline"
                  >
                    选择方向开始摸底 <ArrowRight aria-hidden="true" className="size-3.5" />
                  </Link>
                </div>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  {DISCIPLINE_TAGS.map((tag) => (
                    <Link
                      key={tag}
                      href="/setup"
                      prefetch={false}
                      className="inline-flex min-h-9 items-center rounded-pill border border-line/85 bg-surface/90 px-3.5 py-1 text-xs font-medium text-ink-muted transition-colors hover:border-brand-line hover:bg-brand-soft hover:text-brand-ink"
                    >
                      {tag}
                    </Link>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </PageContainer>
      </section>

      {/* 第 4 屏：聚光收口大舞台 + 三栏清爽体验保障 */}
      <section
        id="stage-start"
        data-home-stage="3"
        aria-labelledby="start-heading"
        className="relative isolate flex items-center lg:min-h-[calc(100svh-var(--nav-h)-4.75rem)]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_62%_56%_at_50%_46%,color-mix(in_oklab,var(--matu-brand)_14%,transparent)_0%,transparent_72%)]"
        />
        <PageContainer width="fluid" className="py-12 sm:py-16 lg:py-10">
          <Reveal variant="scale" delayMs={50}>
            <div className="matu-glass-strong overflow-hidden rounded-3xl border border-line/90 p-8 shadow-elevated sm:p-12 xl:p-16">
              <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
                <div className="max-w-3xl">
                  <p className="font-mono text-xs font-semibold tracking-[0.16em] text-brand-ink uppercase">
                    READY TO START
                  </p>
                  <h2
                    id="start-heading"
                    className="mt-2.5 font-display text-[clamp(1.75rem,3vw,2.75rem)] leading-tight font-bold tracking-[-0.03em] text-ink"
                  >
                    准备好开启你的专属学习路线了吗？
                  </h2>
                  <p className="mt-3.5 text-sm leading-relaxed text-ink-muted sm:text-base">
                    3 题摸底立即生成本阶段知识树与浏览器真跑沙盒，写完即查、查完即悟。
                  </p>
                </div>
                <HomeFinalCta />
              </div>
            </div>
          </Reveal>

          <ul className="mt-6 grid gap-5 md:grid-cols-3 md:gap-6 xl:mt-8 xl:gap-8">
            {TRUST_GUARANTEES.map(({ icon: Icon, title, description }, idx) => (
              <li key={title} className="h-full">
                <Reveal delayMs={150 + idx * 120} variant="up" className="h-full">
                  <div className="matu-glass-soft flex h-full items-start gap-4 rounded-3xl border border-line/85 p-6 shadow-card xl:p-7">
                    <span className="mt-0.5 flex size-10.5 shrink-0 items-center justify-center rounded-2xl border border-brand-line bg-brand-soft text-brand-ink">
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-bold text-ink">{title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-ink-muted">{description}</p>
                    </div>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </PageContainer>
      </section>
    </HomeScrollOrchestrator>
  );
}
