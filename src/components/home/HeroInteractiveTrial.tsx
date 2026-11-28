"use client";

import { useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  MessageCircleQuestion,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { QuestionText } from "@/components/ui/QuestionText";
import { cn } from "@/lib/utils";

const OPTIONS = [
  {
    id: "degenerates",
    label: "可以，用了 LEFT JOIN 就会保留没下单的用户",
    diagnosisTone: "warning" as const,
    diagnosisLabel: "发现常见误区：忽略了 WHERE 对补空行的二次过滤",
    reply:
      "先别急着上线——`LEFT JOIN` 确实会为没下单的用户补出一行 `o.status = NULL` 的记录；但紧接着执行 `WHERE o.status = 'paid'` 时，这一行还能通过筛选吗？",
    followUpTitle: "继续往下想一步",
    followUpLabel: "看看导师怎么继续追问",
    followUpReply:
      "在 SQL 执行顺序里，`ON` 发生在连接匹配阶段，而 `WHERE` 发生在连接之后。如果把条件留在 `WHERE`，被左连接保底留下的 `NULL` 行就会被直接筛掉——要想既保留未下单用户、又只统计已支付订单，这个条件应该放到哪个子句里？",
    takeaway:
      "当你自己推导出筛选条件该放的位置时，系统才会点亮这项能力，并把相关易错点收入复习队列。",
  },
  {
    id: "filtered",
    label: "不行，没下单的用户会被 WHERE 过滤掉",
    diagnosisTone: "brand" as const,
    diagnosisLabel: "判断对了！但还需要说清原理才算过关",
    reply:
      "抓得很准！不过先别急着过关——为什么 `LEFT JOIN` 没能保住那些没下单的用户？请试着说说连接后 `o.status` 的取值，以及条件该改写到哪里。",
    followUpTitle: "工作台过关标准",
    followUpLabel: "看看怎样才算真正过关",
    followUpReply:
      "在码途工作台里，只选对结论还不会立刻解锁下一关；当你用自己的话讲清 `ON` 与 `WHERE` 的生效时机差异，并在内置数据库沙盒里亲手跑出包含零订单用户的正确结果，才算真正掌握。",
    takeaway: "通过概念、边界与实操三项验证后，换到多表聚合场景也能稳定避坑。",
  },
] as const;

export function HeroInteractiveTrial({ className }: { className?: string }) {
  const [selected, setSelected] = useState<(typeof OPTIONS)[number]["id"] | null>(null);
  const [showFollowUp, setShowFollowUp] = useState(false);
  const followUpRef = useRef<HTMLDivElement>(null);

  const active = OPTIONS.find(({ id }) => id === selected) ?? null;

  const handleSelect = (id: (typeof OPTIONS)[number]["id"]) => {
    setSelected(id);
    setShowFollowUp(false);
  };

  const handleToggleFollowUp = () => {
    setShowFollowUp((prev) => {
      const next = !prev;
      if (next) {
        window.requestAnimationFrame(() => {
          followUpRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        });
      }
      return next;
    });
  };

  return (
    <section
      aria-labelledby="trial-heading"
      className={cn(
        "matu-glass-strong flex min-w-0 flex-col overflow-hidden rounded-panel border border-line/90 shadow-elevated transition-[border-color,box-shadow] duration-200 hover:border-brand-line hover:shadow-pop",
        className
      )}
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-line bg-surface-muted/55 px-5 py-4 sm:px-7">
        <h3 id="trial-heading" className="inline-flex items-center gap-2 font-display text-base font-bold text-ink">
          <MessageCircleQuestion aria-hidden="true" className="size-4.5 text-brand-ink" />
          苏格拉底追问 · 10 秒现场体验
        </h3>
        <span className="inline-flex items-center gap-1 rounded-pill border border-brand-line bg-brand-soft px-3 py-0.5 text-xs font-semibold text-brand-ink">
          <Sparkles aria-hidden="true" className="size-3.5" />
          绝不直接剧透答案
        </span>
      </div>

      {/* 在宽栏舞台中 1280px+ 采用左右均衡双栏；中窄屏自然上下流式排布避免 SQL 挤断 */}
      <div className="grid divide-y divide-line/80 xl:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] xl:divide-x xl:divide-y-0">
        <div className="flex flex-col justify-between space-y-5 p-6 sm:p-7 xl:p-8">
          <div>
            <span className="text-xs font-semibold tracking-wide text-ink-subtle">
              SQL 高频易错 · LEFT JOIN 与筛选时机
            </span>
            <p className="mt-1.5 text-base leading-relaxed font-semibold text-ink sm:text-lg">
              想统计所有用户的已支付订单数（含 0 单用户），这样写对吗？
            </p>
          </div>

          <pre className="rounded-control border border-code-line bg-code px-4 py-3.5 font-mono text-[13px] leading-relaxed break-words whitespace-pre-wrap text-code-ink sm:text-sm">
            <code>
              {"SELECT u.name, COUNT(o.id)\nFROM users u\nLEFT JOIN orders o ON o.user_id = u.id\nWHERE o.status = 'paid'\nGROUP BY u.id;"}
            </code>
          </pre>

          <div role="group" aria-label="选择你的判断" className="grid gap-2.5 sm:grid-cols-2">
            {OPTIONS.map(({ id, label }) => {
              const isSelected = selected === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelect(id)}
                  className={cn(
                    "flex min-h-12 w-full items-center gap-2.5 rounded-control border px-3.5 py-2.5 text-left text-sm transition-[background-color,border-color,color,box-shadow,transform] duration-150 motion-safe:active:scale-[0.99]",
                    isSelected
                      ? "border-brand bg-brand-soft font-semibold text-brand-ink shadow-xs ring-1 ring-brand/25"
                      : "border-line bg-surface-muted/45 text-ink hover:border-line-strong hover:bg-surface"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-4 shrink-0 rounded-full border transition-[border-width,border-color] duration-150",
                      isSelected ? "border-[5px] border-brand" : "border-line-strong bg-surface"
                    )}
                  />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div aria-live="polite" className="flex flex-col justify-center bg-surface-muted/25 p-6 sm:p-7 xl:p-8">
          {!active ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <span className="inline-flex size-10 items-center justify-center rounded-full border border-brand-line bg-brand-soft text-brand-ink">
                <MessageCircleQuestion aria-hidden="true" className="size-5" />
              </span>
              <p className="mt-3 font-display text-sm font-semibold text-ink">
                等待你的第一反应判断
              </p>
              <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-ink-muted">
                点击左侧任一选项，立即体验码途导师如何先定位认知盲区，再用追问带你亲手推导出结论。
              </p>
            </div>
          ) : (
            <div key={active.id} className="matu-enter flex h-full flex-col justify-between space-y-4">
              <div className="space-y-3.5">
                <div
                  className={cn(
                    "inline-flex max-w-full items-center gap-1.5 rounded-pill border px-3 py-1 text-xs font-semibold",
                    active.diagnosisTone === "warning"
                      ? "border-warning-line bg-warning-soft text-warning"
                      : "border-brand-line bg-brand-soft text-brand-ink"
                  )}
                >
                  {active.diagnosisTone === "warning" ? (
                    <ShieldAlert aria-hidden="true" className="size-3.5 shrink-0" />
                  ) : (
                    <CheckCircle2 aria-hidden="true" className="size-3.5 shrink-0" />
                  )}
                  <span>{active.diagnosisLabel}</span>
                </div>

                <div className="rounded-control bg-brand-soft/50 px-4 py-3.5">
                  <p className="text-xs font-bold text-brand-ink">码途导师 · 苏格拉底反问</p>
                  <div className="mt-1.5 text-sm leading-[1.75] text-ink">
                    <QuestionText text={active.reply} />
                  </div>
                </div>

                <div className="space-y-3">
                  <button
                    type="button"
                    aria-expanded={showFollowUp}
                    onClick={handleToggleFollowUp}
                    className={cn(
                      "inline-flex min-h-10 items-center gap-1.5 rounded-control border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                      showFollowUp
                        ? "border-brand bg-brand text-on-brand hover:bg-brand-strong"
                        : "border-brand-line bg-surface text-brand-ink hover:bg-brand-soft"
                    )}
                  >
                    <HelpCircle aria-hidden="true" className="size-3.5 shrink-0" />
                    <span>{showFollowUp ? "收起追问详情" : active.followUpLabel}</span>
                    {showFollowUp ? (
                      <ChevronUp aria-hidden="true" className="size-3.5 shrink-0" />
                    ) : (
                      <ChevronDown aria-hidden="true" className="size-3.5 shrink-0" />
                    )}
                  </button>

                  {showFollowUp && (
                    <div
                      ref={followUpRef}
                      className="matu-enter space-y-2 border-t border-line/80 pt-3"
                    >
                      <p className="inline-flex items-center gap-1.5 text-xs font-bold text-teal">
                        <Sparkles aria-hidden="true" className="size-3.5 shrink-0" />
                        {active.followUpTitle}
                      </p>
                      <div className="text-[13px] leading-relaxed text-ink sm:text-sm">
                        <QuestionText text={active.followUpReply} />
                      </div>
                      <p className="text-xs leading-relaxed text-ink-muted">{active.takeaway}</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/80 pt-3.5">
                <span className="text-xs text-ink-muted">想亲手用完整知识树 + 沙盒验证一下？</span>
                <ButtonLink href="/setup" variant="primary" size="sm">
                  定制我的学习路线
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </ButtonLink>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
