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
import { HeroInteractiveTrial } from "@/components/home/HeroInteractiveTrial";
import { HomeFinalCta } from "@/components/home/HomeFinalCta";
import { HomeScrollOrchestrator, type HomeStageMeta } from "@/components/home/HomeScrollStage";
import { ButtonLink } from "@/components/ui/Button";
import { PageContainer } from "@/components/ui/PageContainer";
import { Reveal } from "@/components/ui/Reveal";

const HOME_STAGES: readonly HomeStageMeta[] = [
  { id: "stage-hero", code: "01", label: "领航" },
  { id: "stage-try", code: "02", label: "体验" },
  { id: "stage-method", code: "03", label: "方法" },
  { id: "stage-start", code: "04", label: "起航" },
];

const SOCRATIC_PILLARS = [
  {
    badge: "绝不剧透代码",
    title: "先定级，再反问，引导你自己想通",
    description: "按当前理解深度逐层追问，帮你自己推导出关键边界，而不是把标准答案糊在脸上。",
    icon: MessageCircleQuestion,
    toneClass: "bg-brand-soft text-brand-ink border-brand-line",
  },
  {
    badge: "三维验证过关",
    title: "概念 + 边界 + 实战，拒绝假装学会",
    description: "从原理理解、边界反例到在线沙盒实操逐项检验，三项全过才解锁下一前置关口。",
    icon: ShieldCheck,
    toneClass: "bg-teal-soft text-teal border-teal-line",
  },
  {
    badge: "1 → 3 → 7 → 14 天",
    title: "误区自动入库，按节奏复查清零",
    description: "暴露的盲区自动生成独立变式抽查题并排入间隔队列，AI 复查通过才算真正掌握。",
    icon: Brain,
    toneClass: "bg-violet-soft text-violet border-violet-line",
  },
];

const LEARNING_STEPS = [
  {
    step: "01",
    title: "选领域 · 3 题秒测摸底",
    description: "覆盖 14 大计算机主流学科并支持输入任意学习方向，快速定位薄弱点与合适起点。",
    points: ["内置 14 领域本地秒出题 · 0 轮次消耗", "自定义主题由 AI 实时生成阶梯诊断题"],
    icon: Compass,
  },
  {
    step: "02",
    title: "AI 编排当前阶段核心知识树",
    description: "跳过你已经懂的基础概念，聚焦当下最关键的 5～6 个前置节点，通关后再进阶。",
    points: ["严格前置依赖图谱，杜绝跳级瞎猜", "每个节点配套代码台模板与过关要点"],
    icon: GitBranch,
  },
  {
    step: "03",
    title: "追问带练 · 沙盒实操 · 盲区清零",
    description: "右侧写代码真跑、左侧与导师一来一回推演原理，暴露的误区自动进入复习队列。",
    points: ["SQL / Python / JS 全浏览器真跑沙盒", "支持 1→3→7→14 天独立变式复查巩固"],
    icon: MessageCircleQuestion,
  },
];

const SANDBOX_RUNTIMES = [
  { name: "SQLite WASM", badge: "本地建表", detail: "浏览器端全真建表、查询与 NULL 边界实测" },
  { name: "Pyodide Python", badge: "真跑解释器", detail: "原生 Python 运行时直出标准输出与异常栈" },
  { name: "JS 隔离沙盒 + AI 推演", badge: "全科兼容", detail: "覆盖前端、系统、网络与算法等多语言环境" },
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
    title: "免登录即赠 15 轮真实 AI 对话",
    description: "打开网页即可摸底定制，定级测试与本地代码台运行完全不扣减体验轮次。",
  },
  {
    icon: Code2,
    title: "浏览器真跑沙盒 · 隐私密钥零落盘",
    description: "代码在本地沙盒直接执行出结果；可选填入自备 API Key 仅存当前浏览器内存。",
  },
  {
    icon: KeyRound,
    title: "盲区自动沉淀 · 独立变式闭环检验",
    description: "卡点与误区自动进入复习队列，隔天换题追问检验，确保换道题依然做对。",
  },
] as const;

