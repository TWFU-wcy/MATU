"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ChevronDown, Compass, Search } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageContainer } from "@/components/ui/PageContainer";
import { COURSES, COURSE_GROUPS } from "@/lib/course-catalog";
import { cn } from "@/lib/utils";

const FILTERS = ["全部", ...COURSE_GROUPS] as const;

export default function CoursesPage() {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<(typeof FILTERS)[number]>("全部");
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const courses = COURSES.filter((course) => {
    const searchable = [course.title, course.group, course.description, ...course.topics, course.keywords].join(" ").toLowerCase();
    return (group === "全部" || group === course.group) && terms.every((term) => searchable.includes(term));
  });

  return (
    <PageContainer width="wide" className="py-9 sm:py-14 lg:py-16">
      <header className="flex flex-wrap items-end justify-between gap-5 border-b border-line pb-6 sm:pb-8">
        <div>
          <h1 className="text-[clamp(2rem,4.5vw,3.65rem)] leading-tight font-semibold tracking-[-0.05em] text-ink">探索课程</h1>
          <p className="mt-2 max-w-2xl text-base leading-relaxed text-ink-muted">按领域浏览课程，或直接搜索想弄懂的概念。当前可试学 SQL，其他路线提供样例大纲。</p>
        </div>
        <Link href="/explore" className={buttonClass({ variant: "secondary", size: "md" })}>
          <Compass aria-hidden="true" className="size-4 text-brand-ink" />
          不确定从哪开始？
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </header>

      <section aria-label="搜索和筛选课程" className="flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between">
        <label className="flex min-h-12 w-full items-center gap-2.5 rounded-control border border-line bg-surface px-3.5 transition-colors focus-within:border-brand md:max-w-md">
          <Search aria-hidden="true" className="size-5 shrink-0 text-ink-subtle" />
          <span className="sr-only">搜索课程、领域或关键词</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索领域或关键词，如网络、Python、JOIN"
            className="w-full min-w-0 bg-transparent py-2.5 text-base text-ink placeholder:text-ink-subtle focus:outline-none"
          />
        </label>
        <div role="group" aria-label="课程领域" className="flex flex-wrap gap-2">
          {FILTERS.map((filter) => (
            <button
              key={filter}
              type="button"
              aria-pressed={group === filter}
              onClick={() => setGroup(filter)}
              className={cn(
                "min-h-10 rounded-pill border px-3.5 text-sm font-medium transition-colors duration-150 motion-safe:active:scale-[0.98]",
                group === filter ? "border-brand-line bg-brand-soft text-brand-ink" : "border-line bg-surface text-ink-muted hover:text-ink"
              )}
            >
              {filter}
            </button>
          ))}
        </div>
      </section>

      <p className="mb-3 text-sm text-ink-muted" role="status">找到 {courses.length} 条路线</p>
      {courses.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <li id={course.id} key={course.id} className="scroll-mt-nav">
              <Card
                radius="panel"
                padding="none"
                interactive
                className="h-full p-5 shadow-card target:border-brand-line target:bg-brand-soft/35 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-ink-muted">
                  <span>{course.group}</span>
                  <span className={course.lessonPath ? "text-success" : undefined}>{course.lessonPath ? "可试学" : "样例预览"}</span>
                </div>
                <h2 className="mt-2 text-xl font-semibold tracking-tight text-ink">{course.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{course.description}</p>
                {course.lessonPath ? (
                  <Link href={course.lessonPath} className="mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-brand-ink hover:underline">
                    查看 8 个章节 <ArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                ) : (
                  <details className="matu-details group mt-4">
                    <summary className="inline-flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-control text-sm font-medium text-brand-ink [&::-webkit-details-marker]:hidden">
                      查看样例大纲
                      <ChevronDown aria-hidden="true" className="size-4 transition-transform duration-200 group-open:rotate-180" />
                    </summary>
                    <ul className="mt-1 list-disc space-y-1.5 border-t border-line pt-3 pl-5 text-sm leading-relaxed text-ink-muted">
                      {course.topics.map((topic) => <li key={topic}>{topic}</li>)}
                    </ul>
                  </details>
                )}
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <Card radius="panel" padding="lg" className="text-ink">
          <h2 className="font-semibold">没有找到相关课程</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">试试更短的关键词，或把你遇到的问题交给学习方向引导。</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" onClick={() => { setQuery(""); setGroup("全部"); }} className={buttonClass({ variant: "secondary", size: "sm" })}>清空筛选</button>
            <Link href="/explore" className={buttonClass({ variant: "ghost", size: "sm" })}>从一道题开始</Link>
          </div>
        </Card>
      )}
    </PageContainer>
  );
}
