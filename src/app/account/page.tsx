"use client";

import Link from "next/link";
import { useState } from "react";
import { Coins, History, ShieldCheck, User } from "lucide-react";
import { useMockState } from "@/lib/mock-state";
import { LearnerBackground, LedgerEventType } from "@/lib/types";
import { cn } from "@/lib/utils";

const EVENT_FILTERS: { value: "all" | LedgerEventType; label: string }[] = [
  { value: "all", label: "全部" },
  { value: "grant", label: "发放" },
  { value: "reserve", label: "预占" },
  { value: "settle", label: "结算" },
  { value: "release", label: "释放" },
];

export default function AccountPage() {
  const { isLoggedIn, email, balances, ledger, isPackRefundFrozen, learnerBg, updateLearnerBg } =
    useMockState();
  const [roleTag, setRoleTag] = useState<LearnerBackground["roleTag"]>(learnerBg.roleTag);
  const [goalNote, setGoalNote] = useState(learnerBg.goalNote);
  const [savedTip, setSavedTip] = useState("");
  const [eventFilter, setEventFilter] = useState<"all" | LedgerEventType>("all");

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateLearnerBg({ roleTag, goalNote });
    setSavedTip("已更新学习背景配置（首版统一使用循循善诱模式）。");
  };

  const filteredLedger =
    eventFilter === "all" ? ledger : ledger.filter((item) => item.event === eventFilter);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header Profile Card */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
              <User className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">个人中心与额度账本</h1>
              <p className="mt-0.5 text-xs text-slate-500">
                账号：{isLoggedIn ? email : "未登录"} ｜ 余额以服务端不可变流水为准，不以客户端本地减数为准
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              引导风格：循循善诱（首版统一）
            </span>
            {!isLoggedIn && (
              <Link
                href="/login"
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                去登录
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* 3 Classified Quota Wallets */}
      <section className="grid gap-4 md:grid-cols-3">
        {balances.map((b) => {
          const frozen = b.kind === "pack" && isPackRefundFrozen;
          return (
            <div
              key={b.kind}
              className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-900">{b.label}</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <Coins className="h-4 w-4" />
                </span>
              </div>
              <div className="flex items-baseline gap-2.5">
                <span className="font-mono text-3xl font-extrabold text-slate-900">
                  {frozen ? 0 : b.available}
                </span>
                <span className="text-xs font-medium text-slate-500">可用轮数</span>
                {b.reserved > 0 && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                    处理中 {b.reserved}
                  </span>
                )}
              </div>
              <p className="border-t border-slate-100 pt-3 text-xs text-slate-500">
                {frozen ? "退款冻结中（不可消费，等待退款完成或解冻）" : b.expiresLabel}
              </p>
            </div>
          );
        })}
      </section>

      {/* Split: Profile Form + Immutable Ledger */}
      <section className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSaveProfile}
          className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5 space-y-5"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-blue-600" />
              <h2 className="text-base font-bold text-slate-900">学习背景与基础偏好</h2>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">当前身份</label>
              <select
                value={roleTag}
                onChange={(e) => setRoleTag(e.target.value as LearnerBackground["roleTag"])}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              >
                <option value="在校学生">在校学生</option>
                <option value="转码自学">转码自学</option>
                <option value="校招求职">校招求职</option>
                <option value="工程进阶">工程进阶</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">学习目标备注</label>
              <textarea
                rows={4}
                value={goalNote}
                onChange={(e) => setGoalNote(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              保存基础偏好
            </button>
            {savedTip && <p className="text-xs font-medium text-emerald-700">{savedTip}</p>}
          </div>
        </form>

        {/* Ledger */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-blue-600" />
              <h2 className="text-base font-bold text-slate-900">额度账本流水（quota_ledger）</h2>
            </div>

            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
              {EVENT_FILTERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setEventFilter(f.value)}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-[11px] font-semibold transition",
                    eventFilter === f.value
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="slim-scroll max-h-96 divide-y divide-slate-100 overflow-y-auto pr-1">
            {filteredLedger.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">该分类下暂无流水记录</div>
            ) : (
              filteredLedger.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-4 py-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="font-medium text-slate-800">{item.summary}</div>
                    <div className="text-[11px] text-slate-400">
                      {item.createdAt} · 来源 <span className="font-mono">{item.grantKind}</span> · 事件{" "}
                      <span className="font-mono">{item.event}</span>
                    </div>
                  </div>
                  <div className="shrink-0 text-right font-mono font-semibold">
                    {item.deltaAvailable !== 0 && (
                      <span className={item.deltaAvailable > 0 ? "text-emerald-600" : "text-slate-700"}>
                        可用 {item.deltaAvailable > 0 ? `+${item.deltaAvailable}` : item.deltaAvailable}
                      </span>
                    )}
                    {item.deltaReserved !== 0 && (
                      <span className="ml-2 text-amber-700">
                        预占 {item.deltaReserved > 0 ? `+${item.deltaReserved}` : item.deltaReserved}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
