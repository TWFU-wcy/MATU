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
    description: "顺着真实作答定位卡点，逐层反问带你亲手推导出核心边界。",
    footer: "把“被动抄代码”改成“自己推通原理”",
    icon: MessageCircleQuestion,
    toneClass: "bg-brand-soft text-brand-ink border-brand-line",
    glowClass: "from-brand/10 via-transparent to-transparent",
  },
  {
    badge: "三维验证过关",
    title: "概念 + 边界 + 实战全过才解锁",
    description: "原理口述、反例辨析与沙盒实操三项验证通过，方能进阶下一关口。",
    footer: "30% 概念 · 30% 边界 · 40% 沙盒实操",
    icon: ShieldCheck,
    toneClass: "bg-teal-soft text-teal border-teal-line",
    glowClass: "from-teal/10 via-transparent to-transparent",
  },
  {
    badge: "1 → 3 → 7 → 14 天",
    title: "误区自动入库，按节奏复查清零",
    description: "卡点自动生成变式抽查题并排入复习日程，换道新题依然能做对。",
    footer: "独立变式过关才算真正掌握",
    icon: Brain,
    toneClass: "bg-violet-soft text-violet border-violet-line",
    glowClass: "from-violet/10 via-transparent to-transparent",
  },
];

const LEARNING_STEPS = [
  {
    step: "01",
    tag: "0 轮次诊断",
    title: "选领域 · 3 题秒测摸底",
    description: "覆盖 14 大主流学科并支持自定义学习方向，3 题精准定位薄弱点与合适起点。",
    footer: "14 学科本地秒出题 · 自定义主题 AI 生成",
    icon: Compass,
    glowClass: "from-brand/12 via-brand/4 to-transparent",
  },
  {
    step: "02",
    tag: "5～6 核心关口",
    title: "AI 编排当前阶段知识树",
    description: "自动跳过已掌握基础概念，聚焦当下最关键的前置依赖关口与在线代码台模板。",
    footer: "严格前置图谱 · 杜绝跳级瞎猜",
    icon: GitBranch,
    glowClass: "from-teal/12 via-teal/4 to-transparent",
  },
  {
    step: "03",
    tag: "间隔变式复查",
    title: "追问带练 · 沙盒实操 · 盲区清零",
    description: "对话推演与浏览器真跑验证同步推进，暴露出的误区自动沉淀为复习队列。",
    footer: "SQL / Python / JS 真跑 + 1→14 天复查",
    icon: MessageCircleQuestion,
    glowClass: "from-violet/12 via-violet/4 to-transparent",
  },
];

const SANDBOX_RUNTIMES = [
  { name: "SQLite WASM", tag: "真建表", note: "本地建表与 NULL 边界真跑" },
  { name: "Pyodide Python", tag: "真解释器", note: "浏览器端直跑（运行时需联网加载）" },
  { name: "JS 隔离沙盒", tag: "前端/算法", note: "系统/网络等学科走 AI 推演验证" },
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
    tag: "零门槛启程",
    icon: Sparkles,
    title: "免登录赠 15 轮真实 AI 对话",
    description: "打开网页即可测水平定制路线，摸底与本地沙盒运行均不消耗体验轮次。",
  },
  {
    tag: "安全与隐私",
    icon: Code2,
    title: "浏览器真跑 · 密钥零落盘",
    description: "代码在本地沙盒直接执行出结果；自备 API Key 仅存当前浏览器内存。",
  },
  {
    tag: "迁移掌握",
    icon: KeyRound,
    title: "盲区沉淀 · 独立变式抽查",
    description: "历史卡点隔日换题反问复查，确保从“看懂代码”真正走向独立迁移。",
  },
] as const;

