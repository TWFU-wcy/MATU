"use client";

import React, { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { SQL_CURRICULUM_NODES, MOCK_QUESTIONS_BY_NODE } from "./mock-curriculum";
import {
  ActiveChatRequest,
  ChatMessageItem,
  CheckType,
  EntitlementBalance,
  HintTier,
  LearnerBackground,
  LedgerEntry,
  MisconceptionItem,
  MockChatOutcome,
  NodeProgressState,
} from "./types";

const STORAGE_KEY = "matu-stage2-mock-v2";

interface MockSnapshot {
  isLoggedIn: boolean;
  email: string;
  hasClaimedTrial: boolean;
  balances: EntitlementBalance[];
  ledger: LedgerEntry[];
  nodeProgress: Record<string, NodeProgressState>;
  activeNodeCode: string;
  activeQuestionIndex: number;
  currentHintTier: HintTier;
  noProgressCount: number;
  messages: ChatMessageItem[];
  activeRequest: ActiveChatRequest | null;
  simulatedChatOutcome: MockChatOutcome;
  misconceptions: MisconceptionItem[];
  checkedInToday: boolean;
  isPackRefundFrozen: boolean;
  redeemedCodeKeys: Record<string, string>;
  learnerBg: LearnerBackground;
}

interface MockContextValue extends MockSnapshot {
  setLoggedIn: (loggedIn: boolean, nextEmail?: string) => void;
  verifyEmailGrantOnce: (emailInput: string) => { granted: boolean; message: string };
  selectNode: (code: string) => { ok: boolean; error?: string };
  setActiveQuestionIndex: (idx: number) => void;
  setSimulatedChatOutcome: (outcome: MockChatOutcome) => void;
  sendLearnMessage: (content: string, simulatedOutcome: MockChatOutcome) => { ok: boolean; code?: number; message?: string };
  recoverInFlightRequest: (resolveAsSuccess: boolean) => void;
  cancelInFlightRequest: () => void;
  confirmViewTier3: () => void;
  performDailyCheckin: () => { ok: boolean; message: string };
  submitReviewAttempt: (misconceptionId: string, pass: boolean) => { ok: boolean; message: string };
  toggleSampleDueMisconception: () => void;
  redeemCodeMock: (code: string, clientRequestId: string) => { ok: boolean; status: number; message: string };
  togglePackRefundFrozen: () => void;
  updateLearnerBg: (bg: LearnerBackground) => void;
  resetAllMock: () => void;
}

const MockContext = createContext<MockContextValue | null>(null);

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function createInitialProgress(): Record<string, NodeProgressState> {
  const map: Record<string, NodeProgressState> = {};
  for (const node of SQL_CURRICULUM_NODES) {
    map[node.code] = {
      nodeCode: node.code,
      status: node.prerequisites.length === 0 ? "learning" : "locked",
      conceptPassed: false,
      boundaryPassed: false,
      applicationPassed: false,
      masteryScore: 0,
      assistanceLevel: 0,
      needsIndependentCheck: false,
      nextReviewAt: null,
    };
  }
  return map;
}

function createInitialBalances(): EntitlementBalance[] {
  return [
    { kind: "trial", label: "一次性新手体验包", available: 50, reserved: 0, expiresLabel: "一次性发放" },
    { kind: "pack", label: "¥9.9 基础算力包", available: 0, reserved: 0, expiresLabel: "不设额度到期日" },
    { kind: "review", label: "今日盲区复习额度", available: 0, reserved: 0, expiresLabel: "当日 24:00 失效（上海时间）" },
  ];
}

function createInitialMessages(): ChatMessageItem[] {
  return [
    {
      id: "msg-welcome",
      role: "assistant",
      content: "先选一个你认为合适的字段。假如两名学生用了同一个值，还能靠这个字段找到其中一人吗？",
      status: "completed",
      hintTier: 0,
      questionId: "SQL01-concept-01",
      checkType: "concept",
      createdAt: "09:00:05",
    },
  ];
}

function createInitialLedger(): LedgerEntry[] {
  return [
    {
      id: "led-init",
      createdAt: "今天 09:00:00",
      grantKind: "trial",
      event: "grant",
      deltaAvailable: 50,
      deltaReserved: 0,
      summary: "邮箱验证通过，一次性发放 50 轮体验额度",
    },
  ];
}

function createInitialSnapshot(): MockSnapshot {
  return {
    isLoggedIn: true,
    email: "student@matu.example",
    hasClaimedTrial: true,
    balances: createInitialBalances(),
    ledger: createInitialLedger(),
    nodeProgress: createInitialProgress(),
    activeNodeCode: "SQL01",
    activeQuestionIndex: 0,
    currentHintTier: 0,
    noProgressCount: 0,
    messages: createInitialMessages(),
    activeRequest: null,
    simulatedChatOutcome: "pass_step",
    misconceptions: [],
    checkedInToday: false,
    isPackRefundFrozen: false,
    redeemedCodeKeys: {},
    learnerBg: {
      roleTag: "在校学生",
      goalNote: "准备数据库课程期中与校招基础",
    },
  };
}

const SERVER_SNAPSHOT: MockSnapshot = createInitialSnapshot();

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString("zh-CN", { hour12: false });
}

