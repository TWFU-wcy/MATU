import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Ban,
  Brain,
  CheckCircle2,
  ChevronRight,
  Compass,
  GitBranch,
  MessageCircleQuestion,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { HeroInteractiveTrial } from "@/components/home/HeroInteractiveTrial";
import { PageContainer } from "@/components/ui/PageContainer";
import { Reveal } from "@/components/ui/Reveal";
import { ONBOARDING_DOMAINS } from "@/lib/onboarding-domains";

const SOCRATIC_PILLARS = [
  {
    badge: "核心机制 01",
    title: "先定级评估，再阶梯反问，绝不直接剧透",
    description:
      "每轮回答先由服务端评估你的真实理解与误区，再严格钳制提示层级（Tier 1→3），只用反问把注意力拉向关键边界，拒绝把成品代码直接糊在脸上。",
    icon: MessageCircleQuestion,
    toneClass: "bg-brand-soft text-brand-ink border-brand-line",
  },
  {
    badge: "核心机制 02",
    title: "三维度证据验证，拒绝“看懂了以为学会了”",
    description:
      "每个知识节点必须独立通过「概念理解 + 边界陷阱 + 实战应用」三类追问并结合代码台实操；靠深度提示勉强答对时，会要求换题独立复验才点亮掌握。",
    icon: ShieldCheck,
    toneClass: "bg-teal-soft text-teal border-teal-line",
  },
  {
    badge: "核心机制 03",
    title: "暴露误区自动入库，按间隔节奏彻底清零",
    description:
      "追问中暴露的每一个盲区都会自动沉淀进盲区复习中心，按 1 → 3 → 7 → 14 天节奏再由苏格拉底导师复查，彻底打破“问完 AI 转头就忘”的怪圈。",
    icon: Brain,
    toneClass: "bg-violet-soft text-violet border-violet-line",
  },
];

