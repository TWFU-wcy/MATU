"use client";

import { useState } from "react";
import { CalendarCheck2, CheckCircle2, Inbox, RotateCcw, Sparkles, XCircle } from "lucide-react";
import { useMockState } from "@/lib/mock-state";

export default function ReviewPage() {
  const {
    balances,
    misconceptions,
    checkedInToday,
    performDailyCheckin,
    submitReviewAttempt,
    toggleSampleDueMisconception,
  } = useMockState();

  const [feedback, setFeedback] = useState<string>("");
  const reviewBal = balances.find((b) => b.kind === "review")?.available ?? 0;
  const dueList = misconceptions.filter((m) => m.isDueToday);

  const handleCheckin = () => {
    const res = performDailyCheckin();
    setFeedback(res.message);
  };

  const handleAnswer = (id: string, pass: boolean) => {
    const res = submitReviewAttempt(id, pass);
    setFeedback(res.message);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900">简化盲区复习（旧盲区抽查）</h1>
          <p className="mt-1 text-sm text-slate-600">
            每日签到最多领 3 轮仅限旧盲区的 review 额度；次日 → 3 → 7 → 14 天推进，失败回到次日且节点退回 learning。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleSampleDueMisconception}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{misconceptions.length > 0 ? "清空盲区（测空态）" : "注入 1 条到期盲区"}</span>
          </button>

          <button
            type="button"
            onClick={handleCheckin}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
          >
            <CalendarCheck2 className="h-4 w-4" />
            <span>{checkedInToday ? "今日已签到" : "每日签到领 3 轮复习"}</span>
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-700">
        <span>
          今日可用 review 专用额度：<strong className="font-mono text-slate-900">{reviewBal} 轮</strong>（当日 24:00 失效，不可用于开启新课）
        </span>
        <span>无 review 时复习可按顺序消耗体验包或算力包</span>
      </div>

      {feedback && (
        <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
          {feedback}
        </div>
      )}

      {dueList.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Inbox className="h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">今日暂无到期旧盲区</h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            按首版规则，无到期盲区时不发放 3 轮 review 额度，也不会消耗你的当日签到资格。你可以在工作台触发“误区 stuck”或点击右上角“注入 1 条到期盲区”测试。
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {dueList.map((item) => (
            <div key={item.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-xs text-white">
                    {item.nodeCode}
                  </span>
                  <span className="font-semibold text-slate-900">{item.nodeTitle}</span>
                  <span className="rounded bg-rose-50 px-2 py-0.5 text-xs text-rose-700 border border-rose-200">
                    误区：{item.mistakeKey}
                  </span>
                </div>
                <span className="text-xs text-slate-500">
                  当前复习阶梯：{item.reviewStage} 天 ｜ 状态：{item.nextReviewDate}
                </span>
              </div>

              <p className="text-sm text-slate-600">历史卡点：{item.summary}</p>

              <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-800 border border-slate-200">
                <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                  <span>独立变式抽查题</span>
                </div>
                {item.questionPrompt}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleAnswer(item.id, true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>模拟独立答对（推进复习间隔）</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAnswer(item.id, false)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-4 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50"
                >
                  <XCircle className="h-4 w-4" />
                  <span>模拟答错失败（重置次日 & 节点回 learning）</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
