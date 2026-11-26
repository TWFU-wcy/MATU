import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  Code2,
  Compass,
  GitBranch,
  MessageCircle,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { HeroInteractiveTrial } from "@/components/home/HeroInteractiveTrial";
import { PageContainer } from "@/components/ui/PageContainer";
import { Reveal } from "@/components/ui/Reveal";
import { ONBOARDING_DOMAINS } from "@/lib/onboarding-domains";

const LEARNING_STEPS = [
  {
    title: "① 选领域 + 3 题秒测水平",
    description: "覆盖 SQL、Python、Go、前端、算法、网络等 14 大主流领域本地秒出 3 题（0 模型消耗），也支持输入任意冷门方向。",
    icon: Compass,
  },
  {
    title: "② AI 排布专属前置知识树",
    description: "基于 3 道阶梯作答识别已掌握与盲区，动态生成 5~6 个前置有序节点、推荐起点与每节初始练习代码。",
    icon: GitBranch,
  },
  {
    title: "③ 苏格拉底追问 + 盲区复习",
    description: "先严格评估再流式追问，绝不直接贴答案；暴露误区自动沉淀到期复习队列，独立过关才点亮掌握度。",
    icon: MessageCircle,
  },
];

const EXAMPLE_ROUTE = [
  { title: "Step 1 · 14 大领域或自定义选题", detail: "主流领域 3 题本地秒出，附快捷示范作答体验", colorClass: "bg-hero-dot-1" },
  { title: "Step 2 · AI 诊断生成前置知识树", detail: "已掌握基础自动跳过，精准定位卡点起点", colorClass: "bg-hero-dot-2" },
  { title: "Step 3 · 实时追问 + 盲区复查闭环", detail: "免登录即赠 15 轮真实 AI 苏格拉底对话体验", colorClass: "bg-hero-dot-3" },
];

