import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  Ban,
  Brain,
  CheckCircle2,
  Compass,
  GitBranch,
  MessageCircleQuestion,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { HeroInteractiveTrial } from "@/components/home/HeroInteractiveTrial";
import { HomeFinalCta } from "@/components/home/HomeFinalCta";
import { ButtonLink } from "@/components/ui/Button";
import { PageContainer } from "@/components/ui/PageContainer";
import { Reveal } from "@/components/ui/Reveal";

const SOCRATIC_PILLARS = [
  {
    title: "先定级，再反问，绝不直接剧透",
    description: "按理解程度逐层追问，帮你自己推导出关键边界，而不是把答案糊在脸上。",
    icon: MessageCircleQuestion,
    toneClass: "bg-brand-soft text-brand-ink border-brand-line",
  },
  {
    title: "三维验证 + 代码台，拒绝假装学会",
    description: "概念、边界与实战逐项过关，结合在线代码沙盒实操确认真正掌握。",
    icon: ShieldCheck,
    toneClass: "bg-teal-soft text-teal border-teal-line",
  },
  {
    title: "误区自动入库，按节奏复查清零",
    description: "暴露的盲区自动进入 1 → 3 → 7 → 14 天复习队列，由导师复查巩固。",
    icon: Brain,
    toneClass: "bg-violet-soft text-violet border-violet-line",
  },
];

const LEARNING_STEPS = [
  {
    step: "01",
    title: "选领域 · 3 题秒测摸底",
    description: "覆盖 14 大计算机学科并支持自定义主题，0 消耗快速摸清基础。",
    icon: Compass,
  },
  {
    step: "02",
    title: "AI 编排当前阶段核心知识树",
    description: "跳过已懂基础，聚焦当下最关键的 5～6 个节点，通关后再进阶。",
    icon: GitBranch,
  },
  {
    step: "03",
    title: "追问带练 · 代码实操 · 盲区清零",
    description: "一问一答配合实时代码台，暴露的误区自动沉入间隔复习。",
    icon: MessageCircleQuestion,
  },
];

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

