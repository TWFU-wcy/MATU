"use client";

import { FlaskConical, RotateCcw, ShieldAlert, Sparkles, UserCheck, UserX, X } from "lucide-react";
import { useId, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { GRANT_KIND_LABEL } from "@/lib/status-presentation";
import { useMockState } from "@/lib/mock-state";
import { cn } from "@/lib/utils";

export function DemoControlDrawer() {
  const [open, setOpen] = useState(false);
  const panelId = useId();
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

  return (
    <div className="fixed bottom-4 right-4 z-30 print:hidden">
      {open ? (
        <div
          id={panelId}
          className="w-[19rem] space-y-3 rounded-card border border-line bg-surface/97 p-3.5 shadow-pop backdrop-blur"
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
              onClick={() => setOpen(false)}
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
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={false}
          aria-controls={panelId}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-pill border border-line bg-surface/95 px-3 py-1.5 text-[12px] font-medium text-ink-muted shadow-pop backdrop-blur transition-colors duration-150 hover:border-line-strong hover:text-ink"
          )}
          title="展开原型边界测试面板"
        >
          <FlaskConical aria-hidden="true" className="h-3.5 w-3.5 text-brand" />
          <span>演示控制台</span>
        </button>
      )}
    </div>
  );
}