const LEARNING_STEPS = [
  {
    step: "01",
    title: "选领域 + 3 题秒测摸底",
    description:
      "覆盖 SQL、Python、Go、前端、算法、网络等 14 大主流领域本地秒出 3 题（0 模型消耗），也支持输入任意冷门技术方向。",
    icon: Compass,
  },
  {
    step: "02",
    title: "AI 编排当前阶段核心知识树",
    description:
      "根据 3 道阶梯作答识别已掌握与薄弱点，优先聚焦当前阶段最关键的 5~6 个前置核心节点、跳过已懂基础并备好练习代码；通关后可按新水平继续进阶。",
    icon: GitBranch,
  },
  {
    step: "03",
    title: "苏格拉底追问 + 代码台 + 盲区复习",
    description:
      "左树右答配合实时代码沙盒，逐层追问直到自己推导出原理与边界；免登录即赠 15 轮真实 AI 对话，暴露盲区自动进入复查闭环。",
    icon: MessageCircleQuestion,
  },
];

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
          className="matu-orb-drift absolute -top-60 -right-28 -z-10 aspect-square w-[46rem] rounded-full border border-white/10 shadow-[0_0_0_60px_#ffffff07,0_0_0_120px_#ffffff04] max-sm:hidden"
        />

        <PageContainer
          width="wide"
          className="grid items-center gap-8 py-10 sm:gap-12 sm:py-14 lg:grid-cols-[minmax(0,0.96fr)_minmax(0,1.04fr)] lg:gap-10 lg:py-18 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] xl:gap-16 xl:py-20"
        >
          <div className="matu-hero-stagger min-w-0">
            <div className="mb-5 inline-flex max-w-full items-center gap-2 rounded-pill border border-hero-line/80 bg-hero-panel/85 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-hero-ink-accent shadow-xs sm:text-[13px]">
              <span className="size-2 shrink-0 rounded-full bg-hero-dot-2" aria-hidden="true" />
              <span className="leading-snug">计算机专业 AI 学习平台 · 定制路线 · 代码实操 · 盲区复习</span>
            </div>

            <h1
              id="home-heading"
              className="font-display text-[clamp(2rem,6vw,2.75rem)] leading-[1.18] font-bold tracking-[-0.035em] lg:text-[clamp(2.25rem,3.1vw,3.75rem)]"
            >
              <span className="block">码途</span>
              <span className="mt-1.5 block text-hero-ink-accent">
                你的编程学习AI领航员
              </span>
            </h1>

            <p className="mt-4 font-display text-base font-semibold leading-snug text-hero-ink sm:mt-5 sm:text-lg">
              先测水平、定制专属知识树，再用“不直接贴答案”的苏格拉底式追问带你真正学透。
            </p>

            <p className="mt-3 max-w-[36rem] text-sm leading-[1.85] text-pretty text-hero-ink-soft sm:text-[15.5px]">
              普通 AI 3 秒吐出完整代码，复制完换道题还是不会。码途覆盖 SQL、Python、Go、算法等 14 大计算机学科，通过{" "}
              <strong className="font-semibold text-hero-ink">苏格拉底式阶梯反问 + 在线代码沙盒</strong>{" "}
              一步步引导你亲手推导原理与边界，并把暴露的盲区自动沉淀复习——免登录即赠{" "}
              <strong className="font-semibold text-hero-ink">15 轮真实 AI 对话</strong>。
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5 sm:mt-8">
              <Link
                href="/setup"
                prefetch={false}
                className="inline-flex min-h-12 items-center gap-2 rounded-control bg-hero-btn-bg px-6 py-3 font-display text-[15px] font-bold text-hero-btn-ink shadow-pop transition-[background-color,transform,box-shadow] duration-150 hover:bg-white motion-safe:hover:-translate-y-px motion-safe:active:scale-[0.98]"
              >
                <Sparkles aria-hidden="true" className="size-4" />
                定制我的学习路线
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
              <a
                href="#try-socratic"
                className="inline-flex min-h-12 items-center gap-2 rounded-control border border-hero-line bg-hero-panel/70 px-4 py-2.5 text-sm font-semibold text-hero-ink transition-colors hover:border-hero-ink-accent hover:bg-hero-quote"
              >
                10 秒体验启发式追问 <ArrowDown aria-hidden="true" className="size-4" />
              </a>
            </div>

            <dl className="mt-7 flex flex-wrap gap-x-6 gap-y-2 border-t border-hero-line-soft/80 pt-5 text-xs text-hero-ink-caption sm:text-[13.5px]">
              <div className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-hero-dot-1" aria-hidden="true" />
                <dt className="sr-only">核心方式</dt>
                <dd>不直接贴答案 · 启发式反问带练</dd>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-hero-dot-2" aria-hidden="true" />
                <dt className="sr-only">学科范围</dt>
                <dd>14 大计算机学科 + 任意自定义</dd>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-hero-dot-3" aria-hidden="true" />
                <dt className="sr-only">体验门槛</dt>
                <dd>免登录直达 · 赠 15 轮真实 AI</dd>
              </div>
            </dl>
          </div>

          {/* 右侧：放宽且呼吸感充足的「苏格拉底追问实景」演示卡片 */}
          <figure className="matu-enter min-w-0 overflow-hidden rounded-2xl border border-hero-line bg-hero-panel/95 shadow-[0_28px_68px_-22px_#060c1a] transition-[border-color] duration-300 hover:border-hero-ink-accent/60">
            <figcaption className="flex flex-wrap items-center justify-between gap-2.5 border-b border-hero-line-soft bg-hero-bg/60 px-4 py-3.5 sm:px-6 sm:py-4 xl:px-7">
              <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-hero-ink sm:text-[15px] xl:text-base">
                <MessageCircleQuestion aria-hidden="true" className="size-4.5 shrink-0 text-hero-dot-1 sm:size-5" />
                为什么不像普通 AI 直接贴代码？
              </span>
              <span className="shrink-0 rounded-pill border border-hero-line bg-hero-quote px-2.5 py-0.5 font-mono text-[11px] font-semibold text-hero-ink-accent sm:px-3 sm:py-1 sm:text-xs">
                苏格拉底启发模式
              </span>
            </figcaption>

            <div className="space-y-3.5 p-4 sm:space-y-4 sm:p-6 xl:p-7">
              {/* 普通 AI 痛点对比条 */}
              <div className="flex items-start gap-2.5 rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-3 text-[13px] leading-relaxed text-hero-ink-detail sm:gap-3 sm:px-4 sm:py-3.5 sm:text-sm">
                <Ban aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-rose" />
                <div className="min-w-0 break-words">
                  <span className="font-semibold text-hero-ink">普通 AI 问答：</span>
                  直接丢给你{" "}
                  <code className="rounded bg-black/35 px-1.5 py-0.5 font-mono text-xs break-all text-hero-ink-accent sm:break-normal">
                    WHERE email IS NULL
                  </code>{" "}
                  —— 看起来秒懂，下次换个 JOIN 条件照样踩坑。
                </div>
              </div>

              {/* 码途苏格拉底 3 步实景对话 */}
              <div className="space-y-3 sm:space-y-3.5">
                <div className="rounded-xl border border-hero-line-soft bg-hero-bg/65 px-4 py-3.5 sm:px-5 sm:py-4">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-semibold text-hero-ink-muted">
                    <span>① 你的直觉回答</span>
                    <span className="text-hero-dot-3">暴露边界盲区</span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed break-words text-hero-ink sm:text-[15px] xl:text-base">
                    “写{" "}
                    <code className="rounded bg-hero-quote px-1.5 py-0.5 font-mono text-[12.5px] break-all text-hero-ink-accent sm:text-[13px] sm:break-normal">
                      WHERE email = NULL
                    </code>{" "}
                    就能把没填邮箱的人查出来吧？”
                  </p>
                </div>

                <div className="rounded-xl border border-hero-ink-accent/55 bg-hero-quote px-4 py-3.5 shadow-xs sm:px-5 sm:py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                    <span className="inline-flex items-center gap-1.5 text-hero-ink-accent">
                      <Sparkles aria-hidden="true" className="size-4 shrink-0" />
                      ② 码途导师 · Tier 1 苏格拉底反问
                    </span>
                    <span className="rounded-pill bg-hero-bg/65 px-2.5 py-0.5 font-mono text-[11px] text-hero-dot-2">
                      不直接给代码
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-[1.75] break-words text-hero-ink sm:text-[15px] xl:text-base">
                    “先别急着改——当{" "}
                    <code className="rounded bg-hero-bg/50 px-1.5 py-0.5 font-mono text-[12.5px] text-hero-ink-accent sm:text-[13px]">
                      email
                    </code>{" "}
                    代表‘未知’的 NULL 时，两个未知用{" "}
                    <code className="rounded bg-hero-bg/50 px-1.5 py-0.5 font-mono text-[12.5px] sm:text-[13px]">=</code>{" "}
                    比较会得到 TRUE，还是第三种状态？”
                  </p>
                </div>

                <div className="rounded-xl border border-hero-dot-2/40 bg-hero-bg/70 px-4 py-3.5 sm:px-5 sm:py-4">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-hero-dot-2">
                    <span>③ 自己推导顿悟 · 独立验证通过</span>
                    <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
                  </div>
                  <p className="mt-2 text-sm leading-relaxed break-words text-hero-ink-soft sm:text-[15px]">
                    “原来得到 UNKNOWN，WHERE 会把它过滤掉，必须用{" "}
                    <code className="rounded bg-hero-quote px-1.5 py-0.5 font-mono text-[12.5px] text-hero-ink sm:text-[13px]">
                      IS NULL
                    </code>
                    ！”
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-pill border border-hero-dot-2/45 bg-hero-dot-2/12 px-2.5 py-1 font-medium text-hero-dot-2 sm:px-3">
                      ✓ 概念通过
                    </span>
                    <span className="rounded-pill border border-hero-dot-1/45 bg-hero-dot-1/12 px-2.5 py-1 font-medium text-hero-dot-1 sm:px-3">
                      ✓ 边界验证
                    </span>
                    <span className="rounded-pill border border-hero-dot-3/45 bg-hero-dot-3/12 px-2.5 py-1 font-medium text-hero-dot-3 sm:px-3">
                      ↺ 误区自动入复习库
                    </span>
                  </div>
                </div>
              </div>

              <Link
                href="/setup"
                prefetch={false}
                className="group/link flex items-center justify-between gap-2 border-t border-hero-line-soft pt-4 text-sm font-semibold text-hero-ink-link hover:underline sm:text-[15px]"
              >
                <span>选一个领域，开启你的第一场苏格拉底对话</span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-4 shrink-0 transition-transform duration-150 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
                />
              </Link>
            </div>
          </figure>
        </PageContainer>
      </section>

      {/* 第 2 屏：通栏标题头 + 左右严格等高对齐双栏 */}
      <section
        aria-labelledby="try-heading"
        className="border-b border-line/80 bg-surface-muted/25"
      >
        <PageContainer width="wide" className="py-12 sm:py-16 lg:py-20">
          <Reveal>
            <div className="grid gap-4 lg:grid-cols-12 lg:items-end lg:gap-10">
              <div className="lg:col-span-7">
                <span className="inline-flex items-center gap-1.5 rounded-pill border border-brand-line bg-brand-soft/90 px-3 py-1 text-xs font-semibold text-brand-ink backdrop-blur-sm">
                  <MessageCircleQuestion aria-hidden="true" className="size-3.5" />
                  码途最核心的差异化
                </span>
                <h2
                  id="try-heading"
                  className="mt-3 font-display text-[clamp(1.85rem,3.4vw,2.85rem)] leading-tight font-bold tracking-[-0.035em] text-ink"
                >
                  苏格拉底式追问，如何让你真正学会一类题？
                </h2>
              </div>
              <p className="text-base leading-[1.8] text-ink-muted lg:col-span-5">
                不要等看懂答案才发现自己其实没懂。在右侧直接选一个判断，亲手体验码途导师怎么用反问逼出边界，而不是把标准答案直接糊在脸上。
              </p>
            </div>
          </Reveal>

          <div className="mt-8 grid gap-6 lg:mt-10 lg:grid-cols-2 lg:items-stretch lg:gap-8">
            <Reveal className="h-full">
              <ul className="flex h-full flex-col gap-4">
                {SOCRATIC_PILLARS.map(({ badge, title, description, icon: Icon, toneClass }) => (
                  <li
                    key={title}
                    className="matu-glass-strong flex flex-1 items-center rounded-panel border border-line/90 p-5 shadow-card transition-[border-color,box-shadow] duration-150 hover:border-brand-line hover:shadow-elevated sm:p-6"
                  >
                    <div className="flex items-start gap-4">
                      <span
                        className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl border ${toneClass}`}
                      >
                        <Icon aria-hidden="true" className="size-5" />
                      </span>
                      <div className="min-w-0">
                        <span className="font-mono text-xs font-semibold text-ink-subtle">
                          {badge}
                        </span>
                        <h3 className="mt-1 font-display text-base font-bold text-ink sm:text-[17px]">
                          {title}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                          {description}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </Reveal>

            {/* 锚点直接落在实际的「10 秒现场体验」交互卡外层（非动画位移层），移动端与桌面端点击均可精准停在体验卡顶部 */}
            <div id="try-socratic" className="h-full">
              <Reveal delayMs={90} className="h-full">
                <div className="flex h-full flex-col gap-4">
                  <HeroInteractiveTrial className="flex-1" />
                  <div className="matu-glass-strong flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-panel border border-line/90 px-5 py-3.5 text-sm text-ink-muted shadow-card">
                    <span>想在自己的目标学科里体验完整多轮苏格拉底追问？</span>
                    <Link
                      href="/setup"
                      prefetch={false}
                      className="inline-flex items-center gap-1 font-display font-semibold text-brand-ink hover:underline"
                    >
                      去定制专属路线 <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* 第 3 屏：端到端 3 步闭环 + 14 大学科快览 */}
      <section id="method" aria-labelledby="method-heading" className="scroll-mt-nav border-b border-line">
        <PageContainer width="wide" className="py-12 sm:py-16 lg:py-20">
          <Reveal>
            <div className="grid gap-4 md:grid-cols-2 md:items-end md:gap-10">
              <div>
                <span className="font-mono text-xs font-semibold tracking-wider text-brand-ink uppercase">
                  END-TO-END LEARNING LOOP
                </span>
                <h2
                  id="method-heading"
                  className="mt-1.5 font-display text-[clamp(1.85rem,3.5vw,2.85rem)] leading-tight font-bold tracking-[-0.035em] text-ink"
                >
                  三步跑通“定级 → 追问 → 清零盲区”
                </h2>
              </div>
              <p className="max-w-xl text-base leading-[1.8] text-ink-muted">
                从 14 大主流计算机学科本地 3 题定级，到 AI 编排前置知识树、双步苏格拉底引导与实时代码台实操，每一步都透明可验证。
              </p>
            </div>
          </Reveal>

          <ol className="mt-8 grid items-stretch gap-4 md:grid-cols-3 md:gap-5">
            {LEARNING_STEPS.map(({ step, title, description, icon: Icon }, index) => (
              <li key={title} className="h-full">
                <Reveal delayMs={index * 80} className="h-full">
                  <div className="matu-glass-strong group/card flex h-full flex-col rounded-panel border border-line/90 p-5 shadow-card transition-[border-color,box-shadow,transform] duration-200 hover:border-brand/45 hover:shadow-elevated motion-safe:hover:-translate-y-0.5 sm:p-6">
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex size-10 items-center justify-center rounded-xl border border-line bg-surface-muted/85 text-ink-muted transition-colors duration-200 group-hover/card:border-brand-line group-hover/card:bg-brand-soft group-hover/card:text-brand-ink">
                        <Icon aria-hidden="true" className="size-5" />
                      </span>
                      <span className="num rounded-pill border border-line/85 bg-surface-muted/70 px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-ink-subtle">
                        STEP {step}
                      </span>
                    </div>
                    <h3 className="mt-5 font-display text-lg font-bold tracking-tight text-ink">
                      {title}
                    </h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted sm:text-[15px]">
                      {description}
                    </p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>

          <div className="matu-glass-soft mt-8 rounded-panel border border-line/90 p-4 shadow-card sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 font-display text-xs font-bold text-ink">
                14 大内置秒测领域（0 模型消耗）：
              </span>
              {ONBOARDING_DOMAINS.map((domain) => (
                <Link
                  key={domain.id}
                  href="/setup"
                  prefetch={false}
                  className="rounded-pill border border-line bg-surface/90 px-3 py-1 text-xs font-medium text-ink-muted shadow-xs transition-colors hover:border-brand hover:bg-brand-soft hover:text-brand-ink"
                >
                  {domain.title}
                </Link>
              ))}
            </div>
          </div>
        </PageContainer>
      </section>

      {/* 第 4 屏：行动收口 */}
      <section aria-labelledby="start-heading">
        <PageContainer width="wide" className="py-12 sm:py-16 lg:py-20">
          <Reveal>
            <h2
              id="start-heading"
              className="font-display text-[clamp(1.85rem,3.5vw,2.75rem)] leading-tight font-bold tracking-[-0.035em] text-ink"
            >
              立即开启你的专属苏格拉底路线
            </h2>
          </Reveal>
          <div className="mt-6 grid gap-4 sm:mt-8 sm:grid-cols-2 sm:gap-5">
            <Reveal delayMs={40}>
              <Link
                href="/setup"
                prefetch={false}
                className="group flex h-full items-start gap-4 rounded-panel border border-brand-line bg-gradient-to-br from-brand-soft/75 via-surface/85 to-surface/85 px-5 py-5 shadow-elevated backdrop-blur-md transition-[border-color,box-shadow,transform] duration-200 hover:border-brand hover:shadow-pop motion-safe:hover:-translate-y-0.5 sm:p-6"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-brand text-on-brand shadow-xs">
                  <Sparkles aria-hidden="true" className="size-5" />
                </span>
                <div className="flex-1">
                  <h3 className="font-display text-base font-bold text-ink">
                    定制学习路线（免登录赠 15 轮）
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                    从 14 大主流方向任选或自定义输入，3 题摸底后即刻生成你的专属知识树并开启真实 AI 苏格拉底对话。
                  </p>
                </div>
                <ChevronRight
                  aria-hidden="true"
                  className="mt-1 size-5 shrink-0 text-brand-ink transition-transform duration-150 group-hover:translate-x-0.5"
                />
              </Link>
            </Reveal>
            <Reveal delayMs={110}>
              <Link
                href="/review"
                prefetch={false}
                className="matu-glass-strong group flex h-full items-start gap-4 rounded-panel border border-line/90 px-5 py-5 shadow-card transition-[border-color,box-shadow,transform] duration-200 hover:border-brand-line hover:shadow-elevated motion-safe:hover:-translate-y-0.5 sm:p-6"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-control border border-violet-line bg-violet-soft text-violet">
                  <RotateCcw aria-hidden="true" className="size-5" />
                </span>
                <div className="flex-1">
                  <h3 className="font-display text-base font-bold text-ink">盲区复习中心</h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                    在工作台暴露的概念与边界误区会自动进入 1 → 3 → 7 → 14 天复习节奏，由苏格拉底导师复查彻底清零薄弱点。
                  </p>
                </div>
                <ChevronRight
                  aria-hidden="true"
                  className="mt-1 size-5 shrink-0 text-ink-subtle transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-brand-ink"
                />
              </Link>
            </Reveal>
          </div>
        </PageContainer>
      </section>
    </>
  );
}
