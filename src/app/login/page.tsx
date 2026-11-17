"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Clock, Mail, ShieldAlert } from "lucide-react";
import { useMockState } from "@/lib/mock-state";

export default function LoginPage() {
  const { isLoggedIn, email, hasClaimedTrial, verifyEmailGrantOnce, setLoggedIn } = useMockState();
  const [emailInput, setEmailInput] = useState(email || "new_learner@example.com");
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
    setFeedback({ kind: "ok", text: `模拟验证邮件已发送至 ${emailInput}（启动 60 秒重发冷却）。` });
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
    setFeedback({
      kind: res.granted ? "ok" : "warn",
      text: res.message,
    });
  };

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">邮箱验证登录（MVP v0.1）</h1>
          <p className="mt-1 text-sm text-slate-600">
            身份验证通过后，按稳定 Auth 标识一生一次性赠送 50 轮基础教学体验额度。
          </p>
        </div>

        <form onSubmit={handleSendMail} className="space-y-3">
          <label className="block text-sm font-medium text-slate-700">学习者邮箱</label>
          <div className="flex gap-2">
            <input
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="name@example.com"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
            <button
              type="submit"
              disabled={cooldown > 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {cooldown > 0 ? (
                <>
                  <Clock className="h-4 w-4" />
                  <span>{cooldown}s</span>
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4" />
                  <span>发送验证邮件</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* 模拟邮件回调操作区 */}
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">Mock 验证回调测试区</span>
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={simulateExpired}
                onChange={(e) => setSimulateExpired(e.target.checked)}
              />
              模拟链接已过期
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleVerifyCallback}
              className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
            >
              {sent ? "点击邮件验证链接（回调）" : "直接触发验证回调"}
            </button>
            <button
              type="button"
              onClick={handleVerifyCallback}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              模拟重复回调（测幂等不重复赠额）
            </button>
            {isLoggedIn && (
              <button
                type="button"
                onClick={() => {
                  setLoggedIn(false);
                  setFeedback({ kind: "warn", text: "已登出当前账号。" });
                }}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                退出登录
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-500">
            当前状态：{isLoggedIn ? `已登录（${email}）` : "未登录"} ｜ 一次性 50 轮领取状态：
            {hasClaimedTrial ? "已领取（不可重复发放）" : "未领取"}
          </p>
        </div>

        {feedback && (
          <div
            className={`flex items-start gap-2 rounded-lg p-3 text-sm ${
              feedback.kind === "ok"
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : feedback.kind === "warn"
                  ? "bg-amber-50 text-amber-800 border border-amber-200"
                  : "bg-rose-50 text-rose-800 border border-rose-200"
            }`}
          >
            {feedback.kind === "ok" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </div>
    </div>
  );
}
