import Link from "next/link";
import { ArrowRight, Compass } from "lucide-react";
import { CoursesCatalogClient } from "@/components/courses/CoursesCatalogClient";
import { buttonClass } from "@/components/ui/Button";
import { PageContainer } from "@/components/ui/PageContainer";
import { COURSES, COURSE_GROUPS } from "@/lib/course-catalog";

export default function CoursesPage() {
  return (
    <PageContainer width="wide" className="py-9 sm:py-14 lg:py-16">
      <header className="flex flex-wrap items-end justify-between gap-5 border-b border-line pb-6 sm:pb-8">
        <div>
          <h1 className="text-[clamp(2rem,4.5vw,3.65rem)] leading-tight font-semibold tracking-[-0.05em] text-ink">
            探索课程
          </h1>
          <p className="mt-2 max-w-2xl text-base leading-relaxed text-ink-muted">
            按领域浏览课程，或直接搜索想弄懂的概念。当前可试学 SQL，其他路线提供样例大纲。
          </p>
        </div>
        <Link href="/explore" className={buttonClass({ variant: "secondary", size: "md" })}>
          <Compass aria-hidden="true" className="size-4 text-brand-ink" />
          不确定从哪开始？
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </header>

      <CoursesCatalogClient courses={COURSES} groups={COURSE_GROUPS} />
    </PageContainer>
  );
}
