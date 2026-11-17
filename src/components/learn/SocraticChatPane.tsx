"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertCircle,
  Bot,
  Eye,
  FlaskConical,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
  XCircle,
} from "lucide-react";
import { MOCK_QUESTIONS_BY_NODE } from "@/lib/mock-curriculum";
import { useMockState } from "@/lib/mock-state";
import { MockChatOutcome } from "@/lib/types";
import { cn } from "@/lib/utils";

const OUTCOME_OPTIONS: { value: MockChatOutcome; label: string }[] = [
  { value: "pass_step", label: "通过当前检查点" },
  { value: "misconception_stuck", label: "暴露误区 → stuck & 盲区" },
  { value: "need_tier2_or_tier3", label: "无进展 → 升级 Hint Tier" },
  { value: "invalid_schema_release", label: "评估异常 → 释放预占" },
  { value: "stream_disconnect", label: "断流挂起 → 测试恢复/取消" },
  { value: "insufficient_quota", label: "402 额度不足拦截" },
];

const TIER_LABELS: Record<number, string> = {
  0: "Tier 0 · 概念唤醒",
  1: "Tier 1 · 矛盾定位",
  2: "Tier 2 · 结构脚手架",
  3: "Tier 3 · 核心解析",
};

const CHECK_LABELS: Record<string, string> = {
  concept: "概念解释 · 30分",
  boundary: "边界判断 · 30分",
  application: "变式应用 · 40分",
};

