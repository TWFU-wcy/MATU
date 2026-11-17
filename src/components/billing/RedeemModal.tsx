"use client";

import { useState } from "react";
import { KeyRound, X } from "lucide-react";
import { useMockState } from "@/lib/mock-state";

export function RedeemModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { redeemCodeMock } = useMockState();
  const [codeInput, setCodeInput] = useState("MATU-PACK-300A");
  const [clientReqId, setClientReqId] = useState(() => `redeem-${Date.now()}`);
  const [result, setResult] = useState<{ ok: boolean; status: number; message: string } | null>(null);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = redeemCodeMock(codeInput, clientReqId);
    setResult(res);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-slate-900" />
            <h3 className="text-base font-bold text-slate-900">核销算力包兑换码</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700">输入兑换码</label>
            <input
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="例如 MATU-PACK-300A"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5 text-[11px]">
            <span className="text-slate-500 self-center">快速填入测试码：</span>
            <button
              type="button"
              onClick={() => setCodeInput("MATU-PACK-300A")}
              className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-slate-700"
            >
              有效码 MATU-PACK-300A
            </button>
            <button
              type="button"
              onClick={() => setCodeInput("MATU-USED-9999")}
              className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-slate-700"
            >
              已核销码
            </button>
            <button
              type="button"
              onClick={() => setCodeInput("MATU-PRO-BLOCKED")}
              className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-slate-700"
            >
              未售 Pro 拦截码
            </button>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
            <span className="font-mono">client_request_id: {clientReqId}</span>
            <button
              type="button"
              onClick={() => setClientReqId(`redeem-${Date.now()}`)}
              className="font-medium text-slate-900 underline"
            >
              换新请求 ID
            </button>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
            >
              关闭
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
            >
              提交核销（不换 ID 可测同请求幂等重试）
            </button>
          </div>
        </form>

        {result && (
          <div
            className={`rounded-lg border p-3 text-xs ${
              result.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            <strong>HTTP {result.status}</strong> · {result.message}
          </div>
        )}
      </div>
    </div>
  );
}
