import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, BookOpen, ChevronRight, Compass, GitBranch, MessageCircle, RotateCcw } from "lucide-react";
import { HeroInteractiveTrial } from "@/components/home/HeroInteractiveTrial";
import { PageContainer } from "@/components/ui/PageContainer";
import { Reveal } from "@/components/ui/Reveal";

const LEARNING_STEPS = [
  {
    title: "沿着路线找到起点",
    description: "按前置知识组织课程。打开当前节点，就知道这节要弄懂什么、后面能学什么。",
    icon: GitBranch,
  },
  {
    title: "用追问理清思路",
    description: "先写下自己的判断。卡住时，导师从概念、边界到关键步骤逐层提示，留出自己推导的空间。",
    icon: MessageCircle,
  },
  {
    title: "把盲区变成下一次练习",
    description: "用独立变式检查能否迁移。没弄清楚的部分进入复习，下一次从具体卡点继续。",
    icon: RotateCcw,
  },
];

const EXAMPLE_ROUTE = [
  { title: "定位问题", detail: "先找出请求、查询还是页面渲染变慢", colorClass: "bg-hero-dot-1" },
  { title: "拆开知识点", detail: "请求流程、数据库查询、数据量与开销", colorClass: "bg-hero-dot-2" },
  { title: "找到学习方向", detail: "计算机网络 · 数据库 · 前端开发", colorClass: "bg-hero-dot-3" },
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
            <p className="mb-4 text-sm font-medium tracking-wide text-hero-ink-muted">码途 MATU · 计算机学习平台</p>
            <h1 id="home-heading" className="text-[clamp(2.6rem,5.65vw,4.9rem)] leading-[1.13] font-semibold tracking-[-0.055em]">
              <span className="block">从一个问题，</span>
              <span className="block text-hero-ink-accent">学会一类问题。</span>
            </h1>
            <p className="mt-5 max-w-[30rem] text-base leading-[1.85] text-pretty text-hero-ink-soft sm:mt-6 sm:text-lg">
              码途把计算机知识编成学习路线。跟着导师推导，用独立练习验证理解，再复习还没弄懂的地方。
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 sm:mt-9">
              <Link
                href="/courses"
                className="inline-flex min-h-11 items-center gap-2 rounded-control bg-hero-btn-bg px-4 py-2.5 text-sm font-semibold text-hero-btn-ink transition-[background-color,transform,box-shadow] duration-150 hover:bg-white hover:shadow-pop motion-safe:hover:-translate-y-px motion-safe:active:scale-[0.98]"
              >
                探索课程路线 <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
              <a href="#method" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-hero-ink transition-opacity hover:underline">
                了解码途 <ArrowDown aria-hidden="true" className="size-4" />
              </a>
            </div>
          </div>

          <figure className="matu-enter min-w-0 rounded-panel border border-hero-line bg-hero-panel/95 p-5 shadow-[0_20px_50px_-20px_#070d1d] transition-[border-color,transform] duration-300 hover:border-hero-ink-accent/50 sm:p-7">
            <figcaption className="flex items-center gap-2 text-sm font-medium text-hero-ink-caption">
              <Compass aria-hidden="true" className="size-4 text-hero-dot-1" />
              从题目到学习方向 · 示例
            </figcaption>
            <blockquote className="mt-3.5 rounded-control border border-hero-quote-line bg-hero-quote px-4 py-3.5 text-lg leading-relaxed font-medium text-hero-ink sm:text-xl">
              为什么网页的数据一多就变慢？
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
            <Link href="/explore" className="group/link mt-4 flex items-center gap-2 border-t border-hero-line-soft pt-4 text-sm font-medium text-hero-ink-link hover:underline">
              看一道题怎样拆开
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
                在码途，怎么学？
              </h2>
              <p className="max-w-xl text-base leading-[1.8] text-ink-muted">
                适合正在打基础的计算机学生、转码学习者，以及想从一道具体题补齐知识的人。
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
        </PageContainer>
      </section>

      <section aria-labelledby="try-heading" className="border-b border-line bg-surface-muted/45">
        <PageContainer width="wide" className="grid items-center gap-7 py-12 sm:py-18 lg:grid-cols-[0.8fr_1fr] lg:gap-16 lg:py-22">
          <Reveal>
            <div>
              <h2 id="try-heading" className="text-[clamp(1.9rem,3.8vw,3.2rem)] leading-tight font-semibold tracking-[-0.045em] text-ink">
                亲手试一次，<br className="hidden sm:block" />感受导师怎么追问。
              </h2>
              <p className="mt-4 max-w-lg text-base leading-[1.8] text-ink-muted">
                选一个你觉得对的答案，看看追问会把注意力放在哪里。这里用数据库中的空值举例。
              </p>
              <Link href="/learn" className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand-ink hover:underline">
                打开学习工作台 <ArrowRight aria-hidden="true" className="size-4" />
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
              找到你的起点
            </h2>
          </Reveal>
          <div className="mt-6 grid gap-3 sm:mt-8 sm:grid-cols-2 sm:gap-5">
            <Reveal delayMs={40}>
              <Link
                href="/courses"
                className="group flex h-full items-start gap-4 rounded-panel border border-line bg-surface px-4 py-5 shadow-card transition-[border-color,box-shadow,transform] duration-200 hover:border-brand-line hover:shadow-pop motion-safe:hover:-translate-y-0.5 sm:p-6"
              >
                <BookOpen aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand-ink" />
                <div className="flex-1">
                  <h3 className="text-base font-semibold text-ink">按课程开始</h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">搜索想补的领域，预览课程大纲，按前置知识逐节学习。</p>
                </div>
                <ChevronRight aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-ink-subtle transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-brand-ink" />
              </Link>
            </Reveal>
            <Reveal delayMs={120}>
              <Link
                href="/explore"
                className="group flex h-full items-start gap-4 rounded-panel border border-line bg-surface px-4 py-5 shadow-card transition-[border-color,box-shadow,transform] duration-200 hover:border-brand-line hover:shadow-pop motion-safe:hover:-translate-y-0.5 sm:p-6"
              >
                <Compass aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand-ink" />
                <div className="flex-1">
                  <h3 className="text-base font-semibold text-ink">从一道题开始</h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">不知道该学什么时，试试把题目拆成知识点，再看它们分别属于哪些领域。</p>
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
