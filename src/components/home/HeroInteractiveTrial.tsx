"use client";

import { useState } from "react";
import { BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";

const OPTIONS = [
  {
    id: "matches",
    label: "查出所有未填写邮箱的用户",
    reply: "假设这一行的邮箱是 NULL。等号能判断两个未知值相等吗？想想 WHERE 只会保留什么样的判断结果。",
  },
  {
    id: "empty",
    label: "一条记录也查不到",
    reply: "为什么连邮箱确实为空的那行也被排除了？试着说出 WHERE 条件会得到什么结果，再想想如何检查空值。",
  },
] as const;

export function HeroInteractiveTrial() {
  const [selected, setSelected] = useState<(typeof OPTIONS)[number]["id"] | null>(null);
  const reply = OPTIONS.find(({ id }) => id === selected)?.reply;

  return (
    <section
      aria-labelledby="trial-heading"
      className="min-w-0 rounded-panel border border-line bg-surface shadow-pop transition-shadow duration-200 hover:shadow-modal"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line px-4 py-3 sm:px-6 sm:py-4">
        <h2 id="trial-heading" className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
          <BookOpen aria-hidden="true" className="size-4 text-brand-ink" />
          免登录试学
        </h2>
        <span className="text-xs font-medium text-ink-muted">NULL 与三值逻辑</span>
      </div>

      <div className="space-y-3 px-4 py-4 sm:space-y-4 sm:px-6 sm:py-5">
        <p className="text-base leading-relaxed font-medium text-ink sm:text-lg">这条查询能找到没填邮箱的用户吗？</p>
        <pre className="rounded-control bg-code px-3.5 py-3 font-mono text-[13px] leading-relaxed break-words whitespace-pre-wrap text-code-ink sm:px-4 sm:py-3.5 sm:text-sm">
          <code>{"SELECT id\nFROM users\nWHERE email = NULL;"}</code>
        </pre>
        <div role="group" aria-label="选择你的判断" className="space-y-2">
          {OPTIONS.map(({ id, label }) => {
            const isSelected = selected === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelected(id)}
                className={cn(
                  "flex min-h-11 w-full items-center gap-3 rounded-control border px-3 py-2 text-left text-sm transition-[background-color,border-color,color,transform] duration-150 motion-safe:active:scale-[0.99]",
                  isSelected
                    ? "border-brand-line bg-brand-soft font-medium text-brand-ink"
                    : "border-line text-ink hover:border-line-strong hover:bg-surface-muted"
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-4 shrink-0 rounded-full border transition-[border-width,border-color] duration-150",
                    isSelected ? "border-[5px] border-brand" : "border-line-strong"
                  )}
                />
                {label}
              </button>
            );
          })}
        </div>
        <div aria-live="polite">
          {reply && (
            <div key={selected} className="matu-enter border-l-2 border-brand-line pl-3">
              <p className="mb-1 text-xs font-semibold text-brand-ink">导师追问</p>
              <p className="text-sm leading-relaxed text-ink">{reply}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
