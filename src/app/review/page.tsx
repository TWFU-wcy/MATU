"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Inbox,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useMockState } from "@/lib/mock-state";
import { cn } from "@/lib/utils";

const REVIEW_STAGES = [
  { days: 1, label: "首次次日" },
  { days: 3, label: "间隔 3 天" },
  { days: 7, label: "间隔 7 天" },
  { days: 14, label: "保持 14 天" },
];

export default function ReviewPage() {
  const {
    balances,
    misconceptions,
    checkedInToday,
    performDailyCheckin,
    submitReviewAttempt,
    toggleSampleDueMisconception,
  } = useMockState();

  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const reviewBal = balances.find((b) => b.kind === "review")?.available ?? 0;
  const dueList = misconceptions.filter((m) => m.isDueToday);

  const handleCheckin = () => {
    const res = performDailyCheckin();
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handleAnswer = (id: string, pass: boolean) => {
    const res = submitReviewAttempt(id, pass);
    setFeedback({ ok: res.ok, text: res.message });
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Header Banner */}
      <section className="rounded-3xl border border-slate-200 bg-gradient-to-r from-white via-amber-50/40 to-sky-50/40 p-6 shadow-xs sm:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
              <Clock className="h-3.5 w-3.5" />
              <span>间隔复测 · 上海时间每日校准</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">盲区复习中心</h1>
            <p className="max-w-xl text-sm leading-relaxed text-slate-600">
              存在到期旧盲区时，每日签到最多领取 3 轮专用 review 额度（当日 24:00 失效，不累计，不可开启新课）。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={toggleSampleDueMisconception}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{misconceptions.length > 0 ? "清空盲区（测空态）" : "注入 1 条到期盲区"}</span>
            </button>

            <button
              type="button"
              onClick={handleCheckin}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-xs transition",
                checkedInToday
                  ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "bg-blue-600 text-white hover:bg-blue-700"
              )}
            >
              <CalendarCheck2 className="h-4 w-4" />
              <span>{checkedInToday ? "今日已签到" : "每日签到领 3 轮"}</span>
            </button>
          </div>
        </div>

        {/* Spaced Interval Strip & Quota Info */}
        <div className="mt-6 grid gap-4 border-t border-slate-200/70 pt-5 md:grid-cols-12 md:items-center">
          <div className="flex flex-wrap items-center gap-2 text-xs md:col-span-7">
            <span className="font-semibold text-slate-500">复习阶梯：</span>
            {REVIEW_STAGES.map((st, idx) => (
              <div key={st.days} className="flex items-center gap-1.5">
                <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700">
                  {st.label}
                </span>
                {idx < REVIEW_STAGES.length - 1 && <span className="text-slate-300">→</span>}
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs md:col-span-5">
            <span className="text-slate-600">今日可用 review 额度</span>
            <span className="font-mono text-base font-extrabold text-blue-700">{reviewBal} 轮</span>
          </div>
        </div>
      </section>

      {feedback && (
        <div
          className={cn(
            "rounded-2xl border px-4 py-3 text-sm",
            feedback.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-amber-200 bg-amber-50 text-amber-900"
          )}
        >
          {feedback.text}
        </div>
      )}

      {/* Due List or Empty State */}
      {dueList.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white p-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <Inbox className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-slate-900">今日暂无到期旧盲区</h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
            无到期盲区时不发放 3 轮 review 额度，也不会消耗今日签到资格。你可以前往工作台学习触发误区，或点击右上角“注入 1 条到期盲区”进行演练。
          </p>
          <Link
            href="/learn"
            className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <span>回到学习工作台</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {dueList.map((item) => (
            <div
              key={item.id}
              className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-lg bg-blue-600 px-2.5 py-1 font-mono text-xs font-bold text-white">
                    {item.nodeCode}
                  </span>
                  <span className="text-base font-bold text-slate-900">{item.nodeTitle}</span>
                  <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700">
                    误区：{item.mistakeKey}
                  </span>
                </div>
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                  当前阶梯：{item.reviewStage} 天 · {item.nextReviewDate}
                </span>
              </div>

              <div className="text-sm text-slate-600">
                <span className="font-semibold text-slate-800">历史卡点：</span>
                {item.summary}
              </div>

              <div className="rounded-2xl border border-blue-100 bg-sky-50/50 p-4 text-sm leading-relaxed text-slate-800">
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-blue-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>独立变式抽查题</span>
                </div>
                {item.questionPrompt}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs text-slate-500">
                  消耗顺序：review → trial → pack（无 review 时使用通用额度）
                </span>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleAnswer(item.id, true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>独立答对（推进复习间隔）</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAnswer(item.id, false)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <XCircle className="h-4 w-4" />
                    <span>答错失败（重置次日 & 退回 learning）</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
