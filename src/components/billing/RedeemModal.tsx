"use client";

import { useState } from "react";
import { KeyRound } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { buttonClass } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field, Input } from "@/components/ui/Field";
import { useMockState } from "@/lib/mock-state";
import { cn } from "@/lib/utils";

const QUICK_CODES = [
  { value: "MATU-PACK-300A", label: "有效码" },
  { value: "MATU-USED-9999", label: "已核销码" },
  { value: "MATU-PRO-BLOCKED", label: "未售权益拦截码" },
];

function createClientRequestId() {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? `redeem-${crypto.randomUUID().slice(0, 8)}`
    : `redeem-${Date.now()}`;
}

export function RedeemModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { redeemCodeMock } = useMockState();
  const [codeInput, setCodeInput] = useState("MATU-PACK-300A");
  const [clientReqId, setClientReqId] = useState(createClientRequestId);
  const [result, setResult] = useState<{ ok: boolean; status: number; message: string } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setResult(redeemCodeMock(codeInput, clientReqId));
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="核销算力包兑换码"
      description="同一 client_request_id 重复提交可验证幂等重试。"
      footer={
        <>
          <button type="button" onClick={onClose} className={buttonClass({ variant: "secondary", size: "md" })}>
            关闭
          </button>
          <button type="submit" form="redeem-form" className={buttonClass({ size: "md" })}>
            提交核销
          </button>
        </>
      }
    >
      <form id="redeem-form" onSubmit={handleSubmit} className="space-y-4">
        <Field label="输入兑换码">
          {(id) => (
            <Input
              id={id}
              type="text"
              autoFocus
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="例如 MATU-PACK-300A"
              className="font-mono uppercase"
            />
          )}
        </Field>

        <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
          <span className="text-ink-subtle">快速填入测试码：</span>
          {QUICK_CODES.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setCodeInput(item.value)}
              className={cn(
                "rounded-control border border-line bg-surface-muted px-2 py-1 font-mono text-ink-muted transition-colors duration-150 hover:border-line-strong hover:text-ink"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line bg-surface-muted px-3 py-2 text-[12px] text-ink-subtle">
          <span className="truncate font-mono">client_request_id: {clientReqId}</span>
          <button
            type="button"
            onClick={() => setClientReqId(createClientRequestId())}
            className="shrink-0 font-medium text-brand-ink hover:underline"
          >
            换新请求 ID
          </button>
        </div>
      </form>

      {result && (
        <Alert tone={result.ok ? "success" : "danger"} role={result.ok ? "status" : "alert"}>
          <span className="font-mono font-semibold">HTTP {result.status}</span> · {result.message}
        </Alert>
      )}

      {!result && (
        <p className="flex items-start gap-1.5 text-[12px] leading-relaxed text-ink-subtle">
          <KeyRound aria-hidden="true" className="mt-0.5 h-3 w-3 shrink-0" />
          核销请求由服务端校验归属与幂等，客户端不掌握余额状态。
        </p>
      )}
    </Dialog>
  );
}
