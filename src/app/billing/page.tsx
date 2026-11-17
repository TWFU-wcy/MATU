"use client";

import { useState } from "react";
import { CheckCircle2, CreditCard, KeyRound, ShieldAlert } from "lucide-react";
import { RedeemModal } from "@/components/billing/RedeemModal";
import { useMockState } from "@/lib/mock-state";

export default function BillingPage() {
  const { balances, isPackRefundFrozen, togglePackRefundFrozen } = useMockState();
  const [modalOpen, setModalOpen] = useState(false);

  const packBal = balances.find((b) => b.kind === "pack")?.available ?? 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h1 className="text-xl font-bold text-slate-900">算力包购买与卡密兑换（MVP v0.1）</h1>
        <p className="mt-1 text-sm text-slate-600">
          首版仅提供基础模型算力包（¥9.9 / 300 轮）。Pro 订阅、深度推理、沙盒执行与高校版属后续阶段，当前不展示购买入口。
        </p>
      </div>

      {/* 唯一可售商品卡片 */}
      <div className="rounded-2xl border-2 border-slate-900 bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-medium text-white">
              首版唯一在售商品
            </span>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">基础模型算力包 · 300 轮</h2>
            <p className="mt-1 text-sm text-slate-600">
              当前账户算力包余额：<strong className="font-mono">{packBal}</strong> 轮
              {isPackRefundFrozen && <span className="ml-2 text-rose-600">（退款冻结中）</span>}
            </p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold text-slate-900">¥9.9</div>
            <div className="text-xs text-slate-500">一次性支付 · 不设额度到期日</div>
          </div>
        </div>

        <ul className="grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
          <li className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>仅限基础苏格拉底教学对话与简化复习</span>
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>失败/超时/无效评估自动释放，不扣轮数</span>
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>发货方式：支付渠道确认后自动发码（若为人工发码将在购买前明确公示时效）</span>
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>退款规则：未使用全额退；已用按 ¥9.9/300 扣除已消费价值</span>
          </li>
        </ul>

        <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => alert("Mock 提示：真实收款通道将在 Phase 1c 核验准入与退款演练后接入，未验证前仅免费内测。")}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
          >
            <CreditCard className="h-4 w-4" />
            <span>前往渠道购买（Phase 1c 接入）</span>
          </button>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <KeyRound className="h-4 w-4" />
            <span>我有兑换码，立即兑换</span>
          </button>

          <button
            type="button"
            onClick={togglePackRefundFrozen}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
          >
            <ShieldAlert className="h-4 w-4" />
            <span>{isPackRefundFrozen ? "解除 Mock 退款冻结" : "模拟订单退款冻结态"}</span>
          </button>
        </div>
      </div>

      {/* 合规与边界说明 */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600 space-y-1">
        <p>
          <strong>说明：</strong>“不设额度到期日”指已购入算力包在平台持续运营期间不因时间清零；首次收费前将公示隐私政策、数据删除与服务终止时未用额度处置规则。
        </p>
      </div>

      <RedeemModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
