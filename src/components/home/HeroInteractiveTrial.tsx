"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CheckCircle2, Lightbulb, RotateCcw, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { cn } from "@/lib/utils";

interface TrialCase {
  id: string;
  nodeCode: string;
  tabLabel: string;
  checkLabel: string;
  question: string;
  sqlSnippet: string;
  options: {
    id: string;
    label: string;
    isCorrect: boolean;
    tutorTitle: string;
    tutorReply: string;
    badgeText: string;
  }[];
}

const TRIAL_CASES: TrialCase[] = [
  {
    id: "null",
    nodeCode: "SQL03",
    tabLabel: "NULL 三值逻辑",
    checkLabel: "概念检查 · 30 分",
    question: "想查出还没填邮箱的用户，下面这条 SQL 会返回什么？",
    sqlSnippet: "SELECT id FROM users WHERE email = NULL;",
    options: [
      {
        id: "a",
        label: "返回所有 email 为空的用户",
        isCorrect: false,
        tutorTitle: "Tier 1 矛盾定位 · 先别急着背规则",
        tutorReply:
          "在 SQL 里，NULL 代表「未知」而非一个具体的值。两个「未知」用等号比较时，数据库无法断定它们相等——结果既不是 TRUE 也不是 FALSE，而是 UNKNOWN。再想一想：WHERE 只保留结果为哪种真值的行？",
        badgeText: "暴露误区：null_equals_null",
      },
      {
        id: "b",
        label: "一条都查不到，应改用 IS NULL",
        isCorrect: true,
        tutorTitle: "概念检查通过 · 思路清晰",
        tutorReply:
          "判断准确！任何值与 NULL 做 = 比较都得到 UNKNOWN，而 WHERE 仅保留 TRUE 的行，必须用 IS NULL。在工作台中，接下来我们会用带 != 'ENG' 的边界案例继续检验你。",
        badgeText: "概念证据 +30 ✓",
      },
    ],
  },
  {
    id: "having",
    nodeCode: "SQL05",
    tabLabel: "WHERE vs HAVING",
    checkLabel: "边界检查 · 30 分",
    question: "这条统计高额消费用户的 SQL，执行时哪里会报错？",
    sqlSnippet: "SELECT user_id, SUM(amount)\nFROM orders\nWHERE SUM(amount) > 500\nGROUP BY user_id;",
    options: [
      {
        id: "a",
        label: "应该没什么问题，能直接筛出总金额 > 500 的人",
        isCorrect: false,
        tutorTitle: "Tier 0 概念唤醒 · 回想执行顺序",
        tutorReply:
          "试着按数据库的执行顺序推演一遍：系统是先执行 WHERE 逐行过滤，还是先执行 GROUP BY 分组求和？如果连组都还没分好，WHERE 怎么知道每个人的 SUM(amount) 是多少呢？",
        badgeText: "暴露误区：where_with_aggregate",
      },
      {
        id: "b",
        label: "WHERE 在分组前执行，聚合条件应放 HAVING",
        isCorrect: true,
        tutorTitle: "边界判断通过 · 执行顺序明确",
        tutorReply:
          "完全正确！WHERE 负责分组前筛选单行，GROUP BY 聚合后才由 HAVING 筛选分组结果。工作台还会继续用 COUNT(*) vs COUNT(col) 帮你巩固这一关。",
        badgeText: "边界证据 +30 ✓",
      },
    ],
  },
  {
    id: "join",
    nodeCode: "SQL06",
    tabLabel: "LEFT JOIN 过滤",
    checkLabel: "变式应用 · 40 分",
    question: "保留所有用户并统计已支付订单，把 o.status = 'paid' 放哪？",
    sqlSnippet:
      "SELECT u.name, o.id\nFROM users u\nLEFT JOIN orders o ON u.id = o.user_id\nWHERE o.status = 'paid';",
    options: [
      {
        id: "a",
        label: "放 WHERE 没问题，因为用了 LEFT JOIN",
        isCorrect: false,
        tutorTitle: "Tier 1 矛盾定位 · 追踪未匹配行",
        tutorReply:
          "假设用户 Bob 没有任何订单，LEFT JOIN 确实为他保留了一行，但右边 o.status 被补成了 NULL。当这行继续走到 WHERE o.status = 'paid' 时，NULL = 'paid' 会发生什么？",
        badgeText: "暴露误区：left_join_where_null",
      },
      {
        id: "b",
        label: "放 WHERE 会筛掉无订单用户，应移入 ON 条件",
        isCorrect: true,
        tutorTitle: "变式推导通过 · 避免隐式退化",
        tutorReply:
          "抓住了关键！写在 WHERE 会把右表补 NULL 的行全部过滤掉，使 LEFT JOIN 退化为 INNER JOIN。把过滤条件移到 ON 子句中，才能先过滤右表再保留左表全部用户。",
        badgeText: "应用证据 +40 ✓",
      },
    ],
  },
];

