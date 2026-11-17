"use client";

import { useState } from "react";
import {
  FlaskConical,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import { useMockState } from "@/lib/mock-state";

export function DemoControlDrawer() {
  const [open, setOpen] = useState(false);
  const {
    isLoggedIn,
    email,
    balances,
    misconceptions,
    isPackRefundFrozen,
    setLoggedIn,
    toggleSampleDueMisconception,
    togglePackRefundFrozen,
    resetAllMock,
  } = useMockState();

  const totalAvailable = balances.reduce((acc, b) => {
    if (b.kind === "pack" && isPackRefundFrozen) return acc;
    return acc + b.available;
  }, 0);
  const totalReserved = balances.reduce((acc, b) => acc + b.reserved, 0);

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {open ? (
        <div className="w-80 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-xl backdrop-blur-md space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <FlaskConical className="h-3.5 w-3.5" />
              </span>
              <div>
                <div className="text-xs font-bold text-slate-900">Stage 2 原型演示面板</div>
                <div className="text-[10px] text-slate-500">本地 Mock 状态 · 仅用于边界演示</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="关闭演示面板"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="rounded-xl bg-slate-50 p-2.5 text-[11px] text-slate-600 space-y-1">
            <div className="flex justify-between">
              <span>登录状态</span>
              <span className="font-medium text-slate-900">
                {isLoggedIn ? email : "未登录（只读浏览）"}
              </span>
            </div>
            <div className="flex justify-between">
              <span>总额度（可用 / 处理中）</span>
              <span className="font-mono font-semibold text-slate-900">
                {totalAvailable} / {totalReserved}
              </span>
            </div>
            <div className="flex justify-between">
              <span>到期盲区数</span>
              <span className="font-mono font-semibold text-slate-900">
                {misconceptions.filter((m) => m.isDueToday).length} 条
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              onClick={() => setLoggedIn(!isLoggedIn)}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <span className="flex items-center gap-2">
                {isLoggedIn ? (
                  <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <UserX className="h-3.5 w-3.5 text-slate-400" />
                )}
                <span>{isLoggedIn ? "切换为未登录态" : "模拟登录账号"}</span>
              </span>
              <span className="text-[10px] text-slate-400">Auth</span>
            </button>

            <button
              type="button"
              onClick={toggleSampleDueMisconception}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <span className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                <span>{misconceptions.length > 0 ? "清空到期盲区（测空态）" : "注入 1 条到期盲区"}</span>
              </span>
              <span className="text-[10px] text-slate-400">Review</span>
            </button>

            <button
              type="button"
              onClick={togglePackRefundFrozen}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <span className="flex items-center gap-2">
                <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />
                <span>{isPackRefundFrozen ? "解除算力包退款冻结" : "模拟算力包退款冻结"}</span>
              </span>
              <span className="text-[10px] text-slate-400">Billing</span>
            </button>

            <button
              type="button"
              onClick={resetAllMock}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>重置全部 Mock 初始状态</span>
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/95 px-3.5 py-2 text-xs font-medium text-slate-700 shadow-lg backdrop-blur-md transition hover:border-blue-300 hover:text-blue-700"
          title="展开 Stage 2 原型边界测试面板"
        >
          <FlaskConical className="h-3.5 w-3.5 text-blue-600" />
          <span>演示控制台</span>
        </button>
      )}
    </div>
  );
}