function clearCheckTypePass(progress: NodeProgressState, checkType: CheckType): NodeProgressState {
  if (checkType === "concept") return { ...progress, conceptPassed: false };
  if (checkType === "boundary") return { ...progress, boundaryPassed: false };
  return { ...progress, applicationPassed: false };
}

function findIndependentVariantIndex(nodeCode: string, currentIdx: number): number {
  const questions = MOCK_QUESTIONS_BY_NODE[nodeCode] ?? [];
  const otherAppIdx = questions.findIndex(
    (q, idx) => idx !== currentIdx && q.checkType === "application"
  );
  if (otherAppIdx >= 0) return otherAppIdx;
  const fallbackAppIdx = questions.findIndex((q) => q.checkType === "application");
  return fallbackAppIdx >= 0 ? fallbackAppIdx : Math.max(0, questions.length - 1);
}

function unlockReadyDownstream(nextMap: Record<string, NodeProgressState>) {
  for (const node of SQL_CURRICULUM_NODES) {
    if (nextMap[node.code]?.status === "locked") {
      const allMet = node.prerequisites.every((p) => nextMap[p]?.status === "mastered");
      if (allMet) {
        nextMap[node.code] = { ...nextMap[node.code], status: "learning" };
      }
    }
  }
  return nextMap;
}

function applyPassToProgress(
  nodeProgress: Record<string, NodeProgressState>,
  nodeCode: string,
  qIdx: number,
  usedTier: HintTier
): { nextProgress: Record<string, NodeProgressState>; switchQuestionIdx?: number } {
  const questions = MOCK_QUESTIONS_BY_NODE[nodeCode] ?? [];
  const q = questions[qIdx];
  const cur = nodeProgress[nodeCode];
  if (!cur || !q) return { nextProgress: nodeProgress };

  const variantIdx = findIndependentVariantIndex(nodeCode, qIdx);
  const variantQuestion = questions[variantIdx];

  let next: NodeProgressState = {
    ...cur,
    assistanceLevel: Math.max(cur.assistanceLevel, usedTier) as HintTier,
  };

  if (usedTier >= 2) {
    next = clearCheckTypePass(next, q.checkType);
    next.needsIndependentCheck = true;
  } else {
    if (q.checkType === "concept") next.conceptPassed = true;
    if (q.checkType === "boundary") next.boundaryPassed = true;
    if (q.checkType === "application") {
      next.applicationPassed = true;
      if (
        next.needsIndependentCheck &&
        (!variantQuestion || q.questionId === variantQuestion.questionId || qIdx > 0)
      ) {
        next.needsIndependentCheck = false;
      }
    }
  }

  if (next.status === "stuck") next.status = "learning";
  const score =
    (next.conceptPassed ? 30 : 0) +
    (next.boundaryPassed ? 30 : 0) +
    (next.applicationPassed ? 40 : 0);
  next.masteryScore = score;

  if (score === 100 && !next.needsIndependentCheck) {
    next.status = "mastered";
    next.nextReviewAt = "明日";
  }

  return {
    nextProgress: unlockReadyDownstream({ ...nodeProgress, [nodeCode]: next }),
    switchQuestionIdx: usedTier >= 2 && variantIdx >= 0 ? variantIdx : undefined,
  };
}