export default function HomePage() {
  return (
    <HomeScrollOrchestrator stages={HOME_STAGES}>
      {/* 第 1 屏：领航主舞台 */}
      <section
        id="stage-hero"
        data-home-stage="0"
        className="relative isolate flex items-center overflow-hidden bg-hero-bg text-hero-ink shadow-[0_24px_60px_-28px_rgba(12,24,58,0.45)] lg:min-h-[calc(100svh-var(--nav-h))]"
        aria-labelledby="home-heading"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_80%_18%,var(--matu-hero-glow)_0%,transparent_58%),linear-gradient(132deg,var(--matu-hero-bg)_42%,var(--matu-hero-bg-end)_100%)]"
        />
        <div
          aria-hidden="true"
          className="matu-orb-drift absolute -top-60 -right-28 -z-10 aspect-square w-[46rem] rounded-full border border-hero-line/35 shadow-[0_0_0_60px_rgba(30,75,224,0.03),0_0_0_120px_rgba(30,75,224,0.015)] max-sm:hidden dark:border-white/10 dark:shadow-[0_0_0_60px_#ffffff07,0_0_0_120px_#ffffff04]"
        />

        <PageContainer
          width="wide"
          className="grid items-center gap-8 py-10 sm:gap-10 sm:py-12 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-12 lg:py-8 xl:gap-16 xl:py-10"
        >
          <div className="matu-hero-stagger min-w-0">
            <div className="mb-5 inline-flex max-w-full items-center gap-2 rounded-pill border border-hero-line/80 bg-hero-panel/85 px-3.5 py-1 text-xs font-semibold tracking-wide text-hero-ink-accent shadow-xs">
              <span className="size-2 shrink-0 rounded-full bg-hero-dot-2" aria-hidden="true" />
              <span>AI 编程学习平台 · 苏格拉底启发式导师</span>
            </div>

            <h1
              id="home-heading"
              className="font-display text-[clamp(2.25rem,6vw,3.15rem)] leading-[1.13] font-bold tracking-[-0.035em] lg:text-[clamp(2.7rem,3.6vw,4.1rem)]"
            >
              <span className="block">码途</span>
              <span className="mt-2 block text-hero-ink-accent">
                你的编程学习 AI 领航员
              </span>
            </h1>

            <p className="mt-5 max-w-[35rem] text-base leading-[1.78] text-pretty text-hero-ink-soft sm:text-[17.5px]">
              3 题测水平定制专属路线，再用{" "}
              <strong className="font-semibold text-hero-ink">不直接贴答案的苏格拉底追问</strong>{" "}
              与在线代码台带你亲手跑通原理，写完即查、查完即悟。
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5 sm:mt-8">
              <ButtonLink
                href="/setup"
                variant="primary"
                size="lg"
                className="min-h-12 bg-hero-btn-bg px-6 font-display text-[15px] font-bold text-hero-btn-ink shadow-pop hover:bg-hero-btn-hover motion-safe:hover:-translate-y-px"
              >
                <Sparkles aria-hidden="true" className="size-4" />
                定制我的学习路线
                <ArrowRight aria-hidden="true" className="size-4" />
              </ButtonLink>
              <a
                href="#try-socratic"
                className="inline-flex min-h-12 items-center gap-2 rounded-control border border-hero-line bg-hero-panel/75 px-4.5 py-2.5 text-sm font-semibold text-hero-ink transition-colors hover:border-hero-ink-accent hover:bg-hero-quote"
              >
                10 秒体验启发式追问 <ArrowDown aria-hidden="true" className="size-4" />
              </a>
            </div>

            {/* 核心指标带：补充辅助说明文字 */}
            <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-hero-line-soft/80 pt-5 sm:gap-6">
              <div>
                <dt className="text-[11.5px] font-medium text-hero-ink-caption sm:text-xs">
                  学科与沙盒
                </dt>
                <dd className="num mt-1 font-display text-lg font-bold text-hero-ink sm:text-xl">
                  14+ <span className="text-xs font-medium text-hero-ink-accent">真跑环境</span>
                </dd>
                <p className="mt-0.5 hidden text-[11.5px] text-hero-ink-muted sm:block">
                  SQL · Python · JS 免装即跑
                </p>
              </div>
              <div>
                <dt className="text-[11.5px] font-medium text-hero-ink-caption sm:text-xs">
                  三维掌握检验
                </dt>
                <dd className="num mt-1 font-display text-lg font-bold text-hero-ink sm:text-xl">
                  30·30·40
                </dd>
                <p className="mt-0.5 hidden text-[11.5px] text-hero-ink-muted sm:block">
                  概念 · 边界 · 实操逐关解锁
                </p>
              </div>
              <div>
                <dt className="text-[11.5px] font-medium text-hero-ink-caption sm:text-xs">
                  零门槛即开
                </dt>
                <dd className="num mt-1 font-display text-lg font-bold text-hero-ink sm:text-xl">
                  15 轮 <span className="text-xs font-medium text-hero-dot-2">免费体验</span>
                </dd>
                <p className="mt-0.5 hidden text-[11.5px] text-hero-ink-muted sm:block">
                  定级与运行代码零消耗
                </p>
              </div>
            </dl>
          </div>

          {/* 右侧：「普通 AI vs 码途启发式追问」对比窗 */}
          <figure className="matu-enter matu-hero-parallax min-w-0 overflow-hidden rounded-2xl border border-hero-line bg-hero-panel/95 shadow-elevated transition-[border-color] duration-300 hover:border-hero-ink-accent/60 dark:shadow-[0_28px_68px_-22px_#060c1a]">
            <figcaption className="flex items-center justify-between gap-3 border-b border-hero-line-soft bg-hero-bg/55 px-6 py-4 sm:px-7 sm:py-5">
              <span className="inline-flex items-center gap-2.5 font-display text-[15px] font-bold text-hero-ink sm:text-base">
                <MessageCircleQuestion aria-hidden="true" className="size-5 shrink-0 text-hero-dot-1" />
                为什么不像普通 AI 直接贴代码？
              </span>
              <span className="shrink-0 rounded-pill border border-hero-line bg-hero-quote px-3 py-0.5 text-xs font-semibold text-hero-ink-accent">
                苏格拉底启发
              </span>
            </figcaption>

            <div className="matu-hero-rows divide-y divide-hero-line-soft/80">
              <div className="flex items-start gap-3 bg-hero-bg/40 px-6 py-4 text-sm leading-[1.7] text-hero-ink-detail sm:px-7 sm:py-4.5 sm:text-[15px]">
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

              <div className="px-6 py-4 sm:px-7 sm:py-4.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-hero-ink-muted">
                  ① 你的回答
                </span>
                <p className="mt-1.5 text-[14.5px] leading-[1.7] text-hero-ink sm:text-[15.5px]">
                  “写{" "}
                  <code className="rounded bg-hero-quote px-2 py-0.5 font-mono text-[13px] text-hero-ink-accent">
                    WHERE email = NULL
                  </code>{" "}
                  就能查出空邮箱吧？”
                </p>
              </div>

              <div className="bg-hero-quote/90 px-6 py-4.5 sm:px-7 sm:py-5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-hero-ink-accent">
                  <Sparkles aria-hidden="true" className="size-3.5 shrink-0" />
                  ② 码途反问（不剧透代码）
                </span>
                <p className="mt-1.5 text-[14.5px] leading-[1.75] text-hero-ink sm:text-[15.5px]">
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

              <div className="px-6 py-4 sm:px-7 sm:py-4.5">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold tracking-wide text-hero-dot-2">
                  <span>③ 自己推导顿悟 · 盲区自动入库</span>
                  <CheckCircle2 aria-hidden="true" className="size-4.5 shrink-0" />
                </div>
                <p className="mt-1.5 text-[14.5px] leading-[1.7] text-hero-ink-soft sm:text-[15.5px]">
                  “原来得到 UNKNOWN 会被 WHERE 过滤，必须用{" "}
                  <code className="rounded bg-hero-quote px-2 py-0.5 font-mono text-[13px] text-hero-ink">
                    IS NULL
                  </code>
                  ！”
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hero-line-soft bg-hero-bg/65 px-6 py-3 text-xs text-hero-ink-caption sm:px-7">
              <span>闭环效果：暴露误区 → 独立变式抽查 → 真正掌握</span>
              <span className="font-mono font-semibold text-hero-dot-2">SQLite 沙盒实时验证</span>
            </div>
          </figure>
        </PageContainer>
      </section>

      {/* 第 2 屏：左右非对称双栏重构（左侧三核心支柱纵列 + 右侧大尺寸实时苏格拉底交互卡） */}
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
        <PageContainer width="wide" className="py-12 sm:py-16 lg:py-8 xl:py-10">
          <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,0.84fr)_minmax(0,1.16fr)] lg:gap-10 xl:gap-14">
            {/* 左列：理念定位 + 三支柱纵排阅读流 */}
            <div className="min-w-0">
              <Reveal variant="left" delayMs={40}>
                <p className="font-mono text-xs font-semibold tracking-[0.16em] text-brand-ink uppercase">
                  SOCRATIC ENGINE
                </p>
                <h2
                  id="try-heading"
                  className="mt-2 font-display text-[clamp(1.75rem,3.1vw,2.55rem)] leading-[1.18] font-bold tracking-[-0.035em] text-ink"
                >
                  苏格拉底式追问，如何让你真正学会？
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-[15px]">
                  不靠死记标准答案，而是顺着你的真实回答定位卡点，带你亲手推通原理与边界。
                </p>
              </Reveal>

              <ul className="mt-6 space-y-3.5">
                {SOCRATIC_PILLARS.map(({ badge, title, description, icon: Icon, toneClass }, idx) => (
                  <li key={title}>
                    <Reveal delayMs={110 + idx * 120} variant="left">
                      <div className="matu-glass-strong flex items-start gap-4 rounded-panel border border-line/90 p-4 shadow-card transition-[border-color,box-shadow,transform] duration-300 hover:border-brand-line hover:shadow-elevated motion-safe:hover:translate-x-1 sm:p-5">
                        <span
                          className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl border ${toneClass}`}
                        >
                          <Icon aria-hidden="true" className="size-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="font-display text-[15px] font-bold text-ink sm:text-base">
                              {title}
                            </h3>
                            <span className="num shrink-0 rounded-pill border border-line/85 bg-surface-muted/75 px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted">
                              {badge}
                            </span>
                          </div>
                          <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-muted">
                            {description}
                          </p>
                        </div>
                      </div>
                    </Reveal>
                  </li>
                ))}
              </ul>
            </div>

            {/* 右列：充足空间展开「10 秒现场体验」实时诊断交互卡 */}
            <div id="try-socratic" className="min-w-0 scroll-mt-nav">
              <Reveal delayMs={180} variant="right">
                <HeroInteractiveTrial />
              </Reveal>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* 第 3 屏：方法闭环 + Bento 双栏底座（确保第 3 屏清晰展示且空间饱满） */}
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
        <PageContainer width="wide" className="py-12 sm:py-16 lg:py-8 xl:py-10">
          <Reveal variant="up" delayMs={40}>
            <p className="font-mono text-xs font-semibold tracking-[0.16em] text-brand-ink uppercase">
              PATHWAY &amp; SANDBOX
            </p>
            <div className="mt-2 flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
              <h2
                id="method-heading"
                className="font-display text-[clamp(1.75rem,3.2vw,2.6rem)] leading-tight font-bold tracking-[-0.035em] text-ink"
              >
                三步跑通“定级 → 追问 → 清零盲区”
              </h2>
              <p className="max-w-md text-sm leading-relaxed text-ink-muted">
                只学当下最缺的 5～6 个主干关口，边问边写边在浏览器真跑验证。
              </p>
            </div>
          </Reveal>

          {/* 上层：三步方法核心流程卡片 */}
          <ol className="mt-6 grid items-stretch gap-4 md:grid-cols-3 md:gap-5 xl:mt-7 xl:gap-6">
            {LEARNING_STEPS.map(({ step, title, description, points, icon: Icon }, index) => (
              <li key={title} className="h-full">
                <Reveal
                  delayMs={100 + index * 120}
                  variant={index === 0 ? "left" : index === 2 ? "right" : "up"}
                  className="h-full"
                >
                  <div className="matu-glass-strong group/card flex h-full flex-col rounded-panel border border-line/90 p-5 shadow-card transition-[border-color,box-shadow,transform] duration-300 hover:border-brand/45 hover:shadow-elevated motion-safe:hover:-translate-y-0.5 sm:p-6">
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex size-10.5 items-center justify-center rounded-xl border border-line bg-surface-muted/85 text-ink-muted transition-colors duration-200 group-hover/card:border-brand-line group-hover/card:bg-brand-soft group-hover/card:text-brand-ink">
                        <Icon aria-hidden="true" className="size-5" />
                      </span>
                      <span className="num rounded-pill border border-line/85 bg-surface-muted/70 px-3 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-ink-subtle">
                        STEP {step}
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-lg font-bold tracking-tight text-ink">
                      {title}
                    </h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">
                      {description}
                    </p>
                    <ul className="mt-4 space-y-2 border-t border-line/70 pt-3.5 text-xs text-ink-muted">
                      {points.map((pt) => (
                        <li key={pt} className="flex items-start gap-2">
                          <CheckCircle2 aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-success" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>

          {/* 下层 Bento：左侧 3 大真实沙盒底座 + 右侧 14 学科点击直达面板 */}
          <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,0.44fr)_minmax(0,0.56fr)] xl:mt-6 xl:gap-6">
            <Reveal delayMs={320} variant="left" className="h-full">
              <div className="matu-glass-soft flex h-full flex-col justify-between rounded-panel border border-line/85 p-5 shadow-xs sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-ink">浏览器沙盒执行底座</h3>
                  <span className="rounded-pill border border-teal-line bg-teal-soft px-2.5 py-0.5 text-[11px] font-semibold text-teal">
                    零本地安装
                  </span>
                </div>
                <div className="mt-3.5 grid gap-2.5 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                  {SANDBOX_RUNTIMES.map((rt) => (
                    <div
                      key={rt.name}
                      className="rounded-xl border border-line/80 bg-surface/80 px-3.5 py-3"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <p className="font-mono text-xs font-semibold text-brand-ink">{rt.name}</p>
                      </div>
                      <p className="mt-1 text-[11.5px] leading-snug text-ink-muted">{rt.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>

            <Reveal delayMs={390} variant="right" className="h-full">
              <div className="matu-glass-strong flex h-full flex-col justify-between rounded-panel border border-line/90 p-5 shadow-xs sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-ink">
                    14 大学科全覆盖（支持自定义任意学习方向）
                  </h3>
                  <Link
                    href="/setup"
                    prefetch={false}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-ink hover:underline"
                  >
                    选择方向开始摸底 <ArrowRight aria-hidden="true" className="size-3.5" />
                  </Link>
                </div>
                <div className="mt-3.5 flex flex-wrap gap-2">
                  {DISCIPLINE_TAGS.map((tag) => (
                    <Link
                      key={tag}
                      href="/setup"
                      prefetch={false}
                      className="inline-flex min-h-8 items-center rounded-pill border border-line/85 bg-surface/90 px-3 py-1 text-xs font-medium text-ink-muted transition-colors hover:border-brand-line hover:bg-brand-soft hover:text-brand-ink"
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

      {/* 第 4 屏：聚光收口舞台 + 三张独立体验保障毛玻璃卡 */}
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
        <PageContainer width="wide" className="py-12 sm:py-16 lg:py-10">
          <Reveal variant="scale" delayMs={50}>
            <div className="matu-glass-strong overflow-hidden rounded-3xl border border-line/90 p-7 shadow-elevated sm:p-10 lg:p-12">
              <div className="flex flex-col items-start justify-between gap-7 lg:flex-row lg:items-center">
                <div className="max-w-2xl">
                  <p className="font-mono text-xs font-semibold tracking-[0.16em] text-brand-ink uppercase">
                    READY TO START
                  </p>
                  <h2
                    id="start-heading"
                    className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-[34px]"
                  >
                    准备好开启你的专属学习路线了吗？
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
                    3 题摸底立即生成本阶段 5～6 个核心关口知识树与浏览器真跑沙盒，写完即查、查完即悟。
                  </p>
                </div>
                <HomeFinalCta />
              </div>
            </div>
          </Reveal>

          <ul className="mt-5 grid gap-4 md:grid-cols-3 md:gap-5 lg:mt-6">
            {TRUST_GUARANTEES.map(({ icon: Icon, title, description }, idx) => (
              <li key={title} className="h-full">
                <Reveal delayMs={150 + idx * 120} variant="up" className="h-full">
                  <div className="matu-glass-soft flex h-full items-start gap-3.5 rounded-panel border border-line/85 p-5 shadow-card sm:p-6">
                    <span className="mt-0.5 flex size-9.5 shrink-0 items-center justify-center rounded-xl border border-brand-line bg-brand-soft text-brand-ink">
                      <Icon aria-hidden="true" className="size-4.5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold text-ink sm:text-[15px]">
                        {title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-ink-muted sm:text-[13px]">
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
