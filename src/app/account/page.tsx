"use client";

import Link from "next/link";
import { useState } from "react";
import { Coins, History, ShieldCheck, User } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field, Select, Textarea } from "@/components/ui/Field";
import { PageContainer } from "@/components/ui/PageContainer";
import { Stat } from "@/components/ui/Stat";
import { Tabs } from "@/components/ui/Tabs";
import { useMockState } from "@/lib/mock-state";
import { GRANT_KIND_LABEL, LEDGER_EVENT_LABEL } from "@/lib/status-presentation";
import { LearnerBackground, LedgerEventType } from "@/lib/types";
import { cn } from "@/lib/utils";

const EVENT_FILTERS: { value: "all" | LedgerEventType; label: string }[] = [
  { value: "all", label: "全部" },
  { value: "grant", label: "发放" },
  { value: "reserve", label: "预占" },
  { value: "settle", label: "结算" },
  { value: "release", label: "释放" },
];

const WALLET_TONE = {
  trial: "text-brand",
  pack: "text-success",
  review: "text-info",
} as const;

function LearnerProfileForm({
  initialBg,
  onSave,
}: {
  initialBg: LearnerBackground;
  onSave: (bg: LearnerBackground) => void;
}) {
  const [roleTag, setRoleTag] = useState<LearnerBackground["roleTag"]>(initialBg.roleTag);
  const [goalNote, setGoalNote] = useState(initialBg.goalNote);
  const [savedTip, setSavedTip] = useState("");

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ roleTag, goalNote });
    setSavedTip("已更新学习背景配置（首版统一使用循循善诱模式）。");
  };

  return (
    <form
      onSubmit={handleSaveProfile}
      className="flex flex-col justify-between gap-5 rounded-card border border-line bg-surface p-5 lg:col-span-5"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck aria-hidden="true" className="h-4 w-4 text-brand" />
          <h2 className="text-[14px] font-semibold text-ink">学习背景与基础偏好</h2>
        </div>

        <Field label="当前身份">
          {(id) => (
            <Select
              id={id}
              value={roleTag}
              onChange={(e) => setRoleTag(e.target.value as LearnerBackground["roleTag"])}
            >
              <option value="在校学生">在校学生</option>
              <option value="转码自学">转码自学</option>
              <option value="校招求职">校招求职</option>
              <option value="工程进阶">工程进阶</option>
            </Select>
          )}
        </Field>

        <Field label="学习目标备注">
          {(id) => (
            <Textarea
              id={id}
              rows={4}
              value={goalNote}
              onChange={(e) => setGoalNote(e.target.value)}
            />
          )}
        </Field>
      </div>

      <div className="space-y-1.5">
        <button type="submit" className={buttonClass({ size: "sm" })}>
          保存基础偏好
        </button>
        {savedTip && (
          <p role="status" className="matu-enter text-[12px] font-medium text-success">
            {savedTip}
          </p>
        )}
      </div>
    </form>
  );
}

export default function AccountPage() {
  const { isLoggedIn, email, balances, ledger, isPackRefundFrozen, learnerBg, updateLearnerBg } =
    useMockState();
  const [eventFilter, setEventFilter] = useState<"all" | LedgerEventType>("all");

  const filteredLedger =
    eventFilter === "all" ? ledger : ledger.filter((item) => item.event === eventFilter);

  return (
    <PageContainer width="default" className="space-y-7">
      <header className="border-b border-line pb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control border border-line bg-surface-muted text-ink-muted">
              <User aria-hidden="true" className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                个人中心与额度账本
              </h1>
              <p className="mt-0.5 text-[12px] leading-relaxed text-ink-subtle">
                账号：{isLoggedIn ? email : "未登录"} ｜
                余额以服务端不可变流水为准，不以客户端本地减数为准
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand">引导风格 · 循循善诱（首版统一）</Badge>
            {!isLoggedIn && (
              <Link href="/login" className={buttonClass({ size: "sm" })}>
                去登录
              </Link>
            )}
          </div>
        </div>
      </header>

      <section className="grid gap-3 md:grid-cols-3">
        {balances.map((b) => {
          const frozen = b.kind === "pack" && isPackRefundFrozen;
          return (
            <Stat
              key={b.kind}
              label={b.label}
              value={frozen ? 0 : b.available}
              unit="可用轮数"
              icon={<Coins aria-hidden="true" className={cn("h-4 w-4", WALLET_TONE[b.kind])} />}
              hint={
                <>
                  {frozen ? "退款冻结中（不可消费，等待退款完成或解冻）" : b.expiresLabel}
                  {b.reserved > 0 && (
                    <Badge tone="warning" className="ml-1.5">
                      处理中 {b.reserved}
                    </Badge>
                  )}
                </>
              }
            />
          );
        })}
      </section>

      <section className="grid gap-5 lg:grid-cols-12">
        <LearnerProfileForm
          key={`${learnerBg.roleTag}::${learnerBg.goalNote}`}
          initialBg={learnerBg}
          onSave={updateLearnerBg}
        />

        <div className="rounded-card border border-line bg-surface lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
            <div className="flex items-center gap-2">
              <History aria-hidden="true" className="h-4 w-4 text-brand" />
              <h2 className="text-[14px] font-semibold text-ink">额度账本流水</h2>
              <span className="font-mono text-[12px] text-ink-subtle">quota_ledger</span>
            </div>
            <Tabs
              label="流水类型筛选"
              size="sm"
              value={eventFilter}
              onChange={(next) => setEventFilter(next as "all" | LedgerEventType)}
              items={EVENT_FILTERS}
            />
          </div>

          <div className="slim-scroll max-h-96 overflow-y-auto" tabIndex={0} role="region" aria-label="额度流水列表">
            {filteredLedger.length === 0 ? (
              <div className="p-4">
                <EmptyState title="该分类下暂无流水记录" className="border-none" />
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {filteredLedger.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-2.5">
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-[13px] font-medium text-ink">{item.summary}</div>
                      <div className="flex flex-wrap items-center gap-1 text-[12px] text-ink-subtle">
                        <span className="num font-mono">{item.createdAt}</span>
                        <span>·</span>
                        <span>来源 {GRANT_KIND_LABEL[item.grantKind] ?? item.grantKind}</span>
                        <span>·</span>
                        <span>{LEDGER_EVENT_LABEL[item.event] ?? item.event}</span>
                      </div>
                    </div>
                    <div className="num shrink-0 text-right font-mono text-[12px] font-medium">
                      {item.deltaAvailable !== 0 && (
                        <span className={item.deltaAvailable > 0 ? "text-success" : "text-ink-muted"}>
                          可用 {item.deltaAvailable > 0 ? `+${item.deltaAvailable}` : item.deltaAvailable}
                        </span>
                      )}
                      {item.deltaReserved !== 0 && (
                        <span className="ml-2 text-warning">
                          预占 {item.deltaReserved > 0 ? `+${item.deltaReserved}` : item.deltaReserved}
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </PageContainer>
  );
}
