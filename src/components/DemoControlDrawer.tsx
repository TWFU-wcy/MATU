"use client";

import { FlaskConical, RotateCcw, ShieldAlert, Sparkles, UserCheck, UserX, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useId, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { GRANT_KIND_LABEL } from "@/lib/status-presentation";
import { useMockState } from "@/lib/mock-state";
import type { MockChatOutcome } from "@/lib/types";

const CHAT_OUTCOMES: { value: MockChatOutcome; label: string }[] = [
  { value: "pass_step", label: "通过当前检查点" },
  { value: "misconception_stuck", label: "暴露误区并记录盲区" },
  { value: "need_tier2_or_tier3", label: "无进展，提升提示层级" },
  { value: "invalid_schema_release", label: "评估失败，释放预占" },
  { value: "stream_disconnect", label: "断流，等待恢复或取消" },
  { value: "insufficient_quota", label: "额度不足" },
];

export function DemoControlDrawer() {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const outcomeId = useId();
  const pathname = usePathname();
  const trigger = useRef<HTMLButtonElement>(null);
  const {
    isLoggedIn,
    email,
    balances,
    misconceptions,
    isPackRefundFrozen,
    activeRequest,
    simulatedChatOutcome,
    setSimulatedChatOutcome,
    recoverInFlightRequest,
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

  const actions = [
    {
      key: "auth",
      onClick: () => setLoggedIn(!isLoggedIn),
      icon: isLoggedIn ? UserCheck : UserX,
      label: isLoggedIn ? "切换为未登录态" : "模拟登录账号",
      tag: "AUTH",
    },
    {
      key: "review",
      onClick: toggleSampleDueMisconception,
      icon: Sparkles,
      label: misconceptions.length > 0 ? "清空到期盲区（测空态）" : "注入 1 条到期盲区",
      tag: "REVIEW",
    },
    {
      key: "billing",
      onClick: togglePackRefundFrozen,
      icon: ShieldAlert,
      label: isPackRefundFrozen ? "解除算力包退款冻结" : "模拟算力包退款冻结",
      tag: "BILLING",
    },
  ];

  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };

  return (
    <div className="relative shrink-0 print:hidden" onKeyDown={(event) => {
      if (event.key === "Escape" && open) close();
    }}>
      <button
        ref={trigger}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label="演示控制台"
        className="inline-flex min-h-9 items-center gap-1.5 rounded-control px-2.5 text-xs font-medium text-ink-muted hover:bg-surface-muted hover:text-ink"
      >
        <FlaskConical aria-hidden="true" className="size-4 text-brand-ink" />
        <span>演示</span>
      </button>
      {open && (
        <div
          id={panelId}
          className="slim-scroll absolute right-0 top-full z-10 mt-2 max-h-[calc(100dvh-5rem)] w-[min(19rem,calc(100vw-2rem))] space-y-3 overflow-y-auto rounded-panel border border-line bg-surface p-3.5 shadow-pop"
        >
          <div className="flex items-start justify-between gap-3 border-b border-line pb-2.5">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-chip border border-line bg-surface-muted text-ink-muted">
                <FlaskConical aria-hidden="true" className="h-3.5 w-3.5" />
              </span>
              <div>
                <div className="text-[12px] font-semibold text-ink">原型演示面板</div>
                <div className="text-[12px] text-ink-subtle">本地 Mock 状态 · 仅用于边界演示</div>
              </div>
            </div>
            <button
              type="button"
              onClick={close}
              className="rounded-control p-1 text-ink-subtle transition-colors duration-150 hover:bg-surface-muted hover:text-ink"
              aria-label="关闭演示面板"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>

          <dl className="space-y-1 rounded-control border border-line bg-surface-muted px-2.5 py-2 text-[12px]">
            <div className="flex justify-between gap-3">
              <dt className="text-ink-subtle">登录状态</dt>
              <dd className="truncate font-medium text-ink">{isLoggedIn ? email : "未登录（只读浏览）"}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-subtle">总额度（可用 / 处理中）</dt>
              <dd className="num font-mono font-semibold text-ink">
                {totalAvailable} / {totalReserved}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-subtle">到期盲区数</dt>
              <dd className="num font-mono font-semibold text-ink">
                {misconceptions.filter((m) => m.isDueToday).length} 条
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-t border-line pt-1">
              <dt className="text-ink-subtle">额度分项</dt>
              <dd className="flex flex-wrap justify-end gap-1">
                {balances.map((b) => (
                  <Badge key={b.kind} tone={b.kind === "review" ? "info" : "neutral"} mono>
                    {GRANT_KIND_LABEL[b.kind] ?? b.kind}
                    {b.available}
                  </Badge>
                ))}
              </dd>
            </div>
          </dl>

          {pathname === "/learn" && (
            <div className="space-y-2 border-y border-line py-3">
              <label htmlFor={outcomeId} className="block text-xs font-semibold text-ink">模拟导师响应</label>
              <select
                id={outcomeId}
                value={simulatedChatOutcome}
                disabled={Boolean(activeRequest)}
                onChange={(event) => setSimulatedChatOutcome(event.target.value as MockChatOutcome)}
                className="w-full rounded-control border border-line bg-canvas px-2 py-2 text-sm text-ink"
              >
                {CHAT_OUTCOMES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
              </select>
              {activeRequest && (
                <div className="space-y-2 text-xs text-ink-muted">
                  <p>处理中 <code className="font-mono">{activeRequest.requestId}</code> · 预占 1 轮</p>
                  {simulatedChatOutcome === "stream_disconnect" && (
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => recoverInFlightRequest(true)} className={buttonClass({ size: "sm" })}>
                        恢复已完成回复
                      </button>
                      <button type="button" onClick={() => recoverInFlightRequest(false)} className={buttonClass({ variant: "secondary", size: "sm" })}>
                        模拟过期释放
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="grid gap-1.5">
            {actions.map(({ key, onClick, icon: Icon, label, tag }) => (
              <button
                key={key}
                type="button"
                onClick={onClick}
                className="flex items-center justify-between rounded-control border border-line bg-surface px-2.5 py-2 text-[12px] font-medium text-ink-muted transition-colors duration-150 hover:border-line-strong hover:bg-surface-muted hover:text-ink"
              >
                <span className="flex items-center gap-2">
                  <Icon aria-hidden="true" className="h-3.5 w-3.5 text-ink-subtle" />
                  <span>{label}</span>
                </span>
                <span className="font-mono text-[12px] tracking-wider text-ink-subtle">{tag}</span>
              </button>
            ))}

            <button
              type="button"
              onClick={resetAllMock}
              className={buttonClass({ variant: "inverse", size: "sm", className: "mt-0.5" })}
            >
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              <span>重置全部 Mock 初始状态</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
