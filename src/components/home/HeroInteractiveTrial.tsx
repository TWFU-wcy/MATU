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
import { T } from "@/components/ui/T";
import { useLocale, useT } from "@/lib/i18n/locale";
import { cn } from "@/lib/utils";

const OPTIONS = [
  {
    id: "degenerates",
    labelZh: "可以，用了 LEFT JOIN 就会保留没下单的用户",
    labelEn: "Yes — LEFT JOIN keeps users without orders",
    diagnosisTone: "warning" as const,
    diagnosisLabelZh: "发现常见误区：忽略了 WHERE 对补空行的二次过滤",
    diagnosisLabelEn: "Common misconception: WHERE filters the padded rows again",
    replyZh:
      "先别急着上线——`LEFT JOIN` 确实会为没下单的用户补出一行 `o.status = NULL` 的记录；但紧接着执行 `WHERE o.status = 'paid'` 时，这一行还能通过筛选吗？",
    replyEn:
      "Hold on before shipping — `LEFT JOIN` does pad a row with `o.status = NULL` for users without orders. But when `WHERE o.status = 'paid'` runs right after, can that row still pass the filter?",
    followUpTitleZh: "继续往下想一步",
    followUpTitleEn: "Think one step further",
    followUpLabelZh: "看看导师怎么继续追问",
    followUpLabelEn: "See how the tutor follows up",
    followUpReplyZh:
      "在 SQL 执行顺序里，`ON` 发生在连接匹配阶段，而 `WHERE` 发生在连接之后。如果把条件留在 `WHERE`，被左连接保底留下的 `NULL` 行就会被直接筛掉——要想既保留未下单用户、又只统计已支付订单，这个条件应该放到哪个子句里？",
    followUpReplyEn:
      "In SQL's execution order, `ON` runs during join matching while `WHERE` runs after the join. If the condition stays in `WHERE`, the `NULL` rows kept by the left join get filtered out. To keep users without orders AND count only paid orders, which clause should hold the condition?",
    takeawayZh:
      "当你自己推导出筛选条件该放的位置时，系统才会点亮这项能力，并把相关易错点收入复习队列。",
    takeawayEn:
      "When you derive where the condition belongs yourself, the system lights up this skill and queues the pitfall for review.",
  },
  {
    id: "filtered",
    labelZh: "不行，没下单的用户会被 WHERE 过滤掉",
    labelEn: "No — users without orders get filtered out by WHERE",
    diagnosisTone: "brand" as const,
    diagnosisLabelZh: "判断对了！但还需要说清原理才算过关",
    diagnosisLabelEn: "Correct! But you still need to explain why",
    replyZh:
      "抓得很准！不过先别急着过关——为什么 `LEFT JOIN` 没能保住那些没下单的用户？请试着说说连接后 `o.status` 的取值，以及条件该改写到哪里。",
    replyEn:
      "Spot on! But don't rush past it — why did `LEFT JOIN` fail to keep those users? Describe what `o.status` becomes after the join and where the condition should move.",
    followUpTitleZh: "工作台过关标准",
    followUpTitleEn: "What counts as passing",
    followUpLabelZh: "看看怎样才算真正过关",
    followUpLabelEn: "See what real mastery takes",
    followUpReplyZh:
      "在码途工作台里，只选对结论还不会立刻解锁下一关；当你用自己的话讲清 `ON` 与 `WHERE` 的生效时机差异，并在内置数据库沙盒里亲手跑出包含零订单用户的正确结果，才算真正掌握。",
    followUpReplyEn:
      "In the MATU workbench, picking the right conclusion alone does not unlock the next node. You pass when you explain the timing difference between `ON` and `WHERE` in your own words and reproduce the correct result — including zero-order users — in the built-in database sandbox.",
    takeawayZh: "通过概念、边界与实操三项验证后，换到多表聚合场景也能稳定避坑。",
    takeawayEn:
      "After concept, boundary and hands-on checks pass, you can avoid the same pitfall in multi-table aggregation too.",
  },
] as const;

type Option = (typeof OPTIONS)[number];

