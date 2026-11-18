"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, ListTree } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Textarea } from "@/components/ui/Field";
import { PageContainer } from "@/components/ui/PageContainer";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { COURSES } from "@/lib/course-catalog";
import { GUIDE_TOPICS, SAMPLE_QUESTION } from "@/lib/question-guide";

export default function ExplorePage() {
  const [input, setInput] = useState("");
  const [submittedQuestion, setSubmittedQuestion] = useState("");
  const [completed, setCompleted] = useState<Set<string>>(() => new Set());
  const topics = submittedQuestion ? GUIDE_TOPICS.filter(({ pattern }) => pattern.test(submittedQuestion)) : [];

  const generate = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const question = input.trim();
    if (!question) return;
    if (question !== submittedQuestion) setCompleted(new Set());
    setSubmittedQuestion(question);
  };

  const toggleStep = (key: string) => {
    setCompleted((previous) => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <PageContainer width="default" className="py-8 sm:py-12">
      <Link href="/courses" className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-ink-muted hover:text-brand-ink hover:underline">
        <ArrowLeft aria-hidden="true" className="size-4" /> 浏览课程
      </Link>
      <header className="max-w-2xl pb-5 pt-3 sm:pb-7">
        <h1 className="text-[clamp(2rem,4.5vw,3.5rem)] leading-tight font-semibold tracking-[-0.05em] text-ink">从一道题开始</h1>
        <p className="mt-3 text-base leading-relaxed text-ink-muted">把卡住的问题贴进来，看看它可能涉及哪些领域，以及每个领域可以先练哪一步。</p>
      </header>

      <Card radius="panel" padding="none" className="p-4 shadow-card sm:p-6">
        <form onSubmit={generate}>
          <label htmlFor="guide-question" className="font-semibold text-ink">你遇到了什么问题？</label>
          <Textarea
            id="guide-question"
            rows={4}
            maxLength={2000}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            aria-describedby="guide-note"
            placeholder="粘贴题目，或描述你试了什么、卡在哪里"
            className="matu-autogrow mt-3 bg-canvas text-base leading-relaxed"
          />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="submit" disabled={!input.trim()} className={buttonClass({ size: "md" })}>
              <ListTree aria-hidden="true" className="size-4" /> 拆解学习方向
            </button>
            <button type="button" onClick={() => setInput(SAMPLE_QUESTION)} className={buttonClass({ variant: "ghost", size: "md" })}>
              填入示例
            </button>
          </div>
          <p id="guide-note" className="mt-3 text-sm leading-relaxed text-ink-muted">本地预览会按关键词匹配示例学习步骤。完成记录只保留在当前页面。</p>
        </form>
      </Card>

      <p role="status" className="sr-only">
        {submittedQuestion ? (topics.length ? `找到 ${topics.length} 个学习方向` : "没有找到可匹配的学习方向") : ""}
      </p>
      {submittedQuestion && (
        <section key={submittedQuestion} aria-labelledby="guide-result" className="matu-enter mt-8 sm:mt-10">
          <h2 id="guide-result" className="text-2xl font-semibold tracking-tight text-ink">学习方向与进度</h2>
          <p className="mt-2 break-words text-sm leading-relaxed text-ink-muted">题目：{submittedQuestion}</p>
          {topics.length ? (
            <ul className="mt-4 grid gap-4 lg:grid-cols-2">
              {topics.map(({ courseId, steps }) => {
                const course = COURSES.find(({ id }) => id === courseId);
                const count = steps.filter(({ title }) => completed.has(`${courseId}-${title}`)).length;
                return (
                  <li key={courseId}>
                    <Card radius="panel" padding="none" className="matu-enter p-4 sm:p-5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-lg font-semibold text-ink">{course?.title}</h3>
                        <span className="num text-xs text-ink-muted">完成 {count} / {steps.length} 步</span>
                      </div>
                      <ProgressBar
                        className="mt-2"
                        tone={count === steps.length ? "success" : "brand"}
                        label={`${course?.title}的预览计划进度`}
                        value={(count / steps.length) * 100}
                      />
                      <ul className="mt-3 divide-y divide-line">
                        {steps.map(({ title, description }) => {
                          const key = `${courseId}-${title}`;
                          const checked = completed.has(key);
                          return (
                            <li key={key}>
                              <label className="flex cursor-pointer items-start gap-3 py-3 transition-opacity duration-150">
                                <input
                                  type="checkbox"
                                  aria-label={title}
                                  checked={checked}
                                  onChange={() => toggleStep(key)}
                                  className="mt-0.5 size-4 shrink-0 accent-brand"
                                />
                                <span className={checked ? "opacity-70" : undefined}>
                                  <span className="block text-sm font-medium text-ink">{title}</span>
                                  <span className="mt-1 block text-sm leading-relaxed text-ink-muted">{description}</span>
                                </span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                      {course && (
                        <Link href={course.lessonPath ?? `/courses#${course.id}`} className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-brand-ink hover:underline">
                          {course.lessonPath ? "查看课程章节" : "查看样例路线"}
                          <ArrowRight aria-hidden="true" className="size-4" />
                        </Link>
                      )}
                    </Card>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Card radius="panel" padding="sm" className="mt-4 text-sm leading-relaxed text-ink-muted">
              暂时没有匹配到领域。试着补上题目里的工具、概念或报错，比如 HTTP、数组或 Python。
            </Card>
          )}
        </section>
      )}
    </PageContainer>
  );
}
