import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { HeroInteractiveTrial } from "@/components/home/HeroInteractiveTrial";
import { buttonClass } from "@/components/ui/Button";
import { PageContainer } from "@/components/ui/PageContainer";
import { SQL_CURRICULUM_NODES, SQL_TRACK_META } from "@/lib/mock-curriculum";

const CHAPTERS = ["建模与筛选", "空值与排序", "聚合与连接", "子查询与事务"];

export default function HomePage() {
  return (
    <>
      <section className="border-b border-line bg-surface-muted/35">
        <PageContainer width="wide" className="grid items-center gap-9 py-10 sm:gap-12 sm:py-16 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1fr)] lg:gap-16 lg:py-21">
          <div className="min-w-0">
            <h1 className="text-[clamp(2.35rem,5.1vw,4.25rem)] leading-[1.1] font-semibold tracking-[-0.055em] text-ink">
              读懂 <span className="text-brand-ink">SQL</span>
              <br className="hidden sm:block" /> 的每一步。
            </h1>
            <p className="mt-4 max-w-[28rem] text-base leading-[1.8] text-ink-muted sm:mt-6 sm:text-lg">
              先推导查询结果，再用导师的追问检验你的思路。
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 sm:mt-8">
              <Link href="/learn" className={buttonClass({ size: "lg" })}>
                开始学习
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
              <a href="#curriculum" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-brand-ink hover:underline">
                查看课程路线
              </a>
            </div>
          </div>

          <HeroInteractiveTrial />
        </PageContainer>
      </section>

      <section id="curriculum" aria-labelledby="curriculum-heading" className="scroll-mt-12">
        <PageContainer width="wide" className="py-10 sm:py-16 lg:py-18">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="curriculum-heading" className="text-[clamp(1.65rem,3.3vw,2.6rem)] leading-tight font-semibold tracking-[-0.04em] text-ink">
                {SQL_TRACK_META.title}
              </h2>
              <p className="mt-2 text-base leading-relaxed text-ink-muted">从表和主键起步，沿着 8 个节点学到事务。</p>
            </div>
            <Link href="/courses" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-brand-ink hover:underline">
              浏览全部章节
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          </div>

          <ol className="mt-6 grid border-y border-line sm:grid-cols-2 lg:mt-8 lg:grid-cols-4">
            {CHAPTERS.map((chapter, index) => (
              <li key={chapter} className="border-b border-line py-4 last:border-b-0 sm:py-5 sm:nth-[3]:border-b-0 lg:border-b-0 lg:pr-5 lg:not-first:border-l lg:not-first:pl-5">
                <h3 className="text-base font-semibold text-ink">{chapter}</h3>
                <ul className="mt-2 space-y-1.5 text-sm text-ink-muted">
                  {SQL_CURRICULUM_NODES.slice(index * 2, index * 2 + 2).map((node) => (
                    <li key={node.code} className="flex items-baseline gap-2.5">
                      <span className="font-mono text-xs text-ink-subtle">{node.code}</span>
                      <span>{node.title}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </PageContainer>
      </section>
    </>
  );
}