function createMockStore() {
  let state: MockSnapshot = createInitialSnapshot();
  let loadedFromStorage = false;
  let replyTimer: number | undefined;
  const listeners = new Set<() => void>();

  const persist = () => {
    if (typeof window === "undefined") return;
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* 隐私模式写入失败时忽略 */
    }
  };

  const ensureLoaded = () => {
    if (loadedFromStorage || typeof window === "undefined") return;
    loadedFromStorage = true;
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<MockSnapshot>;
      state = {
        ...state,
        ...saved,
        nodeProgress: saved.nodeProgress ?? state.nodeProgress,
        balances: Array.isArray(saved.balances) ? saved.balances : state.balances,
        ledger: Array.isArray(saved.ledger) ? saved.ledger : state.ledger,
        messages: Array.isArray(saved.messages) ? saved.messages : state.messages,
        misconceptions: Array.isArray(saved.misconceptions) ? saved.misconceptions : state.misconceptions,
        redeemedCodeKeys: saved.redeemedCodeKeys ?? state.redeemedCodeKeys,
        learnerBg: saved.learnerBg ?? state.learnerBg,
      };
    } catch {
      /* 损坏快照忽略 */
    }
  };

  const commit = (updater: (prev: MockSnapshot) => MockSnapshot) => {
    ensureLoaded();
    state = updater(state);
    persist();
    listeners.forEach((listener) => listener());
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  const getClientSnapshot = () => {
    ensureLoaded();
    return state;
  };

  const getServerSnapshot = () => SERVER_SNAPSHOT;

  const withNewLedger = (
    prev: MockSnapshot,
    entry: Omit<LedgerEntry, "id" | "createdAt">
  ): LedgerEntry[] => [
    { ...entry, id: makeId("led"), createdAt: `今天 ${nowTimeLabel()}` },
    ...prev.ledger,
  ];

  const actions = {
    setLoggedIn: (loggedIn: boolean, nextEmail?: string) => {
      commit((prev) => ({
        ...prev,
        isLoggedIn: loggedIn,
        email: nextEmail ?? prev.email,
      }));
    },

    verifyEmailGrantOnce: (emailInput: string) => {
      ensureLoaded();
      if (state.hasClaimedTrial) {
        commit((prev) => ({ ...prev, isLoggedIn: true, email: emailInput }));
        return {
          granted: false,
          message: "重复验证回调：该稳定身份标识已领过一次性 50 轮体验包，本次不重复发放。",
        };
      }
      commit((prev) => ({
        ...prev,
        isLoggedIn: true,
        email: emailInput,
        hasClaimedTrial: true,
        balances: prev.balances.map((b) =>
          b.kind === "trial" ? { ...b, available: b.available + 50 } : b
        ),
        ledger: withNewLedger(prev, {
          grantKind: "trial",
          event: "grant",
          deltaAvailable: 50,
          deltaReserved: 0,
          summary: "首次邮箱验证通过，发放 50 轮一次性体验额度",
        }),
      }));
      return { granted: true, message: "验证通过！已发放一次性 50 轮体验额度。" };
    },

    selectNode: (code: string) => {
      ensureLoaded();
      if (state.activeRequest) {
        return { ok: false, error: "请先等待当前回复完成，或取消请求后再切换节点。" };
      }
      const progress = state.nodeProgress[code];
      if (!progress || progress.status === "locked") {
        return { ok: false, error: "403 锁定拦截：请先独立掌握前置节点（mastered），再解锁此节点。" };
      }
      const questions = MOCK_QUESTIONS_BY_NODE[code] ?? [];
      const nextQIdx = progress.needsIndependentCheck ? findIndependentVariantIndex(code, -1) : 0;
      const nextQuestion = questions[nextQIdx] ?? questions[0];

      commit((prev) => ({
        ...prev,
        activeNodeCode: code,
        activeQuestionIndex: nextQIdx,
        currentHintTier: 0,
        noProgressCount: 0,
        messages: [
          {
            id: makeId("msg-switch"),
            role: "assistant",
            content: "先写下你的判断，再用题目中的一个细节说明理由。",
            status: "completed",
            hintTier: 0,
            questionId: nextQuestion?.questionId,
            checkType: nextQuestion?.checkType,
            createdAt: nowTimeLabel(),
          },
        ],
      }));
      return { ok: true };
    },

    setActiveQuestionIndex: (idx: number) => {
      commit((prev) => ({ ...prev, activeQuestionIndex: idx }));
    },

    setSimulatedChatOutcome: (outcome: MockChatOutcome) => {
      commit((prev) => ({ ...prev, simulatedChatOutcome: outcome }));
    },

    sendLearnMessage: (content: string, simulatedOutcome: MockChatOutcome) => {
      ensureLoaded();
      if (!state.isLoggedIn) {
        return { ok: false, code: 401, message: "401 未登录：请先前往登录页完成邮箱验证。" };
      }
      const trimmed = content.trim();
      if (!trimmed) {
        return { ok: false, code: 422, message: "422 参数错误：请输入你的思路后再发送。" };
      }
      if (trimmed.length > 4000) {
        return { ok: false, code: 422, message: "422 参数错误：单次正文最多 4000 字符。" };
      }
      const curNode = state.nodeProgress[state.activeNodeCode];
      if (!curNode || curNode.status === "locked") {
        return { ok: false, code: 403, message: "403 越权/锁定：前置节点尚未掌握。" };
      }
      if (
        state.activeRequest &&
        (state.activeRequest.status === "pending" || state.activeRequest.status === "running")
      ) {
        return { ok: false, code: 409, message: "409 在途请求：同一时间最多 1 个在途请求，请等待完成或取消。" };
      }

      const trialBal = state.balances.find((b) => b.kind === "trial")?.available ?? 0;
      const packBal = state.isPackRefundFrozen
        ? 0
        : state.balances.find((b) => b.kind === "pack")?.available ?? 0;
      let sourceKind: "trial" | "pack" | null = null;
      if (simulatedOutcome !== "insufficient_quota") {
        if (trialBal > 0) sourceKind = "trial";
        else if (packBal > 0) sourceKind = "pack";
      }
      if (!sourceKind) {
        return {
          ok: false,
          code: 402,
          message: "402 额度不足：当前体验与算力包可用余额为 0（review 额度不可用于学习新课），请前往购买或兑换算力包。",
        };
      }

      const targetNodeCode = state.activeNodeCode;
      const targetQuestionIndex = state.activeQuestionIndex;
      const questions = MOCK_QUESTIONS_BY_NODE[targetNodeCode] ?? [];
      const targetQuestion = questions[targetQuestionIndex] ?? questions[0];
      const requestHintTier = state.currentHintTier;

      const reqId = makeId("req");
      const clientReqId = makeId("cli");
      const userMsgId = makeId("u");
      const draftMsgId = makeId("a");
      const resolvedSourceKind = sourceKind;

      commit((prev) => ({
        ...prev,
        balances: prev.balances.map((b) =>
          b.kind === resolvedSourceKind ? { ...b, available: b.available - 1, reserved: b.reserved + 1 } : b
        ),
        ledger: withNewLedger(prev, {
          grantKind: resolvedSourceKind,
          event: "reserve",
          deltaAvailable: -1,
          deltaReserved: 1,
          summary: `预占 1 轮（${targetNodeCode}），等待模型流式回复与校验`,
        }),
        messages: [
          ...prev.messages,
          {
            id: userMsgId,
            role: "user",
            content: trimmed,
            status: "completed",
            questionId: targetQuestion?.questionId,
            checkType: targetQuestion?.checkType,
            createdAt: nowTimeLabel(),
          },
          {
            id: draftMsgId,
            role: "assistant",
            content: "正在生成苏格拉底引导思考（流式草稿阶段，右侧节点暂不推进）...",
            status: "streaming_draft",
            hintTier: requestHintTier,
            questionId: targetQuestion?.questionId,
            checkType: targetQuestion?.checkType,
            createdAt: nowTimeLabel(),
          },
        ],
        activeRequest: {
          requestId: reqId,
          clientRequestId: clientReqId,
          nodeCode: targetNodeCode,
          questionId: targetQuestion?.questionId ?? "",
          questionIndex: targetQuestionIndex,
          hintTier: requestHintTier,
          status: "running",
          sourceKind: resolvedSourceKind,
          draftText: "正在生成苏格拉底引导思考...",
        },
      }));

      if (simulatedOutcome === "stream_disconnect") {
        return { ok: true, message: "已模拟网络断流：请求处于 running/预占中，可在工作台恢复或取消。" };
      }

      replyTimer = window.setTimeout(() => {
        replyTimer = undefined;
        commit((prev) => {
          if (simulatedOutcome === "invalid_schema_release") {
            return {
              ...prev,
              balances: prev.balances.map((b) =>
                b.kind === resolvedSourceKind
                  ? { ...b, available: b.available + 1, reserved: Math.max(0, b.reserved - 1) }
                  : b
              ),
              ledger: withNewLedger(prev, {
                grantKind: resolvedSourceKind,
                event: "release",
                deltaAvailable: 1,
                deltaReserved: -1,
                summary: "评估 Schema 校验失败或证据引用无效：释放预占 1 轮（不扣轮数，不改进度）",
              }),
              messages: prev.messages.map((m) =>
                m.id === draftMsgId
                  ? {
                      ...m,
                      status: "failed",
                      content: "【草稿未完成】模型评估结构校验失败，服务端已退回预占额度，本次不计入进度。",
                    }
                  : m
              ),
              activeRequest: null,
            };
          }

          let nextNodeProgress = prev.nodeProgress;
          let nextQuestionIndex = prev.activeQuestionIndex;
          let nextHintTier = prev.currentHintTier;
          let nextNoProg = prev.noProgressCount;
          let nextMisconceptions = prev.misconceptions;
          let replyText = "";
          let messageHintTier: HintTier = requestHintTier;

          if (simulatedOutcome === "pass_step") {
            const passed = applyPassToProgress(
              prev.nodeProgress,
              targetNodeCode,
              targetQuestionIndex,
              requestHintTier
            );
            nextNodeProgress = passed.nextProgress;
            if (passed.switchQuestionIdx !== undefined) {
              nextQuestionIndex = passed.switchQuestionIdx;
            }
            nextNoProg = 0;
            replyText =
              requestHintTier >= 2
                ? `这一步方向对了！但因为刚才借助了 Tier ${requestHintTier} 提示，系统已记录提示依赖，并为你切换到了另一道独立变式题，请在不看解析下再过一次。`
                : `回答抓住了核心要点（${targetQuestion?.checkType} 检查通过）。进度已更新，你可以继续下一类检验或进入已解锁节点！`;
          } else if (simulatedOutcome === "misconception_stuck") {
            nextNodeProgress = {
              ...prev.nodeProgress,
              [targetNodeCode]: { ...prev.nodeProgress[targetNodeCode], status: "stuck" },
            };
            const nodeObj = SQL_CURRICULUM_NODES.find((n) => n.code === targetNodeCode);
            const variantIdx = findIndependentVariantIndex(targetNodeCode, targetQuestionIndex);
            const exists = prev.misconceptions.some(
              (m) => m.nodeCode === targetNodeCode && m.mistakeKey === "core_concept_confusion"
            );
            if (!exists) {
              nextMisconceptions = [
                {
                  id: makeId("misc"),
                  nodeCode: targetNodeCode,
                  nodeTitle: nodeObj?.title ?? targetNodeCode,
                  mistakeKey: "core_concept_confusion",
                  summary: `在 ${targetNodeCode} 暴露了核心概念边界误区`,
                  reviewStage: 1,
                  nextReviewDate: "次日（已模拟加入到期队列）",
                  isDueToday: true,
                  questionPrompt:
                    (MOCK_QUESTIONS_BY_NODE[targetNodeCode] || [])[variantIdx]?.promptToStudent ??
                    "请独立说明该节点的关键约束。",
                },
                ...prev.misconceptions,
              ];
            }
            nextNoProg = prev.noProgressCount + 1;
            replyText =
              "这里暴露了一个常见误区（节点已标为 stuck 并记入盲区）：先别急着写最终 SQL，想一想如果输入数据出现空值或重复行，你的前提还成立吗？";
          } else {
            nextNoProg = prev.noProgressCount + 1;
            const escalated = (nextNoProg >= 2 ? 2 : 1) as HintTier;
            nextHintTier = escalated;
            messageHintTier = escalated;
            replyText =
              nextNoProg >= 3
                ? "连续几次在这里卡壳了（已达 Tier 2 脚手架）。如果你确实需要直接看核心解析，可以点击下方“查看解析”，但看完需要另做一道变式题才算独立掌握。"
                : `你的思路接近了，先给你 Tier ${escalated} 定位提示：把过滤条件和分组/连接键的执行先后顺序分开检查一下，再试着回答。`;
          }

          return {
            ...prev,
            balances: prev.balances.map((b) =>
              b.kind === resolvedSourceKind ? { ...b, reserved: Math.max(0, b.reserved - 1) } : b
            ),
            ledger: withNewLedger(prev, {
              grantKind: resolvedSourceKind,
              event: "settle",
              deltaAvailable: 0,
              deltaReserved: -1,
              summary: `完成结算 1 轮（${targetNodeCode}）并写入评估证据`,
            }),
            nodeProgress: nextNodeProgress,
            activeQuestionIndex: nextQuestionIndex,
            currentHintTier: nextHintTier,
            noProgressCount: nextNoProg,
            misconceptions: nextMisconceptions,
            messages: prev.messages.map((m) =>
              m.id === draftMsgId
                ? { ...m, status: "completed", content: replyText, hintTier: messageHintTier }
                : m
            ),
            activeRequest: null,
          };
        });
      }, 650);

      return { ok: true };
    },

    recoverInFlightRequest: (resolveAsSuccess: boolean) => {
      ensureLoaded();
      if (!state.activeRequest) return;
      window.clearTimeout(replyTimer);
      replyTimer = undefined;

      commit((prev) => {
        if (!prev.activeRequest) return prev;
        const { sourceKind, nodeCode, questionIndex, hintTier, requestId } = prev.activeRequest;

        if (resolveAsSuccess) {
          const passed = applyPassToProgress(prev.nodeProgress, nodeCode, questionIndex, hintTier);
          return {
            ...prev,
            balances: prev.balances.map((b) =>
              b.kind === sourceKind ? { ...b, reserved: Math.max(0, b.reserved - 1) } : b
            ),
            ledger: withNewLedger(prev, {
              grantKind: sourceKind,
              event: "settle",
              deltaAvailable: 0,
              deltaReserved: -1,
              summary: `断流恢复成功：确认请求 ${requestId} 已完成结算`,
            }),
            nodeProgress: passed.nextProgress,
            activeQuestionIndex: passed.switchQuestionIdx ?? prev.activeQuestionIndex,
            messages: prev.messages.map((m) =>
              m.status === "streaming_draft"
                ? { ...m, status: "completed", content: "【断流恢复】服务端已完成评估并确认通过本项检查！" }
                : m
            ),
            activeRequest: null,
          };
        }

        return {
          ...prev,
          balances: prev.balances.map((b) =>
            b.kind === sourceKind
              ? { ...b, available: b.available + 1, reserved: Math.max(0, b.reserved - 1) }
              : b
          ),
          ledger: withNewLedger(prev, {
            grantKind: sourceKind,
            event: "expire",
            deltaAvailable: 1,
            deltaReserved: -1,
            summary: "断流恢复查询：租约过期/失败，释放预占 1 轮",
          }),
          messages: prev.messages.map((m) =>
            m.status === "streaming_draft"
              ? { ...m, status: "failed", content: "【已释放】服务端未产生有效评估，预占额度已退还，请重新发送。" }
              : m
          ),
          activeRequest: null,
        };
      });
    },

    cancelInFlightRequest: () => {
      ensureLoaded();
      if (!state.activeRequest) return;
      window.clearTimeout(replyTimer);
      replyTimer = undefined;

      commit((prev) => {
        if (!prev.activeRequest) return prev;
        const { sourceKind, requestId } = prev.activeRequest;
        return {
          ...prev,
          balances: prev.balances.map((b) =>
            b.kind === sourceKind
              ? { ...b, available: b.available + 1, reserved: Math.max(0, b.reserved - 1) }
              : b
          ),
          ledger: withNewLedger(prev, {
            grantKind: sourceKind,
            event: "release",
            deltaAvailable: 1,
            deltaReserved: -1,
            summary: `用户取消在途请求 ${requestId}，释放预占 1 轮`,
          }),
          messages: prev.messages.map((m) =>
            m.status === "streaming_draft"
              ? { ...m, status: "cancelled", content: "【已取消】请求已取消并退回预占额度。" }
              : m
          ),
          activeRequest: null,
        };
      });
    },

    confirmViewTier3: () => {
      commit((prev) => {
        const questions = MOCK_QUESTIONS_BY_NODE[prev.activeNodeCode] ?? [];
        const currentQuestion = questions[prev.activeQuestionIndex] ?? questions[0];
        const cur = prev.nodeProgress[prev.activeNodeCode];
        if (!currentQuestion || !cur) return prev;

        const nextVariantIdx = findIndependentVariantIndex(prev.activeNodeCode, prev.activeQuestionIndex);
        let nextNode = clearCheckTypePass(cur, currentQuestion.checkType);
        nextNode = {
          ...nextNode,
          assistanceLevel: 3,
          needsIndependentCheck: true,
        };
        nextNode.masteryScore =
          (nextNode.conceptPassed ? 30 : 0) +
          (nextNode.boundaryPassed ? 30 : 0) +
          (nextNode.applicationPassed ? 40 : 0);
        if (nextNode.status === "mastered") {
          nextNode.status = "learning";
        }

        return {
          ...prev,
          currentHintTier: 3,
          nodeProgress: { ...prev.nodeProgress, [prev.activeNodeCode]: nextNode },
          activeQuestionIndex:
            currentQuestion.checkType === "application" && nextVariantIdx >= 0
              ? nextVariantIdx
              : prev.activeQuestionIndex,
          messages: [
            ...prev.messages,
            {
              id: makeId("tier3"),
              role: "assistant",
              status: "completed",
              hintTier: 3,
              questionId: currentQuestion.questionId,
              checkType: currentQuestion.checkType,
              createdAt: nowTimeLabel(),
              content:
                "【Tier 3 核心解析已展示】核心逻辑已拆解给你。注意：系统已记录提示依赖（assistance_level=3, needs_independent_check=true），已清除本题通过证据，请在不看解析（Tier 0/1）下独立完成变式复测以清除依赖。",
            },
          ],
        };
      });
    },

    performDailyCheckin: () => {
      ensureLoaded();
      if (!state.isLoggedIn) return { ok: false, message: "请先登录后签到。" };
      if (state.checkedInToday) {
        return { ok: false, message: "今日已领取过 3 轮复习额度，上海时间每日仅发一次且不累计。" };
      }
      const dueCount = state.misconceptions.filter((m) => m.isDueToday).length;
      if (dueCount === 0) {
        return {
          ok: false,
          message: "当前无到期旧盲区：不发放 3 轮 review 额度，也不消耗你今日的签到资格。",
        };
      }
      commit((prev) => ({
        ...prev,
        checkedInToday: true,
        balances: prev.balances.map((b) =>
          b.kind === "review" ? { ...b, available: b.available + 3 } : b
        ),
        ledger: withNewLedger(prev, {
          grantKind: "review",
          event: "grant",
          deltaAvailable: 3,
          deltaReserved: 0,
          summary: "每日签到成功（存在到期盲区），发放 3 轮当日有效 review 额度",
        }),
      }));
      return { ok: true, message: "签到成功！已发放今日 3 轮旧盲区复习额度（24:00 失效）。" };
    },

    submitReviewAttempt: (misconceptionId: string, pass: boolean) => {
      ensureLoaded();
      const revBal = state.balances.find((b) => b.kind === "review")?.available ?? 0;
      const trialBal = state.balances.find((b) => b.kind === "trial")?.available ?? 0;
      const packBal = state.isPackRefundFrozen
        ? 0
        : state.balances.find((b) => b.kind === "pack")?.available ?? 0;

      const sourceKind: "review" | "trial" | "pack" | null =
        revBal > 0 ? "review" : trialBal > 0 ? "trial" : packBal > 0 ? "pack" : null;
      if (!sourceKind) {
        return { ok: false, message: "可用额度不足，请先签到（若未领）或前往购买算力包。" };
      }

      const target = state.misconceptions.find((m) => m.id === misconceptionId);
      if (!target) return { ok: false, message: "盲区记录不存在。" };

      if (pass) {
        const stages = [1, 3, 7, 14];
        const idx = stages.indexOf(target.reviewStage);
        const nextStage = idx >= 0 && idx < stages.length - 1 ? stages[idx + 1] : 14;
        commit((prev) => ({
          ...prev,
          balances: prev.balances.map((b) =>
            b.kind === sourceKind ? { ...b, available: b.available - 1 } : b
          ),
          ledger: withNewLedger(prev, {
            grantKind: sourceKind,
            event: "settle",
            deltaAvailable: -1,
            deltaReserved: 0,
            summary: `完成 1 轮盲区复习抽查（消耗 ${sourceKind}）`,
          }),
          misconceptions: prev.misconceptions.map((m) =>
            m.id === misconceptionId
              ? { ...m, reviewStage: nextStage, isDueToday: false, nextReviewDate: `${nextStage} 天后` }
              : m
          ),
        }));
        return { ok: true, message: `复习通过！下一次复习已按规则延后至 ${nextStage} 天后。` };
      }

      commit((prev) => {
        const cur = prev.nodeProgress[target.nodeCode];
        return {
          ...prev,
          balances: prev.balances.map((b) =>
            b.kind === sourceKind ? { ...b, available: b.available - 1 } : b
          ),
          ledger: withNewLedger(prev, {
            grantKind: sourceKind,
            event: "settle",
            deltaAvailable: -1,
            deltaReserved: 0,
            summary: `完成 1 轮盲区复习抽查（消耗 ${sourceKind}）`,
          }),
          misconceptions: prev.misconceptions.map((m) =>
            m.id === misconceptionId
              ? { ...m, reviewStage: 1, isDueToday: false, nextReviewDate: "次日" }
              : m
          ),
          nodeProgress: cur
            ? {
                ...prev.nodeProgress,
                [target.nodeCode]: {
                  ...cur,
                  status: "learning",
                  applicationPassed: false,
                  masteryScore: (cur.conceptPassed ? 30 : 0) + (cur.boundaryPassed ? 30 : 0),
                  nextReviewAt: "次日",
                },
              }
            : prev.nodeProgress,
        };
      });
      return {
        ok: true,
        message: `复习未通过：${target.nodeCode} 已退回 learning 且下次复习重置为次日（已解锁后继节点保持可用）。`,
      };
    },

    toggleSampleDueMisconception: () => {
      commit((prev) => ({
        ...prev,
        misconceptions:
          prev.misconceptions.length > 0
            ? []
            : [
                {
                  id: "misc-demo-1",
                  nodeCode: "SQL03",
                  nodeTitle: "NULL 与三值逻辑",
                  mistakeKey: "null_equals_null",
                  summary: "曾误以为 WHERE email = NULL 可以匹配空邮箱记录",
                  reviewStage: 1,
                  nextReviewDate: "今日到期",
                  isDueToday: true,
                  questionPrompt: MOCK_QUESTIONS_BY_NODE.SQL03[3].promptToStudent,
                },
              ],
      }));
    },

    redeemCodeMock: (rawCode: string, clientRequestId: string) => {
      ensureLoaded();
      if (!state.isLoggedIn) {
        return { ok: false, status: 401, message: "401 未登录：请先登录账号再兑换。" };
      }
      const code = rawCode.trim().toUpperCase();
      if (state.redeemedCodeKeys[clientRequestId]) {
        return {
          ok: true,
          status: 200,
          message: `幂等重试返回原成功结果：兑换码 ${state.redeemedCodeKeys[clientRequestId]} 已到账 300 轮基础算力包，未重复发额。`,
        };
      }
      if (code === "MATU-PRO-BLOCKED") {
        return {
          ok: false,
          status: 403,
          message: "403 契约拦截：MVP v0.1 暂未开放 Pro 订阅，接口拒绝兑换未售商品。",
        };
      }
      if (code === "MATU-USED-9999" || Object.values(state.redeemedCodeKeys).includes(code)) {
        return { ok: false, status: 409, message: "409 兑换失败：该兑换码已被核销或已失效。" };
      }
      if (code !== "MATU-PACK-300A") {
        return { ok: false, status: 404, message: "404 无效兑换码：请检查后重试（示例可用码：MATU-PACK-300A）。" };
      }

      commit((prev) => ({
        ...prev,
        redeemedCodeKeys: { ...prev.redeemedCodeKeys, [clientRequestId]: code },
        balances: prev.balances.map((b) =>
          b.kind === "pack" ? { ...b, available: b.available + 300 } : b
        ),
        ledger: withNewLedger(prev, {
          grantKind: "pack",
          event: "grant",
          deltaAvailable: 300,
          deltaReserved: 0,
          summary: "核销兑换码（哈希校验通过），发放 ¥9.9 / 300 轮算力包",
        }),
      }));
      return { ok: true, status: 200, message: "兑换成功！已到账 300 轮基础模型算力包（不设到期日）。" };
    },

    togglePackRefundFrozen: () => {
      commit((prev) => ({ ...prev, isPackRefundFrozen: !prev.isPackRefundFrozen }));
    },

    updateLearnerBg: (bg: LearnerBackground) => {
      commit((prev) => ({ ...prev, learnerBg: bg }));
    },

    resetAllMock: () => {
      window.clearTimeout(replyTimer);
      replyTimer = undefined;
      if (typeof window !== "undefined") {
        try {
          window.sessionStorage.removeItem(STORAGE_KEY);
        } catch {
          /* ignore */
        }
      }
      commit(() => ({
        ...createInitialSnapshot(),
        messages: [
          {
            id: "msg-reset",
            role: "assistant",
            content: "先选一个你认为合适的字段。假如两名学生用了同一个值，还能靠这个字段找到其中一人吗？",
            status: "completed",
            hintTier: 0,
            questionId: "SQL01-concept-01",
            checkType: "concept",
            createdAt: nowTimeLabel(),
          },
        ],
        ledger: [
          {
            id: "led-reset",
            createdAt: `今天 ${nowTimeLabel()}`,
            grantKind: "trial",
            event: "grant",
            deltaAvailable: 50,
            deltaReserved: 0,
            summary: "重置为初始态：一次性 50 轮体验额度",
          },
        ],
      }));
    },

    dispose: () => {
      window.clearTimeout(replyTimer);
      replyTimer = undefined;
    },
  };

  return { subscribe, getClientSnapshot, getServerSnapshot, actions };
}

export function MockStateProvider({ children }: { children: React.ReactNode }) {
  const [store] = useState(createMockStore);
  const snapshot = useSyncExternalStore(
    store.subscribe,
    store.getClientSnapshot,
    store.getServerSnapshot
  );

  useEffect(() => {
    return () => store.actions.dispose();
  }, [store]);

  return (
    <MockContext.Provider value={{ ...snapshot, ...store.actions }}>
      {children}
    </MockContext.Provider>
  );
}

export function useMockState() {
  const ctx = useContext(MockContext);
  if (!ctx) throw new Error("useMockState must be used inside MockStateProvider");
  return ctx;
}