export default function HomePage() {
  return (
    <>
      <section
        className="relative isolate overflow-hidden bg-hero-bg text-hero-ink"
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
          className="grid items-center gap-8 py-8 sm:gap-10 sm:py-12 lg:grid-cols-[minmax(0,0.96fr)_minmax(0,1.04fr)] lg:gap-10 lg:py-12 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] xl:gap-14 xl:py-14"
        >
          <div className="matu-hero-stagger min-w-0">
            <div className="mb-4 inline-flex max-w-full items-center gap-2 rounded-pill border border-hero-line/80 bg-hero-panel/85 px-3.5 py-1 text-xs font-semibold tracking-wide text-hero-ink-accent shadow-xs">
              <span className="size-2 shrink-0 rounded-full bg-hero-dot-2" aria-hidden="true" />
              <span>AI 编程学习平台</span>
            </div>

            <h1
              id="home-heading"
              className="font-display text-[clamp(2.15rem,6vw,2.9rem)] leading-[1.16] font-bold tracking-[-0.035em] lg:text-[clamp(2.4rem,3.2vw,3.65rem)]"
            >
              <span className="block">码途</span>
              <span className="mt-1.5 block text-hero-ink-accent">
                你的编程学习 AI 领航员
              </span>
            </h1>

            <p className="mt-4 max-w-[33rem] text-base leading-[1.75] text-pretty text-hero-ink-soft sm:text-[17px]">
              3 题测水平定制专属路线，再用{" "}
              <strong className="font-semibold text-hero-ink">不直接贴答案的苏格拉底追问</strong>{" "}
              与在线代码台带你亲手跑通原理，写完即查、查完即悟。
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3.5 sm:mt-7">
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
                className="inline-flex min-h-12 items-center gap-2 rounded-control border border-hero-line bg-hero-panel/75 px-4 py-2.5 text-sm font-semibold text-hero-ink transition-colors hover:border-hero-ink-accent hover:bg-hero-quote"
              >
                10 秒体验启发式追问 <ArrowDown aria-hidden="true" className="size-4" />
              </a>
            </div>

            <dl className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-hero-line-soft/80 pt-4 text-xs text-hero-ink-caption sm:text-[13px]">
              <div className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-hero-dot-1" aria-hidden="true" />
                <dt className="sr-only">核心方式</dt>
                <dd>阶梯反问 · 不剧透</dd>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-hero-dot-2" aria-hidden="true" />
                <dt className="sr-only">学科范围</dt>
                <dd>14 大学科 + 自定义</dd>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-hero-dot-3" aria-hidden="true" />
                <dt className="sr-only">体验门槛</dt>
                <dd>免登录 · 赠 15 轮</dd>
              </div>
            </dl>
          </div>

          {/* 右侧：大气舒展的「普通 AI vs 码途启发式追问」对比窗 */}
          <figure className="matu-enter min-w-0 overflow-hidden rounded-2xl border border-hero-line bg-hero-panel/95 shadow-elevated transition-[border-color] duration-300 hover:border-hero-ink-accent/60 dark:shadow-[0_28px_68px_-22px_#060c1a]">
            <figcaption className="flex items-center justify-between gap-3 border-b border-hero-line-soft bg-hero-bg/55 px-6 py-4 sm:px-7 sm:py-4.5">
              <span className="inline-flex items-center gap-2.5 font-display text-[15px] font-bold text-hero-ink sm:text-base">
                <MessageCircleQuestion aria-hidden="true" className="size-5 shrink-0 text-hero-dot-1" />
                为什么不像普通 AI 直接贴代码？
              </span>
              <span className="shrink-0 rounded-pill border border-hero-line bg-hero-quote px-3 py-0.5 text-xs font-semibold text-hero-ink-accent">
                苏格拉底启发
              </span>
            </figcaption>

            <div className="divide-y divide-hero-line-soft/80">
              <div className="flex items-start gap-3 bg-hero-bg/40 px-6 py-4 text-sm leading-[1.7] text-hero-ink-detail sm:px-7 sm:text-[15px]">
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

              <div className="bg-hero-quote/90 px-6 py-4 sm:px-7 sm:py-5">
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
          </figure>
        </PageContainer>
      </section>

      {/* 第 2 屏：上方三栏特点卡 + 下方横向苏格拉底 10 秒现场体验 */}
      <section
        aria-labelledby="try-heading"
        className="border-b border-line/80 bg-surface-muted/25"
      >
        <PageContainer width="wide" className="py-10 sm:py-14 lg:py-16">
          <Reveal>
            <h2
              id="try-heading"
              className="font-display text-[clamp(1.65rem,3.2vw,2.45rem)] leading-tight font-bold tracking-[-0.035em] text-ink"
            >
              苏格拉底式追问，如何让你真正学会？
            </h2>
          </Reveal>

          <ul className="mt-7 grid gap-4 md:grid-cols-3 md:gap-5">
            {SOCRATIC_PILLARS.map(({ title, description, icon: Icon, toneClass }, idx) => (
              <li key={title} className="h-full">
                <Reveal delayMs={idx * 70} className="h-full">
                  <div className="matu-glass-strong flex h-full items-start gap-4 rounded-panel border border-line/90 p-5 shadow-card transition-[border-color,box-shadow,transform] duration-200 hover:border-brand-line hover:shadow-elevated motion-safe:hover:-translate-y-0.5 sm:p-6">
                    <span
                      className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl border ${toneClass}`}
                    >
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-bold text-ink">{title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{description}</p>
                    </div>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>

          {/* 锚点直接落在实际的「10 秒现场体验」横向交互卡外层 */}
          <div id="try-socratic" className="mt-6 scroll-mt-nav sm:mt-8">
            <Reveal delayMs={90}>
              <HeroInteractiveTrial />
            </Reveal>
          </div>
        </PageContainer>
      </section>

      {/* 第 3 屏：三步闭环 + 14 大学科标签带 */}
      <section id="method" aria-labelledby="method-heading" className="scroll-mt-nav border-b border-line">
        <PageContainer width="wide" className="py-10 sm:py-14 lg:py-16">
          <Reveal>
            <h2
              id="method-heading"
              className="font-display text-[clamp(1.65rem,3.2vw,2.45rem)] leading-tight font-bold tracking-[-0.035em] text-ink"
            >
              三步跑通“定级 → 追问 → 清零盲区”
            </h2>
          </Reveal>

          <ol className="mt-7 grid items-stretch gap-4 md:grid-cols-3 md:gap-5">
            {LEARNING_STEPS.map(({ step, title, description, icon: Icon }, index) => (
              <li key={title} className="h-full">
                <Reveal delayMs={index * 70} className="h-full">
                  <div className="matu-glass-strong group/card flex h-full flex-col rounded-panel border border-line/90 p-5 shadow-card transition-[border-color,box-shadow,transform] duration-200 hover:border-brand/45 hover:shadow-elevated motion-safe:hover:-translate-y-0.5 sm:p-6">
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex size-10 items-center justify-center rounded-xl border border-line bg-surface-muted/85 text-ink-muted transition-colors duration-200 group-hover/card:border-brand-line group-hover/card:bg-brand-soft group-hover/card:text-brand-ink">
                        <Icon aria-hidden="true" className="size-5" />
                      </span>
                      <span className="num rounded-pill border border-line/85 bg-surface-muted/70 px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-ink-subtle">
                        STEP {step}
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-base font-bold tracking-tight text-ink sm:text-[17px]">
                      {title}
                    </h3>
                    <p className="mt-1.5 flex-1 text-sm leading-relaxed text-ink-muted">
                      {description}
                    </p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>

          <Reveal delayMs={40}>
            <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line/75 pt-5">
              <span className="mr-1 text-xs font-semibold text-ink-subtle">
                已覆盖 14 大计算机学科（+ 任意自定义）：
              </span>
              {DISCIPLINE_TAGS.map((tag) => (
                <Link
                  key={tag}
                  href="/setup"
                  prefetch={false}
                  className="inline-flex min-h-7 items-center rounded-pill border border-line/85 bg-surface/80 px-2.5 py-0.5 text-xs font-medium text-ink-muted transition-colors hover:border-brand-line hover:bg-brand-soft hover:text-brand-ink"
                >
                  {tag}
                </Link>
              ))}
            </div>
          </Reveal>
        </PageContainer>
      </section>

      {/* 第 4 屏：极简行动收口 */}
      <section aria-labelledby="start-heading">
        <PageContainer width="wide" className="py-10 sm:py-14">
          <Reveal>
            <div className="matu-glass-strong flex flex-col items-start justify-between gap-5 rounded-2xl border border-line/90 p-6 shadow-card sm:flex-row sm:items-center sm:p-8">
              <div>
                <h2
                  id="start-heading"
                  className="font-display text-xl font-bold tracking-tight text-ink sm:text-2xl"
                >
                  准备好开始你的专属学习路线了吗？
                </h2>
                <p className="mt-1.5 text-sm text-ink-muted">
                  14 大主流学科或任意自定义方向，免登录即赠 15 轮真实 AI 对话。
                </p>
              </div>
              <HomeFinalCta />
            </div>
          </Reveal>
        </PageContainer>
      </section>
    </>
  );
}
