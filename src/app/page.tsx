"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, Compass, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { SQL_CURRICULUM_NODES, SQL_TRACK_META } from "@/lib/mock-curriculum";
import { useMockState } from "@/lib/mock-state";

export default function HomePage() {
  const { isLoggedIn, nodeProgress } = useMockState();

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700">
            <Sparkles className="h-3.5 w-3.5 text-amber-600" />
            <span>苏格拉底式计算机学习工作台 · 首版 MVP v0.1</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            不直接给你抄答案，带你一步步想透 SQL 本质
          </h1>
          <p className="text-base leading-relaxed text-slate-600">
            码途（MATU）将结构化课程依赖、分层苏格拉底追问与独立变式验证结合：只有同时通过
            <strong className="font-semibold text-slate-800"> 概念解释（30）+ 边界判断（30）+ 独立变式应用（40）</strong>
            ，节点才会真正点亮为掌握。
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/learn"
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
            >
              <span>进入 SQL 学习工作台</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            {!isLoggedIn && (
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                邮箱验证领 50 轮体验
              </Link>
            )}
            <Link
              href="/billing"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              查看首版权益与算力包
            </Link>
          </div>
        </div>
      </section>

      {/* 首版真实课程大纲 */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
              <Compass className="h-5 w-5 text-slate-700" />
              <span>已发布路线：{SQL_TRACK_META.title}（8 节点）</span>
            </h2>
            <p className="mt-1 text-sm text-slate-500">{SQL_TRACK_META.dialectPolicy}</p>
          </div>
          <span className="text-xs text-slate-500">支持未登录只读浏览 · 课程内部参考要点不下发浏览器</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SQL_CURRICULUM_NODES.map((node) => {
            const prog = nodeProgress[node.code];
            const status = prog?.status ?? "locked";
            return (
              <div
                key={node.code}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                      {node.code}
                    </span>
                    <StatusPill status={status} score={prog?.masteryScore ?? 0} />
                  </div>
                  <h3 className="font-semibold text-slate-900">{node.title}</h3>
                  <p className="text-xs text-slate-500">
                    前置依赖：{node.prerequisites.length > 0 ? node.prerequisites.join(" + ") : "无"}
                  </p>
                  <ul className="space-y-1 pt-1 text-xs text-slate-600">
                    {node.coreObjectives.map((obj, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3">
                  <Link
                    href="/learn"
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900"
                  >
                    <span>在工作台查看</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 首版权益说明（严格只列已交付范围） */}
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-900">Free 探索体验</h3>
            <span className="text-lg font-bold text-slate-900">¥0</span>
          </div>
          <ul className="mt-4 space-y-2 text-sm text-slate-600">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>邮箱验证通过后一次性赠送 50 轮基础教学额度</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>存在到期盲区时，每日签到最多领 3 轮旧盲区复习额度</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>覆盖全部 8 个 SQL 基础节点与云端进度保存（不设 7 天截断）</span>
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-slate-900 bg-white p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-900">轻量算力包</h3>
            <span className="text-lg font-bold text-slate-900">¥9.9 / 300 轮</span>
          </div>
          <ul className="mt-4 space-y-2 text-sm text-slate-600">
            <li className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-slate-900" />
              <span>额外增加 300 轮基础模型额度，不设额度到期日</span>
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-slate-900" />
              <span>失败、超时、取消或评估结构无效不扣减用户轮数</span>
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-slate-900" />
              <span>支持按未消费余额规则申请退款（详见购买与兑换页说明）</span>
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}

function StatusPill({ status, score }: { status: string; score: number }) {
  if (status === "mastered") {
    return (
      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 border border-emerald-200">
        已掌握 {score}%
      </span>
    );
  }
  if (status === "stuck") {
    return (
      <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700 border border-rose-200">
        待突破 {score}%
      </span>
    );
  }
  if (status === "learning") {
    return (
      <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700 border border-sky-200">
        学习中 {score}%
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
      <Lock className="h-3 w-3" />
      未解锁
    </span>
  );
}
