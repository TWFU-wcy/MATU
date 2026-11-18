"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Clock, Mail, ShieldAlert, Sparkles } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, Input } from "@/components/ui/Field";
import { LogoMark } from "@/components/ui/Logo";
import { IS_DEMO_MODE } from "@/lib/state/demo-config";
import { useAuthState } from "@/lib/state/hooks";

const GUARANTEES = [
  "支持 60 秒重发频控保护（HTTP 429）",
  "过期链接严格拒绝登录与发额",
  "重复验证回调幂等去重，不重复赠送",
];

export default function LoginPage() {
  const { isLoggedIn, email, hasClaimedTrial, verifyEmailGrantOnce, setLoggedIn } = useAuthState();
  const [emailDraft, setEmailDraft] = useState<string | null>(null);
  const emailInput = emailDraft ?? (email || "new_learner@example.com");
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [simulateExpired, setSimulateExpired] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "warn" | "err"; text: string } | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  const handleSendMail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.includes("@")) {
      setFeedback({ kind: "err", text: "请输入有效的邮箱地址。" });
      return;
    }
    if (cooldown > 0) {
      setFeedback({ kind: "warn", text: `429 重发频控：请在 ${cooldown} 秒后再试。` });
      return;
    }
    setSent(true);
    setCooldown(60);
    setFeedback({ kind: "ok", text: `验证邮件已发送至 ${emailInput}（启动 60 秒重发冷却）。` });
  };

  const handleVerifyCallback = () => {
    if (simulateExpired) {
      setFeedback({
        kind: "err",
        text: "验证失败：邮件链接已过期（Token Expired），不登录且不发放体验额度，请重新发送。",
      });
      return;
    }
    const res = verifyEmailGrantOnce(emailInput);
    setEmailDraft(null);
    setFeedback({ kind: res.granted ? "ok" : "warn", text: res.message });
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <Card padding="none" radius="panel" className="grid overflow-hidden lg:grid-cols-12">
        <div className="relative flex flex-col justify-between gap-8 border-b border-line bg-surface-muted p-7 sm:p-9 lg:col-span-5 lg:border-b-0 lg:border-r">
          <div className="bg-ruler pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
          <div className="relative space-y-4">
            <div className="flex items-center gap-2.5">
              <LogoMark className="h-7 w-7" />
              <span className="font-mono text-[12px] uppercase tracking-[0.16em] text-ink-subtle">
                MVP v0.1 · EMAIL AUTH
              </span>
            </div>
            <h1 className="text-2xl font-semibold leading-snug tracking-tight text-ink">
              验证邮箱，
              <br />
              领取 50 轮苏格拉底教学体验
            </h1>
            <p className="text-[13px] leading-relaxed text-ink-muted">
              按稳定 Auth 标识一生一次性赠送 50 轮基础额度，云端记录 8 节点掌握证据与盲区历史。
            </p>
          </div>

          <ul className="relative space-y-2.5 border-t border-line pt-5 text-[12px] leading-relaxed text-ink-muted">
            {GUARANTEES.map((text) => (
              <li key={text} className="flex items-start gap-2">
                <CheckCircle2 aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-5 p-7 sm:p-9 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-ink">登录或注册账号</h2>
              <p className="mt-0.5 text-[12px] text-ink-subtle">
                当前状态：{isLoggedIn ? `已登录（${email}）` : "未登录"} ｜ 50 轮体验：
                {hasClaimedTrial ? "已领取" : "未领取"}
              </p>
            </div>
            {isLoggedIn && (
              <Link href="/learn" className={buttonClass({ variant: "secondary", size: "sm" })}>
                <span>进入工作台</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          <form onSubmit={handleSendMail} className="space-y-3">
            <Field label="学习者邮箱">
              {(id) => (
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    id={id}
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailDraft(e.target.value)}
                    placeholder="name@example.com"
                    className="flex-1"
                  />
                  <Button type="submit" disabled={cooldown > 0} className="shrink-0" size="md">
                    {cooldown > 0 ? (
                      <>
                        <Clock aria-hidden="true" className="h-4 w-4" />
                        <span className="num font-mono">{cooldown}s</span>
                      </>
                    ) : (
                      <>
                        <Mail aria-hidden="true" className="h-4 w-4" />
                        <span>发送验证邮件</span>
                      </>
                    )}
                  </Button>
                </div>
              )}
            </Field>
          </form>

          {IS_DEMO_MODE && (
            <details className="matu-details group rounded-card border border-dashed border-line-strong/50 bg-surface-muted/60 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 text-[12px] font-medium text-ink-muted">
                <span className="flex items-center gap-2">
                  <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-ink-subtle" />
                  <span className="font-mono uppercase tracking-[0.1em]">STAGE 2 · MOCK CALLBACK</span>
                </span>
                <span className="text-ink-subtle group-open:hidden">展开演示工具</span>
                <span className="hidden text-ink-subtle group-open:inline">收起</span>
              </summary>
              <div className="space-y-3 border-t border-line px-3.5 py-3">
                <label htmlFor="mock-expired" className="inline-flex items-center gap-1.5 text-[12px] text-ink-muted">
                  <input
                    id="mock-expired"
                    type="checkbox"
                    checked={simulateExpired}
                    onChange={(e) => setSimulateExpired(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[var(--matu-brand)]"
                  />
                  模拟链接已过期
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleVerifyCallback}
                    className={buttonClass({ variant: "success", size: "sm" })}
                  >
                    {sent ? "点击邮件验证链接（回调）" : "直接触发验证回调"}
                  </button>
                  <button
                    type="button"
                    onClick={handleVerifyCallback}
                    className={buttonClass({ variant: "secondary", size: "sm" })}
                  >
                    模拟重复回调（测不重复赠额）
                  </button>
                  {isLoggedIn && (
                    <button
                      type="button"
                      onClick={() => {
                        setLoggedIn(false);
                        setFeedback({ kind: "warn", text: "已退出当前账号。" });
                      }}
                      className={buttonClass({ variant: "secondary", size: "sm" })}
                    >
                      退出登录
                    </button>
                  )}
                </div>
                <p className="text-[12px] leading-relaxed text-ink-subtle">
                  以上为本地 Mock 演示，不产生真实邮件与真实额度变动。
                </p>
              </div>
            </details>
          )}

          {feedback && (
            <Alert
              role={feedback.kind === "err" ? "alert" : "status"}
              tone={feedback.kind === "ok" ? "success" : feedback.kind === "warn" ? "warning" : "danger"}
            >
              <span className="flex items-start gap-2">
                {feedback.kind === "ok" ? (
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <ShieldAlert aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </span>
            </Alert>
          )}
        </div>
      </Card>
    </div>
  );
}
