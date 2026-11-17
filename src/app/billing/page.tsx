"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  KeyRound,
  Layers,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { RedeemModal } from "@/components/billing/RedeemModal";
import { useMockState } from "@/lib/mock-state";

export default function BillingPage() {
  const { balances, isPackRefundFrozen, togglePackRefundFrozen } = useMockState();
  const [modalOpen, setModalOpen] = useState(false);

  const trialBal = balances.find((b) => b.kind === "trial")?.available ?? 0;
  const packBal = balances.find((b) => b.kind === "pack")?.available ?? 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <section className="rounded-3xl border border-slate-200 bg-gradient-to-r from-white via-blue-50/40 to-indigo-50/40 p-6 shadow-xs sm:p-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-semibold text-blue-700">
              <Layers className="h-3.5 w-3.5" />
              <span>MVP v0.1 算力方案</span>
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              算力包与卡密兑换中心
            </h1>
            <p className="max-w-2xl text-sm text-slate-600">
              首版仅提供免费的 50 轮邮箱验证体验与 ¥9.9 / 300 轮轻量算力包。Pro 订阅、深度模型与高校版属后续阶段，当前不展示购买入口。
            </p>
          </div>
          <Link
            href="/account"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <span>查看额度明细流水</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Two-column Plan Comparison */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* Free Card */}
        <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                新用户赠送
              </span>
              <span className="text-2xl font-extrabold text-slate-900">¥0</span>
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">体验包 · 50 轮</h2>
              <p className="mt-1 text-xs text-slate-500">
                当前剩余可用：<strong className="font-mono text-slate-900">{trialBal}</strong> 轮
              </p>
            </div>

            <ul className="space-y-3 border-t border-slate-100 pt-4 text-sm text-slate-600">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>邮箱验证通过后一次性赠送，同一稳定标识不重复发放</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>支持全套 SQL 8 节点，云端进度长期保留</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>存在到期盲区时，每日签到额外领最多 3 轮复习额度</span>
              </li>
            </ul>
          </div>

          <Link
            href="/login"
            className="mt-6 flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-800 hover:bg-slate-100"
          >
            <span>前往邮箱验证页面</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* ¥9.9 Pack Card */}
        <div className="flex flex-col justify-between rounded-3xl border-2 border-blue-600 bg-white p-6 shadow-lg shadow-blue-950/5 lg:col-span-7">
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="rounded-full bg-blue-600 px-3 py-1 text-xs font-semibold text-white">
                  首版唯一在售商品
                </span>
                <h2 className="mt-3 text-2xl font-bold text-slate-900">基础模型算力包 · 300 轮</h2>
                <p className="mt-1 text-sm text-slate-600">
                  当前算力包可用：<strong className="font-mono text-slate-900">{isPackRefundFrozen ? 0 : packBal}</strong> 轮
                  {isPackRefundFrozen && (
                    <span className="ml-2 rounded bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700">
                      退款冻结中
                    </span>
                  )}
                </p>
              </div>
              <div className="text-right">
                <div className="text-3xl font-extrabold text-slate-900">¥9.9</div>
                <div className="text-xs text-slate-500">不设额度到期日</div>
              </div>
            </div>

            <ul className="grid gap-3 border-t border-slate-100 pt-4 text-sm text-slate-700 sm:grid-cols-2">
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                <span>仅限基础苏格拉底教学对话与简化盲区复习</span>
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                <span>失败、超时、取消或评估异常自动释放预占</span>
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                <span>渠道确认后自动发码（人工发码时将在购买前公示时效）</span>
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                <span>未使用全额退；已用按 ¥9.9 / 300 扣除已消费价值</span>
              </li>
            </ul>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={() =>
                alert("Mock 提示：真实收款通道将在 Phase 1c 核验准入与退款演练后接入，未验证前仅免费内测。")
              }
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700"
            >
              <CreditCard className="h-4 w-4" />
              <span>渠道购买（Phase 1c 接入）</span>
            </button>

            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <KeyRound className="h-4 w-4 text-blue-600" />
              <span>我有兑换码，立即兑换</span>
            </button>

            <button
              type="button"
              onClick={togglePackRefundFrozen}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <ShieldAlert className="h-4 w-4" />
              <span>{isPackRefundFrozen ? "解除退款冻结" : "模拟退款冻结"}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Quota Consumption Order & Compliance Note */}
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-xs leading-relaxed text-slate-600">
          <div className="mb-1.5 font-bold text-slate-900">额度消耗优先级说明</div>
          <p>
            日常学习依次消耗：<strong>体验包 (trial) → 算力包 (pack)</strong>（禁止消耗 review 额度开启新课）；盲区复习依次消耗：
            <strong>今日复习额度 (review) → 体验包 (trial) → 算力包 (pack)</strong>。
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-xs leading-relaxed text-slate-600">
          <div className="mb-1.5 font-bold text-slate-900">“不设额度到期日”合规说明</div>
          <p>
            指已购入算力包在平台持续运营期间不因时间流逝清零；公开售卖前将正式公示隐私政策、数据删除与服务终止时未用额度处置规则。
          </p>
        </div>
      </section>

      <RedeemModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
