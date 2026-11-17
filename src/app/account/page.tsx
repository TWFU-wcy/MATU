"use client";

import { useState } from "react";
import { Coins, History, User } from "lucide-react";
import { useMockState } from "@/lib/mock-state";
import { LearnerBackground } from "@/lib/types";

export default function AccountPage() {
  const { isLoggedIn, email, balances, ledger, isPackRefundFrozen, learnerBg, updateLearnerBg } =
    useMockState();
  const [roleTag, setRoleTag] = useState<LearnerBackground["roleTag"]>(learnerBg.roleTag);
  const [goalNote, setGoalNote] = useState(learnerBg.goalNote);
  const [savedTip, setSavedTip] = useState("");

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateLearnerBg({ roleTag, goalNote });
    setSavedTip("已更新本地学习背景配置（首版统一使用循循善诱模式）。");
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-900 text-white">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">个人中心与额度账本</h1>
              <p className="text-xs text-slate-500">
                账号：{isLoggedIn ? email : "未登录"} ｜ 余额以服务端不可变流水为准，不以客户端本地减数为准
              </p>
            </div>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
            引导风格：循循善诱（首版统一）
          </span>
        </div>
      </div>

      {/* 分类额度卡片：available 与 reserved */}
      <section className="grid gap-4 md:grid-cols-3">
        {balances.map((b) => {
          const frozen = b.kind === "pack" && isPackRefundFrozen;
          return (
            <div key={b.kind} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900">{b.label}</span>
                <Coins className="h-4 w-4 text-amber-600" />
              </div>
              <div className="flex items-baseline gap-3">
                <span className="text-2xl font-bold font-mono text-slate-900">
                  {frozen ? 0 : b.available}
                </span>
                <span className="text-xs text-slate-500">可用轮数</span>
                {b.reserved > 0 && (
                  <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                    处理中：{b.reserved}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                {frozen ? "退款冻结中（不可消费，等待退款完成或解冻）" : b.expiresLabel}
              </p>
            </div>
          );
        })}
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* 学习画像设置 */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900">学习背景与基础偏好</h2>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">当前身份</label>
            <select
              value={roleTag}
              onChange={(e) => setRoleTag(e.target.value as LearnerBackground["roleTag"])}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="在校学生">在校学生</option>
              <option value="转码自学">转码自学</option>
              <option value="校招求职">校招求职</option>
              <option value="工程进阶">工程进阶</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">学习目标备注</label>
            <textarea
              rows={3}
              value={goalNote}
              onChange={(e) => setGoalNote(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
          >
            保存基础偏好
          </button>
          {savedTip && <p className="text-xs text-emerald-700">{savedTip}</p>}
        </form>

        {/* 历史流水 */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-slate-700" />
            <h2 className="text-base font-bold text-slate-900">额度账本流水（quota_ledger）</h2>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {ledger.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-4 py-2.5 text-xs">
                <div>
                  <div className="font-medium text-slate-800">{item.summary}</div>
                  <div className="text-[11px] text-slate-400">
                    {item.createdAt} · 来源 {item.grantKind} · 事件 {item.event}
                  </div>
                </div>
                <div className="shrink-0 text-right font-mono">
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
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