export function HeroInteractiveTrial() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [selectedOptId, setSelectedOptId] = useState<string | null>(null);

  const activeCase = TRIAL_CASES[activeIdx];
  const selectedOpt = activeCase.options.find((o) => o.id === selectedOptId) ?? null;

  const handleSelectCase = (idx: number) => {
    setActiveIdx(idx);
    setSelectedOptId(null);
  };

  return (
    <div className="rounded-card border border-line bg-surface p-4 shadow-card sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div className="flex items-center gap-2">
          <Badge tone="brand">
            <Sparkles aria-hidden="true" className="h-3 w-3" />
            免登录试学
          </Badge>
          <span className="font-mono text-[12px] text-ink-subtle">{activeCase.nodeCode}</span>
        </div>

        <Tabs
          label="试学案例"
          size="sm"
          value={String(activeIdx)}
          onChange={(next) => handleSelectCase(Number(next))}
          items={TRIAL_CASES.map((item, idx) => ({ value: String(idx), label: item.tabLabel }))}
        />
      </div>

      <div className="mt-3.5 space-y-2.5">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[13px] font-medium leading-relaxed text-ink">{activeCase.question}</p>
          <span className="shrink-0 rounded-control border border-line px-2 py-0.5 text-[12px] text-ink-subtle">
            {activeCase.checkLabel}
          </span>
        </div>

        <pre className="overflow-x-auto rounded-control border border-code-line bg-code px-3.5 py-2.5 font-mono text-[12px] leading-relaxed text-code-ink">
          <code>{activeCase.sqlSnippet}</code>
        </pre>
      </div>

      <div className="mt-3.5 space-y-2">
        <div className="text-[12px] text-ink-subtle">点击你的第一直觉，看看导师如何回应：</div>
        <div className="grid gap-1.5" role="group" aria-label="选择你的判断">
          {activeCase.options.map((opt) => {
            const picked = selectedOptId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedOptId(opt.id)}
                aria-pressed={picked}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-control border px-3 py-2 text-left text-[12px] font-medium transition-colors duration-150",
                  picked
                    ? opt.isCorrect
                      ? "border-success-line bg-success-soft text-success"
                      : "border-warning-line bg-warning-soft text-warning"
                    : "border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink"
                )}
              >
                <span>{opt.label}</span>
                <span className="ml-2 shrink-0 text-[12px] opacity-70">
                  {picked ? "已选择" : "点此作答"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {selectedOpt ? (
        <div
          className={cn(
            "mt-3 space-y-2 rounded-control border-l-2 px-3 py-2.5",
            selectedOpt.isCorrect
              ? "border-l-success bg-success-soft"
              : "border-l-warning bg-warning-soft"
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-ink">
              {selectedOpt.isCorrect ? (
                <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5 text-success" />
              ) : (
                <Lightbulb aria-hidden="true" className="h-3.5 w-3.5 text-warning" />
              )}
              <span>{selectedOpt.tutorTitle}</span>
            </div>
            <span className="rounded-pill border border-line bg-surface px-2 py-0.5 font-mono text-[12px] text-ink-muted">
              {selectedOpt.badgeText}
            </span>
          </div>
          <p className="text-[12px] leading-relaxed text-ink-muted">{selectedOpt.tutorReply}</p>
          <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
            <button
              type="button"
              onClick={() => setSelectedOptId(null)}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-ink-subtle transition-colors duration-150 hover:text-ink"
            >
              <RotateCcw aria-hidden="true" className="h-3 w-3" />
              <span>换个选项试试</span>
            </button>
            <Link href="/learn" className={buttonClass({ variant: "ghost", size: "sm" })}>
              <span>去完整工作台</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-control border border-dashed border-line-strong/40 px-3 py-2 text-[12px] text-ink-subtle">
          <span>不直接给出标准答案，而是先诊断你的思路盲区</span>
          <Link href="/learn" className="-my-1 inline-flex min-h-6 items-center py-1 font-medium text-brand-ink hover:underline">
            直接进工作台 →
          </Link>
        </div>
      )}
    </div>
  );
}