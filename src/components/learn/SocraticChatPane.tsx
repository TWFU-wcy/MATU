"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertCircle, Eye, Loader2, RefreshCw, Send, XCircle } from "lucide-react";
import { MOCK_QUESTIONS_BY_NODE } from "@/lib/mock-curriculum";
import { useMockState } from "@/lib/mock-state";
import { MockChatOutcome } from "@/lib/types";
import { cn } from "@/lib/utils";

const OUTCOME_OPTIONS: { value: MockChatOutcome; label: string }[] = [
  { value: "pass_step", label: "模拟：回答通过当前检查点" },
  { value: "misconception_stuck", label: "模拟：暴露误区 -> stuck & 记入盲区" },
  { value: "need_tier2_or_tier3", label: "模拟：无进展 -> 升级 Hint Tier" },
  { value: "invalid_schema_release", label: "模拟：评估 Schema 无效 -> 释放预占" },
  { value: "stream_disconnect", label: "模拟：断流挂起 -> 测试恢复/取消" },
  { value: "insufficient_quota", label: "模拟：402 额度不足拦截" },
];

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
    <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* 顶部当前题目与 Hint 状态栏 */}
      <div className="border-b border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-xs font-semibold text-white">
              {currentQuestion?.questionId}
            </span>
            <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
              类型：{currentQuestion?.checkType}
            </span>
            <span className="rounded bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 border border-amber-200">
              当前 Hint Tier {currentHintTier}（连续无进展 {noProgressCount} 次）
            </span>
          </div>

          <div className="flex items-center gap-1">
            {questions.map((q, idx) => (
              <button
                key={q.questionId}
                type="button"
                onClick={() => setActiveQuestionIndex(idx)}
                className={cn(
                  "rounded px-2 py-1 text-[11px] font-medium transition-colors",
                  idx === activeQuestionIndex
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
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

        <div className="rounded-xl bg-slate-50 p-3 text-sm leading-relaxed text-slate-800 border border-slate-200">
          {currentQuestion?.promptToStudent}
        </div>

        {curProg?.needsIndependentCheck && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            提示依赖提示：你此前借助了 Tier 2/3 或查看解析，需在 <strong>Tier 0/1</strong> 下独立答对当前变式题（{questions[3]?.questionId}），方可清除依赖并解锁掌握。
          </div>
        )}
      </div>

      {/* 在途/断流恢复条 */}
      {activeRequest && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>
              请求 {activeRequest.requestId} 进行中（已原子预占 {activeRequest.sourceKind} 1 轮，进度待确认）
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => recoverInFlightRequest(true)}
              className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 font-medium text-white hover:bg-emerald-700"
            >
              <RefreshCw className="h-3 w-3" />
              恢复查询（已结算）
            </button>
            <button
              type="button"
              onClick={() => recoverInFlightRequest(false)}
              className="inline-flex items-center gap-1 rounded bg-slate-700 px-2.5 py-1 font-medium text-white hover:bg-slate-800"
            >
              恢复查询（已过期释放）
            </button>
            <button
              type="button"
              onClick={cancelInFlightRequest}
              className="inline-flex items-center gap-1 rounded border border-rose-300 bg-white px-2.5 py-1 font-medium text-rose-700 hover:bg-rose-50"
            >
              <XCircle className="h-3 w-3" />
              取消并退回额度
            </button>
          </div>
        </div>
      )}

      {/* 消息流区域 */}
      <div className="max-h-[420px] min-h-[280px] space-y-3 overflow-y-auto p-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              "flex flex-col gap-1",
              msg.role === "user" ? "items-end" : "items-start"
            )}
          >
            <div
              className={cn(
                "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                msg.role === "user"
                  ? "bg-slate-900 text-white"
                  : msg.status === "streaming_draft"
                    ? "border border-amber-200 bg-amber-50 text-amber-900"
                    : msg.status === "failed" || msg.status === "cancelled"
                      ? "border border-rose-200 bg-rose-50 text-rose-900"
                      : "border border-slate-200 bg-slate-50 text-slate-800"
              )}
            >
              {msg.content}
            </div>
            <span className="px-1 text-[10px] text-slate-400">
              {msg.createdAt} · {msg.status === "streaming_draft" ? "草稿未结算" : msg.status}
            </span>
          </div>
        ))}
      </div>

      {/* 错误与边界提示条 */}
      {(errorBanner || externalError) && (
        <div className="mx-4 mb-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{externalError || errorBanner?.text}</span>
          </div>
          {errorBanner?.code === 402 && (
            <div className="flex gap-2">
              <Link href="/billing" className="rounded bg-rose-700 px-2.5 py-1 font-medium text-white">
                购买 ¥9.9 算力包
              </Link>
              <Link href="/review" className="rounded border border-rose-300 bg-white px-2.5 py-1 font-medium text-rose-700">
                去盲区复习
              </Link>
            </div>
          )}
        </div>
      )}

      {/* 底部输入区 + Mock 模拟选择器 */}
      <form onSubmit={handleSend} className="border-t border-slate-200 p-4 space-y-3 bg-slate-50/70 rounded-b-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-slate-600">Mock 响应分支：</label>
            <select
              value={outcome}
              onChange={(e) => setOutcome(e.target.value as MockChatOutcome)}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700"
            >
              {OUTCOME_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setShowTier3Modal(true)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>主动查看解析（Tier 3）</span>
          </button>
        </div>

        <div className="flex gap-2">
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="输入你的 SQL 思路或表达式（留空提交可测 422 校验；最大 4000 字）..."
            className="flex-1 resize-none rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 self-end rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
          >
            <Send className="h-4 w-4" />
            <span>发送</span>
          </button>
        </div>
      </form>

      {/* Tier 3 二次确认弹窗 */}
      {showTier3Modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-w-md rounded-2xl bg-white p-6 shadow-lg space-y-4">
            <h3 className="text-base font-bold text-slate-900">确认查看核心解析（Tier 3）？</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              查看解析后，系统会记录本次提示依赖（<code className="rounded bg-slate-100 px-1">needs_independent_check=true</code>），本节点暂时不会点亮为 <code className="rounded bg-slate-100 px-1">mastered</code>，你需要另做一道变式题并在 Tier 0/1 下独立答对才算真正掌握。
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowTier3Modal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                我再想想
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmViewTier3();
                  setShowTier3Modal(false);
                }}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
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