export default function HomePage() {
  return (
    <HomeScrollOrchestrator stages={HOME_STAGES}>
      {/* 第 1 屏：深浅色分明对比主舞台 + 「苏格拉底启发」立牌与右上角艺术序号 */}
      <section
        id="stage-hero"
        data-home-stage="0"
        className="relative isolate flex flex-col overflow-hidden bg-hero-bg text-hero-ink shadow-[0_24px_60px_-28px_rgba(12,24,58,0.45)] lg:min-h-[calc(100svh-var(--nav-h))]"
        aria-labelledby="home-heading"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_80%_18%,var(--matu-hero-glow)_0%,transparent_58%),linear-gradient(132deg,var(--matu-hero-bg)_42%,var(--matu-hero-bg-end)_100%)]"
        />
        <HeroTechBackground />
        <div
          aria-hidden="true"
          className="matu-orb-drift pointer-events-none absolute -top-60 -right-28 -z-10 aspect-square w-[50rem] rounded-full border border-hero-line/35 shadow-[0_0_0_60px_rgba(30,75,224,0.03),0_0_0_120px_rgba(30,75,224,0.015)] max-sm:hidden dark:border-white/10 dark:shadow-[0_0_0_60px_#ffffff07,0_0_0_120px_#ffffff04]"
        />

        <PageContainer
          width="fluid"
          className="flex flex-1 flex-col justify-between gap-8 py-10 sm:py-14 lg:py-12 xl:py-14"
        >
          <div className="grid flex-1 items-stretch gap-10 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-14 xl:gap-20 2xl:gap-24">
            <div className="matu-hero-stagger flex min-w-0 flex-col justify-between gap-8 pt-3 sm:pt-4">
              <div className="my-auto pt-3 lg:pt-6">
                <h1 id="home-heading" className="font-display font-bold">
                  <span className="block text-[clamp(3.5rem,9vw,4.9rem)] leading-[1.02] tracking-[-0.045em] lg:text-[clamp(4.75rem,6.2vw,6.75rem)]">
                    码途
                  </span>
                  <span className="mt-4 block whitespace-nowrap text-[clamp(1.22rem,4.4vw,2.1rem)] leading-[1.18] tracking-[-0.025em] text-hero-ink-accent sm:text-[clamp(2rem,2.85vw,3.35rem)]">
                    你的编程学习 AI 领航员
                  </span>
                </h1>

                <p className="mt-7 max-w-[44rem] text-[17px] leading-[1.82] text-pretty text-hero-ink-soft sm:text-xl xl:text-[21px]">
                  3 题测水平定制专属知识树，再用{" "}
                  <strong className="font-semibold text-hero-ink">不直接贴答案的苏格拉底追问</strong>{" "}
                  与在线代码台带你亲手跑通原理，写完即查、查完即悟。
                </p>

                <div className="mt-9 flex flex-col gap-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
                  <ButtonLink
                    href="/setup"
                    variant="primary"
                    size="lg"
                    className="h-14 w-full justify-center gap-2 rounded-control border border-transparent bg-hero-btn-bg px-7 font-display text-[15.5px] font-bold text-hero-btn-ink shadow-pop hover:bg-hero-btn-hover motion-safe:hover:-translate-y-px sm:w-auto sm:min-w-[15rem] sm:text-base"
                  >
                    <Sparkles aria-hidden="true" className="size-4.5 shrink-0" />
                    <span>定制我的学习路线</span>
                    <ArrowRight aria-hidden="true" className="size-4.5 shrink-0" />
                  </ButtonLink>
                  <a
                    href="#stage-try"
                    className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-control border border-hero-line bg-hero-panel/75 px-7 font-display text-[15.5px] font-bold text-hero-ink transition-colors hover:border-hero-ink-accent hover:bg-hero-quote sm:w-auto sm:min-w-[15rem] sm:text-base"
                  >
                    <span>10 秒体验启发式追问</span>
                    <ArrowDown aria-hidden="true" className="size-4.5 shrink-0" />
                  </a>
                </div>
              </div>

              <dl className="grid max-w-2xl grid-cols-3 gap-3 border-t border-hero-line-soft/80 pt-6 pb-0.5 sm:gap-6">
                <div>
                  <dt className="text-xs font-medium text-hero-ink-caption sm:text-[15px]">
                    学科与真跑沙盒
                  </dt>
                  <dd className="num mt-1.5 font-display text-[19px] font-bold whitespace-nowrap text-hero-ink sm:mt-2 sm:text-3xl xl:text-4xl">
                    14+ <span className="text-xs font-semibold text-hero-ink-accent sm:text-base">方向</span>
                  </dd>
                  <p className="mt-1.5 hidden text-[13px] text-hero-ink-muted sm:block sm:text-sm">
                    SQL · Python · JS 免装运行
                  </p>
                </div>
                <div>
                  <dt className="text-xs font-medium text-hero-ink-caption sm:text-[15px]">
                    三维掌握检验
                  </dt>
                  <dd className="num mt-1.5 font-display text-[19px] font-bold whitespace-nowrap text-hero-ink sm:mt-2 sm:text-3xl xl:text-4xl">
                    30·30·40
                  </dd>
                  <p className="mt-1.5 hidden text-[13px] text-hero-ink-muted sm:block sm:text-sm">
                    概念 · 边界 · 实操逐关过关
                  </p>
                </div>
                <div>
                  <dt className="text-xs font-medium text-hero-ink-caption sm:text-[15px]">
                    免登录即刻开跑
                  </dt>
                  <dd className="num mt-1.5 font-display text-[19px] font-bold whitespace-nowrap text-hero-ink sm:mt-2 sm:text-3xl xl:text-4xl">
                    15 轮 <span className="text-xs font-semibold text-hero-dot-2 sm:text-base">真 AI</span>
                  </dd>
                  <p className="mt-1.5 hidden text-[13px] text-hero-ink-muted sm:block sm:text-sm">
                    定级测验与沙盒零消耗
                  </p>
                </div>
              </dl>
            </div>

            {/* 右侧：外置字体立牌「苏格拉底启发」+ 每一栏右上角不遮挡文字的渐变艺术序号 */}
            <figure className="matu-enter matu-hero-parallax relative flex min-w-0 flex-col pt-6 sm:pt-5">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-3.5 right-5 z-20 flex flex-col items-end select-none sm:-top-4 sm:right-9"
              >
                <span className="font-display text-[1.75rem] leading-none font-extrabold tracking-[-0.03em] text-hero-ink drop-shadow-[0_6px_18px_rgba(10,22,58,0.68)] sm:text-[2.25rem] xl:text-[2.65rem]">
                  苏格拉底启发
                </span>
                <span className="mt-1.5 h-[3px] w-full rounded-full bg-gradient-to-r from-hero-ink-accent via-hero-dot-2 to-hero-ink-accent shadow-[0_2px_10px_rgba(94,224,169,0.45)]" />
              </div>

              <div className="flex flex-1 flex-col justify-between overflow-hidden rounded-3xl border border-hero-line bg-hero-panel/95 shadow-elevated transition-[border-color] duration-300 hover:border-hero-ink-accent/60 dark:shadow-[0_28px_68px_-22px_#060c1a]">
                <figcaption className="flex items-center justify-between gap-3 border-b border-hero-line-soft bg-hero-bg/55 px-7 py-5 sm:px-9 sm:py-6">
                  <span className="inline-flex items-center gap-3 font-display text-lg font-bold text-hero-ink sm:text-xl xl:text-[22px]">
                    <MessageCircleQuestion aria-hidden="true" className="size-6 shrink-0 text-hero-dot-1" />
                    为什么不像普通 AI 直接贴代码？
                  </span>
                </figcaption>

                <div className="matu-hero-rows grid flex-1 divide-y divide-hero-line-soft/80">
                  <div className="flex items-center gap-3.5 bg-hero-bg/45 px-7 py-5 sm:px-9 sm:py-6">
                    <Ban aria-hidden="true" className="size-5.5 shrink-0 text-[#ff85a6]" />
                    <div className="min-w-0 text-[16.5px] leading-[1.7] text-hero-ink-detail sm:text-[18.5px]">
                      <span className="font-bold text-hero-ink">普通 AI：</span>
                      直接贴出{" "}
                      <code className="rounded-md bg-hero-quote px-2.5 py-0.5 font-mono text-sm font-semibold text-hero-ink-accent sm:text-base">
                        WHERE email IS NULL
                      </code>
                      ，看懂就忘，换题仍错。
                    </div>
                  </div>

                  <div className="relative flex flex-col justify-center overflow-hidden px-7 py-5 sm:px-9 sm:py-6">
                    <span
                      aria-hidden="true"
                      className="num pointer-events-none absolute -top-1 right-6 bg-gradient-to-b from-hero-ink-accent/28 via-hero-ink/10 to-transparent bg-clip-text font-display text-[4.5rem] leading-[0.86] font-bold tracking-tighter text-transparent select-none sm:right-8 sm:text-[5.5rem]"
                    >
                      01
                    </span>
                    <span className="relative z-10 pr-20 text-sm font-bold tracking-wide text-hero-ink-muted sm:pr-24 sm:text-[15px]">
                      你的第一反应
                    </span>
                    <p className="relative z-10 mt-2.5 pr-16 font-display text-[17px] leading-[1.7] font-medium text-hero-ink sm:pr-22 sm:text-[19px]">
                      “写{" "}
                      <code className="rounded-md bg-hero-quote px-2.5 py-0.5 font-mono text-[15px] font-semibold text-hero-ink-accent sm:text-base">
                        WHERE email = NULL
                      </code>{" "}
                      就能查出空邮箱吧？”
                    </p>
                  </div>

                  <div className="relative flex flex-col justify-center overflow-hidden border-l-4 border-l-hero-ink-accent bg-hero-quote/92 px-7 py-6 sm:px-9 sm:py-7">
                    <span
                      aria-hidden="true"
                      className="num pointer-events-none absolute -top-1 right-6 bg-gradient-to-b from-hero-ink-accent/34 via-hero-ink/12 to-transparent bg-clip-text font-display text-[4.5rem] leading-[0.86] font-bold tracking-tighter text-transparent select-none sm:right-8 sm:text-[5.5rem]"
                    >
                      02
                    </span>
                    <span className="relative z-10 inline-flex items-center gap-2 pr-20 text-sm font-bold tracking-wide text-hero-ink-accent sm:pr-24 sm:text-[15px]">
                      <Sparkles aria-hidden="true" className="size-4.5 shrink-0" />
                      码途反问（绝不剧透代码）
                    </span>
                    <p className="relative z-10 mt-2.5 pr-16 font-display text-[17.5px] leading-[1.75] font-semibold text-hero-ink sm:pr-22 sm:text-[20.5px]">
                      “先别急着改——当{" "}
                      <code className="rounded-md bg-hero-bg/75 px-2 py-0.5 font-mono text-[15px] font-bold text-hero-ink-accent sm:text-[17px]">
                        email
                      </code>{" "}
                      代表‘未知’的 NULL 时，两个未知用{" "}
                      <code className="rounded-md bg-hero-bg/75 px-2 py-0.5 font-mono text-[15px] font-bold sm:text-[17px]">
                        =
                      </code>{" "}
                      比较是 TRUE，还是第三种状态？”
                    </p>
                  </div>

                  <div className="relative flex flex-col justify-center overflow-hidden px-7 py-5 sm:px-9 sm:py-6">
                    <span
                      aria-hidden="true"
                      className="num pointer-events-none absolute -top-1 right-6 bg-gradient-to-b from-hero-dot-2/30 via-hero-dot-2/10 to-transparent bg-clip-text font-display text-[4.5rem] leading-[0.86] font-bold tracking-tighter text-transparent select-none sm:right-8 sm:text-[5.5rem]"
                    >
                      03
                    </span>
                    <div className="relative z-10 inline-flex items-center gap-2 pr-20 text-sm font-bold tracking-wide text-hero-dot-2 sm:pr-24 sm:text-[15px]">
                      <span>自己推导顿悟 · 盲区自动入库</span>
                      <CheckCircle2 aria-hidden="true" className="size-4.5 shrink-0" />
                    </div>
                    <p className="relative z-10 mt-2.5 pr-16 font-display text-[17px] leading-[1.7] font-medium text-hero-ink-soft sm:pr-22 sm:text-[19px]">
                      “原来得到 UNKNOWN 会被 WHERE 过滤，必须用{" "}
                      <code className="rounded-md bg-hero-quote px-2.5 py-0.5 font-mono text-[15px] font-semibold text-hero-ink sm:text-base">
                        IS NULL
                      </code>
                      ！”
                    </p>
                  </div>
                </div>
              </div>
            </figure>
          </div>
        </PageContainer>
      </section>

      {/* 第 2 屏：去掉多余背景数字、放大卡片提示文字与交互演练台全卡片字体 */}
      <section
        id="stage-try"
        data-home-stage="1"
        aria-labelledby="try-heading"
        className="relative isolate flex scroll-mt-nav flex-col lg:min-h-[calc(100svh-var(--nav-h))]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_70%_32%_at_50%_0%,color-mix(in_oklab,var(--matu-hero-bg-end)_12%,transparent)_0%,transparent_100%),radial-gradient(ellipse_52%_48%_at_14%_56%,color-mix(in_oklab,var(--matu-accent-teal)_11%,transparent)_0%,transparent_72%)]"
        />
        <PageContainer
          width="fluid"
          className="flex flex-1 flex-col justify-center gap-6 py-10 sm:py-14 lg:py-8 xl:gap-7 xl:py-12"
        >
          <Reveal variant="up" delayMs={40}>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="font-mono text-sm font-semibold tracking-[0.16em] text-brand-ink uppercase">
                  SOCRATIC ENGINE
                </p>
                <h2
                  id="try-heading"
                  className="mt-2 font-display text-[clamp(2rem,3.4vw,3.15rem)] leading-[1.15] font-bold tracking-[-0.035em] text-ink"
                >
                  苏格拉底式追问，如何让你真正学会？
                </h2>
              </div>
              <p className="max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">
                顺着你的直觉定位误区，用反问与真跑沙盒带你亲手推通原理与边界。
              </p>
            </div>
          </Reveal>

          <div className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,0.36fr)_minmax(0,0.64fr)] lg:gap-9 xl:gap-12">
            <ul className="flex flex-col justify-between gap-3.5 xl:gap-4">
              {SOCRATIC_PILLARS.map(
                ({ badge, title, description, footer, icon: Icon, toneClass, glowClass }, idx) => (
                  <li key={title} className="flex flex-1 flex-col">
                    <Reveal delayMs={120 + idx * 120} variant="left" className="flex flex-1 flex-col">
                      <div className="matu-glass-strong relative flex flex-1 flex-col justify-between overflow-hidden rounded-3xl border border-line/90 p-5 shadow-card transition-[border-color,box-shadow,transform] duration-300 hover:border-brand-line hover:shadow-elevated motion-safe:hover:translate-x-1 xl:p-6">
                        <div
                          aria-hidden="true"
                          className={`pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br ${glowClass}`}
                        />

                        <div className="flex items-center justify-between gap-3">
                          <span
                            className={`flex size-10.5 shrink-0 items-center justify-center rounded-2xl border ${toneClass}`}
                          >
                            <Icon aria-hidden="true" className="size-5.5" />
                          </span>
                          <span className="num rounded-pill border border-line/85 bg-surface-muted/80 px-3.5 py-1 text-[13px] font-semibold text-ink-muted sm:text-sm">
                            {badge}
                          </span>
                        </div>

                        <div className="mt-3">
                          <h3 className="font-display text-lg font-bold tracking-tight text-ink sm:text-xl xl:text-[21px]">
                            {title}
                          </h3>
                          <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink-muted sm:text-[15.5px]">
                            {description}
                          </p>
                        </div>

                        <p className="mt-3 border-t border-line/70 pt-3 text-sm font-semibold text-brand-ink sm:text-[15px]">
                          {footer}
                        </p>
                      </div>
                    </Reveal>
                  </li>
                )
              )}
            </ul>

            <div id="try-socratic" className="flex min-w-0 scroll-mt-nav flex-col">
              <Reveal delayMs={200} variant="right" className="flex flex-1 flex-col">
                <HeroInteractiveTrial className="flex-1" />
              </Reveal>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* 第 3 屏：全盘放大文字与清晰分层 + 超大艺术编号 */}
      <section
        id="method"
        data-home-stage="2"
        aria-labelledby="method-heading"
        className="relative isolate flex scroll-mt-nav flex-col lg:min-h-[calc(100svh-var(--nav-h))]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_55%_48%_at_84%_52%,color-mix(in_oklab,var(--matu-accent-violet)_11%,transparent)_0%,transparent_72%)]"
        />
        <PageContainer
          width="fluid"
          className="flex flex-1 flex-col justify-between gap-7 py-12 sm:py-16 lg:py-12 xl:py-14"
        >
          <Reveal variant="up" delayMs={40}>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="font-mono text-sm font-semibold tracking-[0.16em] text-brand-ink uppercase">
                  PATHWAY &amp; SANDBOX
                </p>
                <h2
                  id="method-heading"
                  className="mt-2 font-display text-[clamp(2rem,3.4vw,3.15rem)] leading-[1.15] font-bold tracking-[-0.035em] text-ink"
                >
                  三步跑通“定级 → 追问 → 清零盲区”
                </h2>
              </div>
              <p className="max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">
                只学当下最缺的 5～6 个核心关口，边问边写边在浏览器真跑验证。
              </p>
            </div>
          </Reveal>

          <ol className="grid flex-1 items-stretch gap-5 md:grid-cols-3 md:gap-6 xl:gap-8">
            {LEARNING_STEPS.map(
              ({ step, tag, title, description, footer, icon: Icon, glowClass }, index) => (
                <li key={title} className="flex flex-col">
                  <Reveal
                    delayMs={100 + index * 120}
                    variant={index === 0 ? "left" : index === 2 ? "right" : "up"}
                    className="flex flex-1 flex-col"
                  >
                    <div className="matu-glass-strong group/card relative flex flex-1 flex-col justify-between overflow-hidden rounded-3xl border border-line/90 p-6 shadow-card transition-[border-color,box-shadow,transform] duration-300 hover:border-brand/45 hover:shadow-elevated motion-safe:hover:-translate-y-0.5 sm:p-8 xl:p-10">
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-0 -z-10 bg-gradient-to-bl ${glowClass}`}
                      />
                      <span
                        aria-hidden="true"
                        className="num pointer-events-none absolute -top-2 right-5 bg-gradient-to-b from-brand/24 via-ink/10 to-transparent bg-clip-text font-display text-[5.5rem] leading-[0.88] font-bold tracking-tighter text-transparent select-none sm:text-[8.5rem] xl:text-[10.5rem]"
                      >
                        {step}
                      </span>

                      <div className="relative flex items-center gap-3">
                        <span className="flex size-13 items-center justify-center rounded-2xl border border-line bg-surface-muted/85 text-ink-muted transition-colors duration-200 group-hover/card:border-brand-line group-hover/card:bg-brand-soft group-hover/card:text-brand-ink">
                          <Icon aria-hidden="true" className="size-6" />
                        </span>
                        <span className="inline-flex rounded-pill border border-line/85 bg-surface/85 px-3.5 py-1 font-mono text-[13px] font-semibold text-brand-ink sm:text-sm">
                          {tag}
                        </span>
                      </div>

                      <div className="relative mt-10 xl:mt-12">
                        <h3 className="font-display text-2xl leading-[1.2] font-bold tracking-tight text-ink sm:text-[26px] xl:text-[30px]">
                          {title}
                        </h3>
                        <p className="mt-3.5 text-base leading-[1.8] text-ink-muted sm:text-[17px]">
                          {description}
                        </p>
                        <div className="mt-6 flex items-center gap-2 border-t border-line/70 pt-4 text-sm font-semibold text-brand-ink sm:text-[15px]">
                          <CheckCircle2 aria-hidden="true" className="size-4.5 shrink-0 text-success" />
                          <span>{footer}</span>
                        </div>
                      </div>
                    </div>
                  </Reveal>
                </li>
              )
            )}
          </ol>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)] xl:gap-8">
            <Reveal delayMs={320} variant="left" className="flex flex-col">
              <div className="matu-glass-soft flex flex-1 flex-col justify-between rounded-3xl border border-line/85 p-6 sm:p-7 xl:p-8">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-ink sm:text-xl">浏览器原生沙盒引擎</h3>
                  <span className="rounded-pill border border-teal-line bg-teal-soft px-3.5 py-1 text-[13px] font-semibold text-teal">
                    免装即跑
                  </span>
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  {SANDBOX_RUNTIMES.map((rt) => (
                    <div
                      key={rt.name}
                      className="rounded-2xl border border-line/80 bg-surface/85 px-4 py-4"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <p className="font-mono text-sm font-bold text-brand-ink sm:text-[15px]">{rt.name}</p>
                        <span className="text-xs font-semibold text-teal">{rt.tag}</span>
                      </div>
                      <p className="mt-2 text-[13.5px] leading-relaxed text-ink-muted sm:text-sm">{rt.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>

            <Reveal delayMs={390} variant="right" className="flex flex-col">
              <div className="matu-glass-strong flex flex-1 flex-col justify-between rounded-3xl border border-line/90 p-6 sm:p-7 xl:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-ink sm:text-xl">
                    14 大学科全覆盖（+ 自定义任意方向）
                  </h3>
                  <Link
                    href="/setup"
                    prefetch={false}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-brand-ink hover:underline"
                  >
                    选择方向开始摸底 <ArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                </div>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  {DISCIPLINE_TAGS.map((tag) => (
                    <Link
                      key={tag}
                      href="/setup"
                      prefetch={false}
                      className="inline-flex min-h-10 items-center rounded-pill border border-line/85 bg-surface/90 px-4.5 py-1.5 text-sm font-medium text-ink-muted transition-colors hover:border-brand-line hover:bg-brand-soft hover:text-brand-ink"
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

      {/* 第 4 屏：去掉保障卡多余数字并放大全屏字体 */}
      <section
        id="stage-start"
        data-home-stage="3"
        aria-labelledby="start-heading"
        className="relative isolate flex flex-col lg:min-h-[calc(100svh-var(--nav-h)-4.75rem)]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_62%_56%_at_50%_46%,color-mix(in_oklab,var(--matu-brand)_14%,transparent)_0%,transparent_72%)]"
        />
        <PageContainer
          width="fluid"
          className="flex flex-1 flex-col justify-between gap-7 py-8 sm:py-14 lg:py-12 xl:py-14"
        >
          <Reveal variant="scale" delayMs={50} className="flex flex-1 flex-col">
            <div className="matu-glass-strong relative flex flex-1 flex-col justify-center overflow-hidden rounded-[2rem] border border-line/90 p-8 shadow-elevated sm:p-12 xl:p-16">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-36 -right-24 aspect-square w-[38rem] rounded-full border border-brand/12 shadow-[0_0_0_64px_color-mix(in_oklab,var(--matu-brand)_4%,transparent),0_0_0_128px_color-mix(in_oklab,var(--matu-accent-teal)_3%,transparent)] max-md:hidden"
              />
              <div className="relative grid items-stretch gap-10 lg:grid-cols-[minmax(0,1.18fr)_minmax(23rem,0.82fr)] lg:gap-12 xl:gap-16">
                <div className="flex min-w-0 flex-col justify-center">
                  <div>
                    <p className="font-mono text-sm font-semibold tracking-[0.16em] text-brand-ink uppercase">
                      READY TO START
                    </p>
                    <h2
                      id="start-heading"
                      className="mt-3 font-display text-[clamp(2.15rem,3.6vw,3.55rem)] leading-[1.15] font-bold tracking-[-0.032em] text-ink"
                    >
                      <span className="block">准备好开启你的</span>
                      <span className="mt-1.5 block text-brand-ink">专属学习路线了吗？</span>
                    </h2>
                    <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-muted sm:text-xl">
                      3 题摸底立即生成本阶段知识树与浏览器真跑沙盒，写完即查、查完即悟。
                    </p>
                  </div>
                  <div className="mt-6 flex flex-wrap gap-3 text-sm font-semibold text-ink-muted">
                    {["3 题定级 · 0 轮次消耗", "不剧透代码式反问", "浏览器真跑沙盒", "1→3→7→14 天变式复查"].map(
                      (item) => (
                        <span
                          key={item}
                          className="rounded-pill border border-line/85 bg-surface/85 px-4 py-1.5"
                        >
                          {item}
                        </span>
                      )
                    )}
                  </div>
                </div>
                <HomeFinalCta />
              </div>
            </div>
          </Reveal>

          <ul className="grid gap-5 md:grid-cols-3 md:gap-6 xl:gap-8">
            {TRUST_GUARANTEES.map(({ tag, icon: Icon, title, description }, idx) => (
              <li key={title} className="flex flex-col">
                <Reveal delayMs={150 + idx * 120} variant="up" className="flex flex-1 flex-col">
                  <div className="matu-glass-soft relative flex flex-1 flex-col justify-between overflow-hidden rounded-3xl border border-line/85 p-6 shadow-card xl:p-8">
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex size-11.5 shrink-0 items-center justify-center rounded-2xl border border-brand-line bg-brand-soft text-brand-ink">
                        <Icon aria-hidden="true" className="size-5.5" />
                      </span>
                      <span className="rounded-pill border border-line/85 bg-surface/85 px-3.5 py-1 text-[13px] font-semibold text-ink-muted sm:text-sm">
                        {tag}
                      </span>
                    </div>
                    <div className="mt-5">
                      <h3 className="font-display text-lg font-bold text-ink sm:text-xl xl:text-[22px]">
                        {title}
                      </h3>
                      <p className="mt-2.5 text-[15px] leading-relaxed text-ink-muted sm:text-base">
                        {description}
                      </p>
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
