"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Clock, Mail, ShieldAlert, Sparkles } from "lucide-react";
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
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <div className="grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg shadow-blue-950/5 lg:grid-cols-12">
        {/* Left Brand Panel */}
        <div className="flex flex-col justify-between bg-gradient-to-br from-blue-600 to-indigo-700 p-8 text-white lg:col-span-5 sm:p-10">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              <span>MVP v0.1 邮箱验证登录</span>
            </span>
            <h1 className="text-2xl font-bold leading-snug sm:text-3xl">
              验证邮箱，立即领取 50 轮苏格拉底教学体验
            </h1>
            <p className="text-sm leading-relaxed text-blue-100">
              按稳定 Auth 标识一生一次性赠送 50 轮基础额度，云端记录 8 节点掌握证据与盲区历史。
            </p>
          </div>

          <ul className="mt-8 space-y-3 border-t border-white/15 pt-6 text-xs text-blue-50">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-300" />
              <span>支持 60 秒重发频控保护（HTTP 429）</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-300" />
              <span>过期链接严格拒绝登录与发额</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-300" />
              <span>重复验证回调幂等去重，不重复赠送</span>
            </li>
          </ul>
        </div>

        {/* Right Form & Mock Callback */}
        <div className="p-8 lg:col-span-7 sm:p-10 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">登录或注册账号</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                当前状态：{isLoggedIn ? `已登录（${email}）` : "未登录"} ｜ 50 轮体验：
                {hasClaimedTrial ? "已领取" : "未领取"}
              </p>
            </div>
            {isLoggedIn && (
              <Link
                href="/learn"
                className="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
              >
                <span>进入工作台</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          <form onSubmit={handleSendMail} className="space-y-3">
            <label className="block text-xs font-semibold text-slate-700">学习者邮箱</label>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="name@example.com"
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
              <button
                type="submit"
                disabled={cooldown > 0}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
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

          {/* Mock Callback Tester */}
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700">Stage 2 Mock 验证回调测试区</span>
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
                className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                {sent ? "点击邮件验证链接（回调）" : "直接触发验证回调"}
              </button>
              <button
                type="button"
                onClick={handleVerifyCallback}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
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
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  退出登录
                </button>
              )}
            </div>
          </div>

          {feedback && (
            <div
              className={`flex items-start gap-2.5 rounded-2xl border p-3.5 text-sm ${
                feedback.kind === "ok"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : feedback.kind === "warn"
                    ? "border-amber-200 bg-amber-50 text-amber-800"
                    : "border-rose-200 bg-rose-50 text-rose-800"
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
    </div>
  );
}