export function SocraticChatPane({
  externalError,
  onClearExternalError,
}: {
  externalError: string;
  onClearExternalError: () => void;
}) {
  const {
    activeNodeCode,
    activeQuestionIndex,
    setActiveQuestionIndex,
    currentHintTier,
    noProgressCount,
    messages,
    activeRequest,
    nodeProgress,
    sendLearnMessage,
    recoverInFlightRequest,
    cancelInFlightRequest,
    confirmViewTier3,
  } = useMockState();

  const [input, setInput] = useState("");
  const [outcome, setOutcome] = useState<MockChatOutcome>("pass_step");
  const [errorBanner, setErrorBanner] = useState<{ code?: number; text: string } | null>(null);
  const [showTier3Modal, setShowTier3Modal] = useState(false);

  const questions = MOCK_QUESTIONS_BY_NODE[activeNodeCode] ?? [];
  const currentQuestion = questions[activeQuestionIndex] ?? questions[0];
  const curProg = nodeProgress[activeNodeCode];

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    onClearExternalError();
    const res = sendLearnMessage(input, outcome);
    if (!res.ok) {
      setErrorBanner({ code: res.code, text: res.message ?? "发送失败" });
      return;
    }
    setErrorBanner(res.message ? { text: res.message } : null);
    setInput("");
  };

  return (
    <section className="flex h-full min-h-[580px] flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm">
      {/* Top Question Header */}
      <div className="shrink-0 border-b border-slate-100 bg-slate-50/60 p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-blue-600 px-2.5 py-1 font-mono text-xs font-bold text-white">
              {currentQuestion?.questionId}
            </span>
            <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
              {CHECK_LABELS[currentQuestion?.checkType ?? "concept"]}
            </span>
            <span className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
              {TIER_LABELS[currentHintTier]}（无进展 {noProgressCount}）
            </span>
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-slate-200/70 p-1">
            {questions.map((q, idx) => (
              <button
                key={q.questionId}
                type="button"
                onClick={() => setActiveQuestionIndex(idx)}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all",
                  idx === activeQuestionIndex
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                {q.checkType === "concept"
                  ? "概念"
                  : q.checkType === "boundary"
                    ? "边界"
                    : idx === 2
                      ? "应用1"
                      : "变式2"}
              </button>
            ))}
          </div>
        </div>

        {/* Question Card */}
        <div className="rounded-2xl border border-blue-100 bg-white p-4 text-sm leading-relaxed text-slate-800 shadow-2xs">
          <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-blue-600">
            <Sparkles className="h-3.5 w-3.5" />
            <span>当前挑战题面</span>
          </div>
          {currentQuestion?.promptToStudent}
        </div>

        {curProg?.needsIndependentCheck && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            提示依赖提醒：你此前查看过 Tier 2/3 解析，需在 <strong>Tier 0/1</strong> 下独立答对{" "}
            <span className="font-mono font-semibold">{questions[3]?.questionId}</span>，方可清除依赖并点亮 mastered。
          </div>
        )}
      </div>

      {/* In-flight Request / Disconnect Recovery Bar */}
      {activeRequest && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50/90 px-4 py-2.5 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-amber-700" />
            <span>
              请求 <span className="font-mono">{activeRequest.requestId}</span> 处理中（已原子预占{" "}
              <strong className="font-mono">{activeRequest.sourceKind}</strong> 1 轮，等待服务端确认）
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => recoverInFlightRequest(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 font-medium text-white hover:bg-emerald-700"
            >
              <RefreshCw className="h-3 w-3" />
              恢复（已结算）
            </button>
            <button
              type="button"
              onClick={() => recoverInFlightRequest(false)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-700 px-2.5 py-1 font-medium text-white hover:bg-slate-800"
            >
              恢复（过期释放）
            </button>
            <button
              type="button"
              onClick={cancelInFlightRequest}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-white px-2.5 py-1 font-medium text-rose-700 hover:bg-rose-50"
            >
              <XCircle className="h-3 w-3" />
              取消并退回
            </button>
          </div>
        </div>
      )}

      {/* Streaming Message Thread */}
      <div className="slim-scroll flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={cn("flex flex-col gap-1.5", isUser ? "items-end" : "items-start")}
            >
              <div className={cn("flex max-w-[88%] items-start gap-2.5", isUser && "flex-row-reverse")}>
                {!isUser && (
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
                    <Bot className="h-4 w-4" />
                  </span>
                )}
                <div
                  className={cn(
                    "rounded-2xl px-4 py-3 text-sm leading-relaxed",
                    isUser
                      ? "bg-blue-600 text-white shadow-xs"
                      : msg.status === "streaming_draft"
                        ? "border border-amber-200 bg-amber-50/90 text-amber-950"
                        : msg.status === "failed" || msg.status === "cancelled"
                          ? "border border-rose-200 bg-rose-50 text-rose-900"
                          : "border border-slate-200/90 bg-slate-50/90 text-slate-800"
                  )}
                >
                  {msg.content}
                </div>
              </div>
              <span className="px-10 text-[10px] text-slate-400">
                {msg.createdAt} · {msg.status === "streaming_draft" ? "流式草稿（未结算）" : msg.status}
              </span>
            </div>
          );
        })}
      </div>

      {/* Error Banner */}
      {(errorBanner || externalError) && (
        <div className="mx-4 mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{externalError || errorBanner?.text}</span>
          </div>
          {errorBanner?.code === 402 && (
            <div className="flex gap-2">
              <Link href="/billing" className="rounded-lg bg-rose-700 px-2.5 py-1 font-semibold text-white">
                购买 ¥9.9 算力包
              </Link>
              <Link
                href="/review"
                className="rounded-lg border border-rose-300 bg-white px-2.5 py-1 font-semibold text-rose-700"
              >
                去盲区复习
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSend}
        className="shrink-0 border-t border-slate-100 bg-slate-50/70 p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs">
            <FlaskConical className="h-3.5 w-3.5 text-blue-600" />
            <span className="text-slate-500">Mock 响应：</span>
            <select
              value={outcome}
              onChange={(e) => setOutcome(e.target.value as MockChatOutcome)}
              className="bg-transparent font-medium text-slate-800 focus:outline-none"
            >
              {OUTCOME_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-[11px] text-slate-400">{input.length} / 4000</span>
            <button
              type="button"
              onClick={() => setShowTier3Modal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-900"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>查看核心解析（Tier 3）</span>
            </button>
          </div>
        </div>

        <div className="flex gap-2.5">
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="用自己的话写出你的判断依据或 SQL 表达式（留空提交可测试 422 校验）..."
            className="flex-1 resize-none rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 self-end rounded-2xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700"
          >
            <Send className="h-4 w-4" />
            <span>发送</span>
          </button>
        </div>
      </form>

      {/* Tier 3 Confirmation Modal */}
      {showTier3Modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">确认查看核心解析（Tier 3）？</h3>
            <p className="text-sm leading-relaxed text-slate-600">
              查看解析后，系统会记录提示依赖（
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">
                needs_independent_check=true
              </code>
              ），当前节点暂不点亮为 <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">mastered</code>，需在 Tier 0/1 下独立答对新变式题才算掌握。
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowTier3Modal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                我再想想
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmViewTier3();
                  setShowTier3Modal(false);
                }}
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                确认查看解析
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