export default function HomePage() {
  return (
    <>
      <section className="relative isolate overflow-hidden bg-hero-bg text-hero-ink" aria-labelledby="home-heading">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_80%_20%,var(--matu-hero-glow)_0%,transparent_58%),linear-gradient(130deg,var(--matu-hero-bg)_45%,var(--matu-hero-bg-end)_100%)]"
        />
        <div
          aria-hidden="true"
          className="matu-orb-drift absolute -top-60 -right-28 -z-10 aspect-square w-[46rem] rounded-full border border-white/10 shadow-[0_0_0_60px_#ffffff07,0_0_0_120px_#ffffff04] max-sm:hidden"
        />
        <PageContainer width="wide" className="grid items-center gap-11 py-14 sm:gap-14 sm:py-20 lg:grid-cols-[1fr_minmax(0,0.87fr)] lg:gap-20 lg:py-24">
          <div className="matu-hero-stagger min-w-0">
            <p className="mb-4 text-sm font-medium tracking-wide text-hero-ink-muted">
              码途 MATU · 全学科苏格拉底编程导师
            </p>
            <h1 id="home-heading" className="text-[clamp(2.5rem,5.4vw,4.65rem)] leading-[1.13] font-semibold tracking-[-0.055em]">
              <span className="block">先诊水平再造路线，</span>
              <span className="block text-hero-ink-accent">用追问学会一类题。</span>
            </h1>
            <p className="mt-5 max-w-[32rem] text-base leading-[1.85] text-pretty text-hero-ink-soft sm:mt-6 sm:text-lg">
              打开即用、免登录即赠 15 轮真实 AI 体验。用 3 道阶梯题摸清你的真实起点，生成专属前置知识树，再用“不直接剧透答案”的苏格拉底对话帮你把概念、边界与实战真正学透。
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 sm:mt-9">
              <Link
                href="/setup"
                className="inline-flex min-h-11 items-center gap-2 rounded-control bg-hero-btn-bg px-5 py-2.5 text-sm font-semibold text-hero-btn-ink transition-[background-color,transform,box-shadow] duration-150 hover:bg-white hover:shadow-pop motion-safe:hover:-translate-y-px motion-safe:active:scale-[0.98]"
              >
                <Sparkles aria-hidden="true" className="size-4" />
                定制学习路线并开始（免登录赠 15 轮）
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
              <a href="#method" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-hero-ink transition-opacity hover:underline">
                查看完整学习闭环 <ArrowDown aria-hidden="true" className="size-4" />
              </a>
            </div>
          </div>

          <figure className="matu-enter min-w-0 rounded-panel border border-hero-line bg-hero-panel/95 p-5 shadow-[0_20px_50px_-20px_#070d1d] transition-[border-color,transform] duration-300 hover:border-hero-ink-accent/50 sm:p-7">
            <figcaption className="flex items-center gap-2 text-sm font-medium text-hero-ink-caption">
              <Code2 aria-hidden="true" className="size-4 text-hero-dot-1" />
              端到端学习工作流 · 3 步直达工作台
            </figcaption>
            <blockquote className="mt-3.5 rounded-control border border-hero-quote-line bg-hero-quote px-4 py-3.5 text-base leading-relaxed font-medium text-hero-ink sm:text-lg">
              告别“直接抄 AI 代码，下次还是不会”——先摸底排路，再逐层推导。
            </blockquote>
            <ol className="mt-4">
              {EXAMPLE_ROUTE.map(({ title, detail, colorClass }, index) => (
                <li key={title} className="group/step relative flex items-start gap-3 py-2.5">
                  <span
                    aria-hidden="true"
                    className={`relative z-10 mt-1.5 size-2.5 shrink-0 rounded-full transition-transform duration-200 group-hover/step:scale-125 ${colorClass}`}
                  />
                  {index < EXAMPLE_ROUTE.length - 1 && (
                    <span aria-hidden="true" className="absolute top-5 bottom-[-0.75rem] left-[0.28rem] w-px bg-hero-line" />
                  )}
                  <span>
                    <span className="block text-sm font-semibold text-hero-ink">{title}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-hero-ink-detail">{detail}</span>
                  </span>
                </li>
              ))}
            </ol>
            <Link href="/setup" className="group/link mt-4 flex items-center gap-2 border-t border-hero-line-soft pt-4 text-sm font-medium text-hero-ink-link hover:underline">
              立即选一个领域做 3 题摸底
              <ArrowUpRight aria-hidden="true" className="size-4 transition-transform duration-150 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
            </Link>
          </figure>
        </PageContainer>
      </section>

      <section id="method" aria-labelledby="method-heading" className="border-b border-line">
        <PageContainer width="wide" className="py-12 sm:py-18 lg:py-22">
          <Reveal>
            <div className="grid gap-4 md:grid-cols-2 md:items-end md:gap-10">
              <h2 id="method-heading" className="text-[clamp(1.9rem,3.8vw,3.2rem)] leading-tight font-semibold tracking-[-0.045em] text-ink">
                在码途，完整闭环怎么跑？
              </h2>
              <p className="max-w-xl text-base leading-[1.8] text-ink-muted">
                从 14 大主流计算机学科到本地 3 题定级、AI 编排知识树、双步苏格拉底引导与盲区复习，全程透明可验证。
              </p>
            </div>
          </Reveal>
          <ol className="mt-7 grid divide-y divide-line border-y border-line md:mt-10 md:grid-cols-3 md:divide-x md:divide-y-0">
            {LEARNING_STEPS.map(({ title, description, icon: Icon }, index) => (
              <li key={title} className="py-5 md:px-6 md:py-7 md:first:pl-0 md:last:pr-0">
                <Reveal delayMs={index * 90}>
                  <div className="group/card">
                    <div className="mb-3 flex size-10 items-center justify-center rounded-control bg-brand-soft text-brand-ink transition-transform duration-200 motion-safe:group-hover/card:scale-105">
                      <Icon aria-hidden="true" className="size-5" />
                    </div>
                    <h3 className="text-lg font-semibold text-ink">{title}</h3>
                    <p className="mt-2 max-w-[27rem] text-base leading-relaxed text-ink-muted">{description}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>

          <div className="mt-8 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-ink-subtle">14 大内置秒测领域：</span>
            {ONBOARDING_DOMAINS.map((domain) => (
              <Link
                key={domain.id}
                href="/setup"
                className="rounded-pill border border-line bg-surface px-3 py-1 text-xs text-ink-muted transition-colors hover:border-brand-line hover:text-brand-ink"
              >
                {domain.title}
              </Link>
            ))}
          </div>
        </PageContainer>
      </section>

      <section aria-labelledby="try-heading" className="border-b border-line bg-surface-muted/45">
        <PageContainer width="wide" className="grid items-center gap-7 py-12 sm:py-18 lg:grid-cols-[0.8fr_1fr] lg:gap-16 lg:py-22">
          <Reveal>
            <div>
              <h2 id="try-heading" className="text-[clamp(1.9rem,3.8vw,3.2rem)] leading-tight font-semibold tracking-[-0.045em] text-ink">
                先体验 10 秒，<br className="hidden sm:block" />感受导师怎么追问。
              </h2>
              <p className="mt-4 max-w-lg text-base leading-[1.8] text-ink-muted">
                选一个你觉得对的答案，看看苏格拉底式反问如何把注意力引向关键边界，而不是直接把答案糊在脸上。
              </p>
              <Link href="/setup" className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand-ink hover:underline">
                定制我的专属路线并进入工作台 <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          </Reveal>
          <Reveal delayMs={100}>
            <HeroInteractiveTrial />
          </Reveal>
        </PageContainer>
      </section>

      <section aria-labelledby="start-heading">
        <PageContainer width="wide" className="py-12 sm:py-18 lg:py-22">
          <Reveal>
            <h2 id="start-heading" className="text-[clamp(1.9rem,3.8vw,3.2rem)] leading-tight font-semibold tracking-[-0.045em] text-ink">
              立即开始你的专属路线
            </h2>
          </Reveal>
          <div className="mt-6 grid gap-3 sm:mt-8 sm:grid-cols-2 sm:gap-5">
            <Reveal delayMs={40}>
              <Link
                href="/setup"
                className="group flex h-full items-start gap-4 rounded-panel border border-brand-line bg-surface px-4 py-5 shadow-card transition-[border-color,box-shadow,transform] duration-200 hover:border-brand hover:shadow-pop motion-safe:hover:-translate-y-0.5 sm:p-6"
              >
                <Sparkles aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand-ink" />
                <div className="flex-1">
                  <h3 className="text-base font-semibold text-ink">定制学习路线（免登录赠 15 轮）</h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                    从 14 大主流方向任选或自定义输入，3 题摸底后即刻生成你的专属知识树并开启真实 AI 苏格拉底对话。
                  </p>
                </div>
                <ChevronRight aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-ink-subtle transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-brand-ink" />
              </Link>
            </Reveal>
            <Reveal delayMs={120}>
              <Link
                href="/review"
                className="group flex h-full items-start gap-4 rounded-panel border border-line bg-surface px-4 py-5 shadow-card transition-[border-color,box-shadow,transform] duration-200 hover:border-brand-line hover:shadow-pop motion-safe:hover:-translate-y-0.5 sm:p-6"
              >
                <RotateCcw aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand-ink" />
                <div className="flex-1">
                  <h3 className="text-base font-semibold text-ink">盲区复习中心</h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                    在工作台暴露的概念与边界误区会自动进入 1 → 3 → 7 → 14 天复习节奏，集中复查彻底清零薄弱点。
                  </p>
                </div>
                <ChevronRight aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-ink-subtle transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-brand-ink" />
              </Link>
            </Reveal>
          </div>
        </PageContainer>
      </section>
    </>
  );
}
