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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <KeyRound className="h-4 w-4" />
            </span>
            <h3 className="text-base font-bold text-slate-900">核销算力包兑换码</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">输入兑换码</label>
            <input
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="例如 MATU-PACK-300A"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm uppercase focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <div className="flex flex-wrap gap-1.5 text-[11px]">
            <span className="self-center text-slate-500">快速填入测试码：</span>
            <button
              type="button"
              onClick={() => setCodeInput("MATU-PACK-300A")}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-slate-700 hover:bg-slate-100"
            >
              有效码 MATU-PACK-300A
            </button>
            <button
              type="button"
              onClick={() => setCodeInput("MATU-USED-9999")}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-slate-700 hover:bg-slate-100"
            >
              已核销码
            </button>
            <button
              type="button"
              onClick={() => setCodeInput("MATU-PRO-BLOCKED")}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-slate-700 hover:bg-slate-100"
            >
              未售 Pro 拦截码
            </button>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-600">
            <span className="font-mono">client_request_id: {clientReqId}</span>
            <button
              type="button"
              onClick={() => setClientReqId(`redeem-${Date.now()}`)}
              className="font-semibold text-blue-600 hover:underline"
            >
              换新请求 ID
            </button>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              关闭
            </button>
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              提交核销（不换 ID 可测幂等重试）
            </button>
          </div>
        </form>

        {result && (
          <div
            className={`rounded-xl border p-3.5 text-xs leading-relaxed ${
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
