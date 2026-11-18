"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CheckCircle2, CreditCard, KeyRound, Layers, ShieldAlert, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { PageContainer } from "@/components/ui/PageContainer";
import { RedeemModal } from "@/components/billing/RedeemModal";
import { useMockState } from "@/lib/mock-state";
import { cn } from "@/lib/utils";

export default function BillingPage() {
  const { balances, isPackRefundFrozen, togglePackRefundFrozen } = useMockState();
  const [modalOpen, setModalOpen] = useState(false);
  const [channelNotice, setChannelNotice] = useState(false);

  const trialBal = balances.find((b) => b.kind === "trial")?.available ?? 0;
  const packBal = balances.find((b) => b.kind === "pack")?.available ?? 0;

  return (
    <PageContainer width="narrow" className="space-y-7">
      <header className="border-b border-line pb-6">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div className="max-w-2xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[12px] uppercase tracking-[0.14em] text-ink-subtle">
              <Layers aria-hidden="true" className="h-3.5 w-3.5" />
              <span>MVP v0.1 算力方案</span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">
              算力包与卡密兑换中心
            </h1>
            <p className="text-sm leading-relaxed text-ink-muted">
              首版仅提供免费的 50 轮邮箱验证体验与 ¥9.9 / 300 轮轻量算力包。Pro 订阅、深度模型与高校版属后续阶段，当前不展示购买入口。
            </p>
          </div>
          <Link href="/account" className={buttonClass({ variant: "secondary", size: "md", className: "shrink-0" })}>
            <span>查看额度明细流水</span>
            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      <section className="grid gap-5 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-card border border-line bg-surface p-5 lg:col-span-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <Badge tone="neutral">新用户赠送</Badge>
              <span className="num font-mono text-xl font-semibold text-ink">¥0</span>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-ink">体验包 · 50 轮</h2>
              <p className="mt-1 text-[12px] text-ink-subtle">
                当前剩余可用：
                <strong className="num font-mono text-ink">{trialBal}</strong> 轮
              </p>
            </div>

            <ul className="space-y-2.5 border-t border-line pt-4 text-[13px] leading-relaxed text-ink-muted">
              {[
                "邮箱验证通过后一次性赠送，同一稳定标识不重复发放",
                "支持全套 SQL 8 节点，云端进度长期保留",
                "存在到期盲区时，每日签到额外领最多 3 轮复习额度",
              ].map((text) => (
                <li key={text} className="flex items-start gap-2">
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>

          <Link
            href="/login"
            className={buttonClass({ variant: "secondary", size: "md", className: "mt-5 w-full" })}
          >
            <span>前往邮箱验证页面</span>
            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="flex flex-col justify-between overflow-hidden rounded-card border border-line bg-surface lg:col-span-7">
          <div className="h-1 w-full bg-brand" />
          <div className="space-y-4 p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <Badge tone="brand">首版唯一在售商品</Badge>
                <h2 className="mt-2 text-xl font-semibold text-ink">基础模型算力包 · 300 轮</h2>
                <p className="mt-1 text-[13px] text-ink-muted">
                  当前算力包可用：
                  <strong className="num font-mono text-ink">{isPackRefundFrozen ? 0 : packBal}</strong> 轮
                  {isPackRefundFrozen && (
                    <Badge tone="danger" className="ml-2">
                      退款冻结中
                    </Badge>
                  )}
                </p>
              </div>
              <div className="text-right">
                <div className="num font-mono text-2xl font-semibold text-ink">¥9.9</div>
                <div className="text-[12px] text-ink-subtle">不设额度到期日</div>
              </div>
            </div>

            <ul className="grid gap-2.5 border-t border-line pt-4 text-[13px] leading-relaxed text-ink-muted sm:grid-cols-2">
              {[
                "仅限基础苏格拉底教学对话与简化盲区复习",
                "失败、超时、取消或评估异常自动释放预占",
                "渠道确认后自动发码（人工发码时将在购买前公示时效）",
                "未使用全额退；已用按 ¥9.9 / 300 扣除已消费价值",
              ].map((text) => (
                <li key={text} className="flex items-start gap-2">
                  <ShieldCheck aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3.5">
            <button
              type="button"
              onClick={() => setChannelNotice(true)}
              className={buttonClass({ size: "md" })}
            >
              <CreditCard aria-hidden="true" className="h-4 w-4" />
              <span>渠道购买（Phase 1c 接入）</span>
            </button>

            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className={buttonClass({ variant: "secondary", size: "md" })}
            >
              <KeyRound aria-hidden="true" className="h-4 w-4 text-ink-subtle" />
              <span>我有兑换码，立即兑换</span>
            </button>

            <button
              type="button"
              onClick={togglePackRefundFrozen}
              className={buttonClass({ variant: "danger", size: "md", className: "ml-auto" })}
            >
              <ShieldAlert aria-hidden="true" className="h-4 w-4" />
              <span>{isPackRefundFrozen ? "解除退款冻结" : "模拟退款冻结"}</span>
            </button>
          </div>
        </div>
      </section>

      {channelNotice && (
        <div
          role="status"
          className={cn(
            "flex flex-wrap items-start justify-between gap-3 rounded-control border border-warning-line bg-warning-soft px-3.5 py-2.5 text-[13px] leading-relaxed text-warning"
          )}
        >
          <div>
            <div className="font-semibold">支付通道尚未接入</div>
            <p className="mt-0.5">
              真实收款通道将在 Phase 1c 核验准入与退款演练后接入；未验证前仅提供免费内测，不产生任何实际扣款。
            </p>
          </div>
          <button
            type="button"
            onClick={() => setChannelNotice(false)}
            className={buttonClass({ variant: "secondary", size: "sm" })}
          >
            知道了
          </button>
        </div>
      )}

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-card border border-line bg-surface p-4 text-[12px] leading-relaxed text-ink-muted">
          <div className="mb-1.5 text-[13px] font-semibold text-ink">额度消耗优先级说明</div>
          <p>
            日常学习依次消耗：<strong className="text-ink">体验包 (trial) → 算力包 (pack)</strong>
            （禁止消耗 review 额度开启新课）；盲区复习依次消耗：
            <strong className="text-ink">今日复习额度 (review) → 体验包 (trial) → 算力包 (pack)</strong>。
          </p>
        </div>
        <div className="rounded-card border border-line bg-surface p-4 text-[12px] leading-relaxed text-ink-muted">
          <div className="mb-1.5 text-[13px] font-semibold text-ink">“不设额度到期日”合规说明</div>
          <p>
            指已购入算力包在平台持续运营期间不因时间流逝清零；公开售卖前将正式公示隐私政策、数据删除与服务终止时未用额度处置规则。
          </p>
        </div>
      </section>

      {modalOpen && <RedeemModal open onClose={() => setModalOpen(false)} />}
    </PageContainer>
  );
}