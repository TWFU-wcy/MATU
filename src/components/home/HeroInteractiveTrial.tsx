"use client";

import { useState } from "react";
import { CheckCircle2, HelpCircle, MessageCircleQuestion, ShieldAlert, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const OPTIONS = [
  {
    id: "matches",
    label: "查出所有未填写邮箱的用户",
    diagnosisTone: "warning" as const,
    diagnosisLabel: "暴露盲区：将 NULL 当普通值做等号比较 → 触发 Tier 1 概念反问",
    reply:
      "先别急着改 SQL——假设某行用户的 email 是 NULL（代表“未知”）。在 SQL 里，两个“未知”用 = 比较能得出 TRUE 吗？想想 WHERE 只会放行哪一种逻辑结果。",
    followUpLabel: "看看下一步追问（Tier 2 边界脚手架）",
    followUpReply:
      "如果 `email = NULL` 既不是 TRUE 也不是 FALSE，而是 UNKNOWN，那么整张表里每一行的 WHERE 条件都会变成 UNKNOWN。要专门判断“字段是否为空值”，SQL 提供了哪个专用谓词？",
    takeaway: "由你自己推导出 `IS NULL` 后，系统才会点亮「边界验证」，并把 `NULL = NULL` 记入你的盲区复习队列。",
  },
  {
    id: "empty",
    label: "一条记录也查不到",
    diagnosisTone: "brand" as const,
    diagnosisLabel: "结论对了，但缺推理依据 → 触发深度边界追问（不凭蒙混过关）",
    reply:
      "结论很敏锐！但先别急着过关——为什么连那些 email 确实为空的行也被排除了？请试着用 SQL 的三值逻辑解释 `email = NULL` 的求值结果，再说说正确写法。",
    followUpLabel: "看看独立过关标准（三维度证据）",
    followUpReply:
      "在码途工作台里，只猜对“0 行”不会立刻解锁下一关；当你亲口说出“= NULL 返回 UNKNOWN、WHERE 只保留 TRUE、需改用 IS NULL”并在代码台跑通验证，才算真正掌握。",
    takeaway: "绝不因为一次蒙对就草率放行，确保你换一张表、换一个聚合函数照样不踩坑。",
  },
] as const;

export function HeroInteractiveTrial({ className }: { className?: string }) {
  const [selected, setSelected] = useState<(typeof OPTIONS)[number]["id"] | null>("matches");
  const [showFollowUp, setShowFollowUp] = useState(false);

  const active = OPTIONS.find(({ id }) => id === selected) ?? null;

  const handleSelect = (id: (typeof OPTIONS)[number]["id"]) => {
    setSelected(id);
    setShowFollowUp(false);
  };

  return (
    <section
      aria-labelledby="trial-heading"
      className={cn(
        "matu-glass-strong flex min-w-0 flex-col overflow-hidden rounded-panel border border-brand-line/80 shadow-elevated transition-shadow duration-200 hover:shadow-pop",
        className
      )}
    >
      <div className="h-1 shrink-0 bg-gradient-to-r from-brand via-teal to-violet" aria-hidden="true" />

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-line bg-surface-muted/55 px-5 py-4 sm:px-6">
        <h2 id="trial-heading" className="inline-flex items-center gap-2 font-display text-[15px] font-bold text-ink">
          <MessageCircleQuestion aria-hidden="true" className="size-4 text-brand-ink" />
          苏格拉底追问 · 10 秒现场体验
        </h2>
        <span className="inline-flex items-center gap-1 rounded-pill border border-brand-line bg-brand-soft px-3 py-0.5 text-xs font-semibold text-brand-ink">
          <Sparkles aria-hidden="true" className="size-3.5" />
          绝不直接剧透答案
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between space-y-4 px-5 py-5 sm:px-6 sm:py-6">
        <div>
          <span className="text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">
            示例考点 · SQL NULL 与三值逻辑
          </span>
          <p className="mt-1 text-base leading-relaxed font-semibold text-ink sm:text-lg">
            执行下面这条查询，能找出没填邮箱的用户吗？
          </p>
        </div>

        <pre className="rounded-control border border-code-line bg-code px-4 py-3 font-mono text-[13px] leading-relaxed break-words whitespace-pre-wrap text-code-ink sm:text-sm">
          <code>{"SELECT id\nFROM users\nWHERE email = NULL;"}</code>
        </pre>

        <div role="group" aria-label="选择你的判断" className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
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

        <div aria-live="polite">
          {active && (
            <div
              key={active.id}
              className="matu-enter space-y-3 rounded-card border border-brand-line/80 bg-brand-soft/45 p-4"
            >
              <div
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-1 text-[11.5px] font-semibold",
                  active.diagnosisTone === "warning"
                    ? "border-warning-line bg-warning-soft text-warning"
                    : "border-brand-line bg-surface text-brand-ink"
                )}
              >
                {active.diagnosisTone === "warning" ? (
                  <ShieldAlert aria-hidden="true" className="size-3.5 shrink-0" />
                ) : (
                  <CheckCircle2 aria-hidden="true" className="size-3.5 shrink-0" />
                )}
                <span>{active.diagnosisLabel}</span>
              </div>

              <div className="border-l-[3px] border-brand pl-3.5">
                <p className="text-xs font-bold text-brand-ink">码途导师 · 苏格拉底反问</p>
                <p className="mt-1 text-sm leading-relaxed text-ink">{active.reply}</p>
              </div>

              {!showFollowUp ? (
                <button
                  type="button"
                  onClick={() => setShowFollowUp(true)}
                  className="inline-flex items-center gap-1.5 rounded-control border border-brand-line bg-surface px-3 py-1.5 text-xs font-semibold text-brand-ink shadow-xs transition-colors hover:bg-brand hover:text-on-brand"
                >
                  <HelpCircle aria-hidden="true" className="size-3.5" />
                  {active.followUpLabel}
                </button>
              ) : (
                <div className="matu-enter space-y-2 rounded-control border border-line bg-surface p-3.5">
                  <p className="text-xs font-semibold text-teal">进阶追问机制</p>
                  <p className="text-xs leading-relaxed text-ink-muted sm:text-[13px]">
                    {active.followUpReply}
                  </p>
                  <p className="border-t border-line pt-2 text-[11.5px] font-medium text-success">
                    ✓ {active.takeaway}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
