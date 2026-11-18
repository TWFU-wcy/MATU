"use client";

import { FlaskConical, RotateCcw, ShieldAlert, Sparkles, UserCheck, UserX, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { Select } from "@/components/ui/Field";
import { GRANT_KIND_LABEL } from "@/lib/status-presentation";
import {
  useAuthState,
  useDemoControls,
  useLearnState,
  useReviewState,
  useWalletState,
} from "@/lib/state/hooks";
import type { MockChatOutcome } from "@/lib/types";

const CHAT_OUTCOMES: { value: MockChatOutcome; label: string }[] = [
  { value: "pass_step", label: "通过当前检查点" },
  { value: "misconception_stuck", label: "暴露误区并记录盲区" },
  { value: "need_tier2_or_tier3", label: "无进展，提升提示层级" },
  { value: "invalid_schema_release", label: "评估失败，释放预占" },
  { value: "stream_disconnect", label: "断流，等待恢复或取消" },
  { value: "insufficient_quota", label: "额度不足" },
];

const emptySubscribe = () => () => {};

export function DemoControlDrawer() {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const outcomeId = useId();
  const pathname = usePathname();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // SSR 与首帧 Hydration 均返回 true，防止服务端 hidden 属性与客户端不一致引发 Hydration Mismatch
  const hasNativePopover = useSyncExternalStore(
    emptySubscribe,
    () => typeof HTMLElement !== "undefined" && Object.hasOwn(HTMLElement.prototype, "popover"),
    () => true
  );

  const { isLoggedIn, email, setLoggedIn } = useAuthState();
  const { balances, isPackRefundFrozen } = useWalletState();
  const { activeRequest, recoverInFlightRequest } = useLearnState();
  const { misconceptions } = useReviewState();
  const {
    simulatedChatOutcome,
    setSimulatedChatOutcome,
    toggleSampleDueMisconception,
    togglePackRefundFrozen,
    resetAllMock,
  } = useDemoControls();

  const totalAvailable = balances.reduce((acc, b) => {
    if (b.kind === "pack" && isPackRefundFrozen) return acc;
    return acc + b.available;
  }, 0);
  const totalReserved = balances.reduce((acc, b) => acc + b.reserved, 0);

  const positionPanel = () => {
    const trigger = triggerRef.current;
    const panel = panelRef.current;
    if (!trigger || !panel) return;
    const rect = trigger.getBoundingClientRect();
    panel.style.top = `${Math.round(rect.bottom + 8)}px`;
    panel.style.right = `${Math.max(12, Math.round(window.innerWidth - rect.right))}px`;
  };

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;

    if (hasNativePopover) {
      const onToggle = (event: Event) => {
        const toggleEvent = event as ToggleEvent;
        setOpen(toggleEvent.newState === "open");
      };
      panel.addEventListener("toggle", onToggle);
      return () => panel.removeEventListener("toggle", onToggle);
    }

    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (panel.contains(target) || triggerRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [hasNativePopover, open]);

  const togglePopover = () => {
    const panel = panelRef.current;
    if (!panel) return;
    positionPanel();
    if (hasNativePopover) {
      panel.togglePopover();
    } else {
      setOpen((prev) => !prev);
    }
  };

  const closePopover = () => {
    const panel = panelRef.current;
    if (hasNativePopover && panel?.matches(":popover-open")) {
      panel.hidePopover();
    } else {
      setOpen(false);
    }
    triggerRef.current?.focus();
  };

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
    <div className="relative shrink-0 print:hidden">
      <button
        ref={triggerRef}
        type="button"
        onClick={togglePopover}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label="演示控制台"
        className="inline-flex min-h-8 items-center gap-1.5 rounded-control px-2 text-xs font-medium text-ink-muted transition-colors duration-150 hover:bg-surface-muted hover:text-ink sm:px-2.5"
      >
        <FlaskConical aria-hidden="true" className="size-4 text-brand-ink" />
        <span className="hidden sm:inline">演示</span>
      </button>

      <div
        ref={panelRef}
        id={panelId}
        popover="auto"
        data-open={!hasNativePopover && open ? "true" : undefined}
        hidden={!hasNativePopover && !open ? true : undefined}
        className="matu-popover slim-scroll fixed inset-auto z-50 m-0 max-h-[calc(100dvh-5rem)] w-[min(19.5rem,calc(100vw-1.5rem))] space-y-3 overflow-y-auto rounded-panel border border-line bg-surface p-3.5 text-ink shadow-pop"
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
            onClick={closePopover}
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
            <label htmlFor={outcomeId} className="block text-xs font-semibold text-ink">
              模拟导师响应
            </label>
            <Select
              id={outcomeId}
              value={simulatedChatOutcome}
              disabled={Boolean(activeRequest)}
              onChange={(event) => setSimulatedChatOutcome(event.target.value as MockChatOutcome)}
              className="py-2 text-sm"
            >
              {CHAT_OUTCOMES.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
            {activeRequest && (
              <div className="space-y-2 text-xs text-ink-muted">
                <p>
                  处理中 <code className="font-mono">{activeRequest.requestId}</code> · 预占 1 轮
                </p>
                {simulatedChatOutcome === "stream_disconnect" && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => recoverInFlightRequest(true)}
                      className={buttonClass({ size: "sm" })}
                    >
                      恢复已完成回复
                    </button>
                    <button
                      type="button"
                      onClick={() => recoverInFlightRequest(false)}
                      className={buttonClass({ variant: "secondary", size: "sm" })}
                    >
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
    </div>
  );
}
