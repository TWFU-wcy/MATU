import Link from "next/link";
import { ArrowRight, Layers } from "lucide-react";
import { BillingInteractiveClient } from "@/components/billing/BillingInteractiveClient";
import { buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageContainer, PageHeader } from "@/components/ui/PageContainer";

export default function BillingPage() {
  return (
    <PageContainer width="narrow" className="space-y-7">
      <PageHeader
        eyebrow={
          <>
            <Layers aria-hidden="true" className="h-3.5 w-3.5" />
            <span>MVP v0.1 算力方案</span>
          </>
        }
        title="算力包与卡密兑换中心"
        description="首版仅提供免费的 50 轮邮箱验证体验与 ¥9.9 / 300 轮轻量算力包。Pro 订阅、深度模型与高校版属后续阶段，当前不展示购买入口。"
        actions={
          <Link href="/account" className={buttonClass({ variant: "secondary", size: "md", className: "shrink-0" })}>
            <span>查看额度明细流水</span>
            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <BillingInteractiveClient />

      <section className="grid gap-4 md:grid-cols-2">
        <Card padding="sm" className="text-[12px] leading-relaxed text-ink-muted">
          <div className="mb-1.5 text-[13px] font-semibold text-ink">额度消耗优先级说明</div>
          <p>
            日常学习依次消耗：<strong className="text-ink">体验包 (trial) → 算力包 (pack)</strong>
            （禁止消耗 review 额度开启新课）；盲区复习依次消耗：
            <strong className="text-ink">今日复习额度 (review) → 体验包 (trial) → 算力包 (pack)</strong>。
          </p>
        </Card>
        <Card padding="sm" className="text-[12px] leading-relaxed text-ink-muted">
          <div className="mb-1.5 text-[13px] font-semibold text-ink">“不设额度到期日”合规说明</div>
          <p>
            指已购入算力包在平台持续运营期间不因时间流逝清零；公开售卖前将正式公示隐私政策、数据删除与服务终止时未用额度处置规则。
          </p>
        </Card>
      </section>
    </PageContainer>
  );
}