export function HeroInteractiveTrial({ className }: { className?: string }) {
  const locale = useLocale();
  const t = useT();
  const [selected, setSelected] = useState<Option["id"] | null>(null);
  const [showFollowUp, setShowFollowUp] = useState(false);
  const followUpRef = useRef<HTMLDivElement>(null);

  const active = OPTIONS.find(({ id }) => id === selected) ?? null;
  const pick = (option: Option, zhKey: keyof Option, enKey: keyof Option) =>
    locale === "en" ? (option[enKey] as string) : (option[zhKey] as string);

  const handleSelect = (id: Option["id"]) => {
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
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-line bg-surface-muted/55 px-6 py-4.5 sm:px-8">
        <h3 id="trial-heading" className="inline-flex items-center gap-2.5 font-display text-lg font-bold text-ink sm:text-xl">
          <MessageCircleQuestion aria-hidden="true" className="size-5.5 text-brand-ink" />
          <T zh="苏格拉底追问 · 10 秒现场体验" en="Socratic follow-up · 10-second demo" />
        </h3>
        <span className="inline-flex items-center gap-1.5 rounded-pill border border-brand-line bg-brand-soft px-3.5 py-1 text-[13px] font-semibold text-brand-ink sm:text-sm">
          <Sparkles aria-hidden="true" className="size-4" />
          <T zh="绝不直接剧透答案" en="Never spoils the answer" />
        </span>
      </div>

      {/* 桌面端（1024px+）即启用左右双栏确保 16:9 笔记本短屏高度下完整入画；移动与平板垂直流式排布 */}
      <div className="grid flex-1 divide-y divide-line/80 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:divide-x lg:divide-y-0">
        <div className="flex flex-col justify-between space-y-5 p-5 sm:p-7 xl:p-9">
          <div>
            <span className="text-sm font-semibold tracking-wide text-brand-ink">
              <T zh="SQL 高频易错 · LEFT JOIN 与筛选时机" en="Common SQL trap · LEFT JOIN and filter timing" />
            </span>
            <p className="mt-2.5 font-display text-xl leading-snug font-bold text-ink sm:text-[24px]">
              <T
                zh="想统计所有用户的已支付订单数（含 0 单用户），这样写对吗？"
                en="Want every user's paid-order count (including zero-order users). Is this right?"
              />
            </p>
          </div>

          <div className="overflow-hidden rounded-2xl border border-code-line bg-code shadow-xs">
            <div className="flex items-center justify-between border-b border-code-line/70 px-5 py-2.5 font-mono text-xs text-code-ink/75 sm:text-[13px]">
              <span>query.sql</span>
              <span>
                <T zh="SQLite 执行序排查" en="SQLite execution-order check" />
              </span>
            </div>
            <pre className="px-5 py-4.5 font-mono text-[14px] leading-relaxed break-words whitespace-pre-wrap text-code-ink sm:text-[15.5px]">
              <code>
                {"SELECT u.name, COUNT(o.id)\nFROM users u\nLEFT JOIN orders o ON o.user_id = u.id\nWHERE o.status = 'paid'\nGROUP BY u.id;"}
              </code>
            </pre>
          </div>

          <div role="group" aria-label={t("选择你的判断", "Pick your answer")} className="grid gap-3.5 sm:grid-cols-2">
            {OPTIONS.map((option) => {
              const isSelected = selected === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelect(option.id)}
                  className={cn(
                    "flex min-h-15 w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-[15px] leading-snug transition-[background-color,border-color,color,box-shadow,transform] duration-150 motion-safe:active:scale-[0.99] sm:text-base",
                    isSelected
                      ? "border-brand bg-brand-soft font-semibold text-brand-ink shadow-xs ring-1 ring-brand/25"
                      : "border-line bg-surface-muted/45 text-ink hover:border-line-strong hover:bg-surface"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-4.5 shrink-0 rounded-full border transition-[border-width,border-color] duration-150",
                      isSelected ? "border-[5px] border-brand" : "border-line-strong bg-surface"
                    )}
                  />
                  <span>
                    <T zh={option.labelZh} en={option.labelEn} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div aria-live="polite" className="flex flex-col justify-center bg-surface-muted/25 p-5 sm:p-7 xl:p-9">
          {!active ? (
            <div className="flex h-full flex-col justify-between gap-6 py-2">
              <div>
                <span className="inline-flex size-12 items-center justify-center rounded-2xl border border-brand-line bg-brand-soft text-brand-ink">
                  <MessageCircleQuestion aria-hidden="true" className="size-6" />
                </span>
                <h4 className="mt-5 font-display text-2xl font-bold tracking-tight text-ink">
                  <T zh="等待你的第一反应判断" en="Waiting for your first instinct" />
                </h4>
                <p className="mt-3 text-[15px] leading-relaxed text-ink-muted sm:text-base">
                  <T
                    zh="点击左侧任一选项，立即触发码途导师的启发式反问演示，看看系统如何顺着你的思路定位盲区。"
                    en="Pick either option on the left to trigger a live Socratic follow-up and see how MATU traces your reasoning to the blind spot."
                  />
                </p>
              </div>

              <ol className="space-y-3.5 border-t border-line/80 pt-5 text-[14.5px] text-ink-muted sm:text-[15.5px]">
                <li className="flex items-center gap-3">
                  <span className="num flex size-6.5 shrink-0 items-center justify-center rounded-full border border-brand-line bg-brand-soft font-mono text-xs font-bold text-brand-ink">
                    1
                  </span>
                  <span>
                    <T zh="先作出你的直觉选择，不设标准答案遮掩" en="Make the intuitive choice first — no answer is hidden" />
                  </span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="num flex size-6.5 shrink-0 items-center justify-center rounded-full border border-teal-line bg-teal-soft font-mono text-xs font-bold text-teal">
                    2
                  </span>
                  <span>
                    <T zh="识别是「概念理解偏差」还是「边界漏判」" en="See whether it is a concept gap or a missed boundary" />
                  </span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="num flex size-6.5 shrink-0 items-center justify-center rounded-full border border-violet-line bg-violet-soft font-mono text-xs font-bold text-violet">
                    3
                  </span>
                  <span>
                    <T zh="只给关键追问提示，引导你自己说出修正写法" en="Only key follow-up hints, so you say the fix yourself" />
                  </span>
                </li>
              </ol>
            </div>
          ) : (
            <div key={active.id} className="matu-enter flex h-full flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div
                  className={cn(
                    "inline-flex max-w-full items-center gap-2 rounded-pill border px-3.5 py-1 text-[13px] font-semibold sm:text-sm",
                    active.diagnosisTone === "warning"
                      ? "border-warning-line bg-warning-soft text-warning"
                      : "border-brand-line bg-brand-soft text-brand-ink"
                  )}
                >
                  {active.diagnosisTone === "warning" ? (
                    <ShieldAlert aria-hidden="true" className="size-4 shrink-0" />
                  ) : (
                    <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
                  )}
                  <span>
                    <T zh={active.diagnosisLabelZh} en={active.diagnosisLabelEn} />
                  </span>
                </div>

                <div className="rounded-2xl bg-brand-soft/50 px-5 py-4.5">
                  <p className="text-sm font-bold text-brand-ink">
                    <T zh="码途导师 · 苏格拉底反问" en="MATU tutor · Socratic question" />
                  </p>
                  <div className="mt-2 text-[15.5px] leading-[1.8] text-ink sm:text-base">
                    <QuestionText text={pick(active, "replyZh", "replyEn")} />
                  </div>
                </div>

                <div className="space-y-3.5">
                  <button
                    type="button"
                    aria-expanded={showFollowUp}
                    onClick={handleToggleFollowUp}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-2 rounded-control border px-4 py-2 text-sm font-semibold transition-colors",
                      showFollowUp
                        ? "border-brand bg-brand text-on-brand hover:bg-brand-strong"
                        : "border-brand-line bg-surface text-brand-ink hover:bg-brand-soft"
                    )}
                  >
                    <HelpCircle aria-hidden="true" className="size-4 shrink-0" />
                    <span>
                      {showFollowUp ? (
                        <T zh="收起追问详情" en="Hide follow-up" />
                      ) : (
                        <T zh={active.followUpLabelZh} en={active.followUpLabelEn} />
                      )}
                    </span>
                    {showFollowUp ? (
                      <ChevronUp aria-hidden="true" className="size-4 shrink-0" />
                    ) : (
                      <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
                    )}
                  </button>

                  {showFollowUp && (
                    <div
                      ref={followUpRef}
                      className="matu-enter space-y-2.5 border-t border-line/80 pt-3.5"
                    >
                      <p className="inline-flex items-center gap-1.5 text-sm font-bold text-teal">
                        <Sparkles aria-hidden="true" className="size-4 shrink-0" />
                        <T zh={active.followUpTitleZh} en={active.followUpTitleEn} />
                      </p>
                      <div className="text-[15px] leading-relaxed text-ink sm:text-[15.5px]">
                        <QuestionText text={pick(active, "followUpReplyZh", "followUpReplyEn")} />
                      </div>
                      <p className="text-sm leading-relaxed text-ink-muted">
                        <T zh={active.takeawayZh} en={active.takeawayEn} />
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/80 pt-4">
                <span className="text-sm text-ink-muted">
                  <T zh="想亲手用完整知识树 + 沙盒验证一下？" en="Want to try the full knowledge tree and sandbox?" />
                </span>
                <ButtonLink href="/setup" variant="primary" size="md">
                  <T zh="定制我的学习路线" en="Build my learning path" />
                  <ArrowRight aria-hidden="true" className="size-4" />
                </ButtonLink>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
