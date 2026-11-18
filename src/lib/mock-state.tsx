"use client";

import React, { createContext, useContext, useRef, useState } from "react";
import { SQL_CURRICULUM_NODES, MOCK_QUESTIONS_BY_NODE } from "./mock-curriculum";
import {
  ActiveChatRequest,
  ChatMessageItem,
  EntitlementBalance,
  HintTier,
  LearnerBackground,
  LedgerEntry,
  MisconceptionItem,
  MockChatOutcome,
  NodeProgressState,
} from "./types";

interface MockContextValue {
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
  learnerBg: LearnerBackground;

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

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString("zh-CN", { hour12: false });
}

export function MockStateProvider({ children }: { children: React.ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = useState(true);
  const [email, setEmail] = useState("student@matu.example");
  const [hasClaimedTrial, setHasClaimedTrial] = useState(true);
  const [balances, setBalances] = useState<EntitlementBalance[]>(createInitialBalances);
  const [ledger, setLedger] = useState<LedgerEntry[]>([
    {
      id: "led-init",
      createdAt: "今天 09:00:00",
      grantKind: "trial",
      event: "grant",
      deltaAvailable: 50,
      deltaReserved: 0,
      summary: "邮箱验证通过，一次性发放 50 轮体验额度",
    },
  ]);
  const [nodeProgress, setNodeProgress] = useState<Record<string, NodeProgressState>>(createInitialProgress);
  const [activeNodeCode, setActiveNodeCode] = useState("SQL01");
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [currentHintTier, setCurrentHintTier] = useState<HintTier>(0);
  const [noProgressCount, setNoProgressCount] = useState(0);
  const [messages, setMessages] = useState<ChatMessageItem[]>([
    {
      id: "msg-welcome",
      role: "assistant",
      content: "先选一个你认为合适的字段。假如两名学生用了同一个值，还能靠这个字段找到其中一人吗？",
      status: "completed",
      hintTier: 0,
      createdAt: "09:00:05",
    },
  ]);
  const [activeRequest, setActiveRequest] = useState<ActiveChatRequest | null>(null);
  const replyTimer = useRef<number | undefined>(undefined);
  const [simulatedChatOutcome, setSimulatedChatOutcome] = useState<MockChatOutcome>("pass_step");
  const [misconceptions, setMisconceptions] = useState<MisconceptionItem[]>([]);
  const [checkedInToday, setCheckedInToday] = useState(false);
  const [isPackRefundFrozen, setIsPackRefundFrozen] = useState(false);
  const [redeemedCodeKeys, setRedeemedCodeKeys] = useState<Record<string, string>>({});
  const [learnerBg, setLearnerBg] = useState<LearnerBackground>({
    roleTag: "在校学生",
    goalNote: "准备数据库课程期中与校招基础",
  });

  const appendLedger = (entry: Omit<LedgerEntry, "id" | "createdAt">) => {
    setLedger((prev) => [
      {
        ...entry,
        id: `led-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: `今天 ${nowTimeLabel()}`,
      },
      ...prev,
    ]);
  };

  const setLoggedIn = (loggedIn: boolean, nextEmail?: string) => {
    setIsLoggedIn(loggedIn);
    if (nextEmail) setEmail(nextEmail);
  };

  const verifyEmailGrantOnce = (emailInput: string) => {
    setIsLoggedIn(true);
    setEmail(emailInput);
    if (hasClaimedTrial) {
      return {
        granted: false,
        message: "重复验证回调：该稳定身份标识已领过一次性 50 轮体验包，本次不重复发放。",
      };
    }
    setHasClaimedTrial(true);
    setBalances((prev) =>
      prev.map((b) => (b.kind === "trial" ? { ...b, available: b.available + 50 } : b))
    );
    appendLedger({
      grantKind: "trial",
      event: "grant",
      deltaAvailable: 50,
      deltaReserved: 0,
      summary: "首次邮箱验证通过，发放 50 轮一次性体验额度",
    });
    return { granted: true, message: "验证通过！已发放一次性 50 轮体验额度。" };
  };

  const selectNode = (code: string) => {
    if (activeRequest) return { ok: false, error: "请先等待当前回复完成，或取消请求后再切换节点。" };
    const progress = nodeProgress[code];
    if (!progress || progress.status === "locked") {
      return { ok: false, error: "403 锁定拦截：请先独立掌握前置节点（mastered），再解锁此节点。" };
    }
    setActiveNodeCode(code);
    setActiveQuestionIndex(progress.needsIndependentCheck ? 3 : 0);
    setCurrentHintTier(0);
    setNoProgressCount(0);
    setMessages([
      {
        id: `msg-switch-${Date.now()}`,
        role: "assistant",
        content: "先写下你的判断，再用题目中的一个细节说明理由。",
        status: "completed",
        hintTier: 0,
        createdAt: nowTimeLabel(),
      },
    ]);
    return { ok: true };
  };

  const unlockReadyDownstream = (nextMap: Record<string, NodeProgressState>) => {
    for (const node of SQL_CURRICULUM_NODES) {
      if (nextMap[node.code].status === "locked") {
        const allMet = node.prerequisites.every((p) => nextMap[p]?.status === "mastered");
        if (allMet) {
          nextMap[node.code] = { ...nextMap[node.code], status: "learning" };
        }
      }
    }
    return nextMap;
  };

  const settleProgressOnPass = (
    nodeCode: string,
    qIdx: number,
    usedTier: HintTier
  ) => {
    setNodeProgress((prev) => {
      const cur = prev[nodeCode];
      const q = (MOCK_QUESTIONS_BY_NODE[nodeCode] || [])[qIdx];
      if (!cur || !q) return prev;

      const next = { ...cur };
      next.assistanceLevel = Math.max(next.assistanceLevel, usedTier) as HintTier;
      if (usedTier >= 2) {
        // 使用了 Tier 2/3 脚手架或看解析：记录提示依赖，清除本次受帮助应用证据，要求换变式独立过
        next.needsIndependentCheck = true;
        if (q.checkType === "application") next.applicationPassed = false;
      } else {
        if (q.checkType === "concept") next.conceptPassed = true;
        if (q.checkType === "boundary") next.boundaryPassed = true;
        if (q.checkType === "application") {
          next.applicationPassed = true;
          if (next.needsIndependentCheck && qIdx === 3) {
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

      const updated = unlockReadyDownstream({ ...prev, [nodeCode]: next });
      return updated;
    });

    // 若使用了 Tier 2/3，强制切到第 4 题（独立复测变式）
    if (usedTier >= 2) {
      setActiveQuestionIndex(3);
    }
  };

  const sendLearnMessage = (content: string, simulatedOutcome: MockChatOutcome) => {
    if (!isLoggedIn) {
      return { ok: false, code: 401, message: "401 未登录：请先前往登录页完成邮箱验证。" };
    }
    const trimmed = content.trim();
    if (!trimmed) {
      return { ok: false, code: 422, message: "422 参数错误：请输入你的思路后再发送。" };
    }
    if (trimmed.length > 4000) {
      return { ok: false, code: 422, message: "422 参数错误：单次正文最多 4000 字符。" };
    }
    const curNode = nodeProgress[activeNodeCode];
    if (!curNode || curNode.status === "locked") {
      return { ok: false, code: 403, message: "403 越权/锁定：前置节点尚未掌握。" };
    }
    if (activeRequest && (activeRequest.status === "pending" || activeRequest.status === "running")) {
      return { ok: false, code: 409, message: "409 在途请求：同一时间最多 1 个在途请求，请等待完成或取消。" };
    }

    // 基础学习请求消耗顺序：trial -> pack（禁止使用 review 额度学习新课；冻结包不可用）
    const trialBal = balances.find((b) => b.kind === "trial")?.available ?? 0;
    const packBal = isPackRefundFrozen ? 0 : balances.find((b) => b.kind === "pack")?.available ?? 0;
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

    // 1) 原子预占 1 轮
    const reqId = `req-${Date.now()}`;
    const clientReqId = `cli-${Date.now()}`;
    const userMsgId = `u-${Date.now()}`;
    const draftMsgId = `a-${Date.now()}`;

    setBalances((prev) =>
      prev.map((b) =>
        b.kind === sourceKind ? { ...b, available: b.available - 1, reserved: b.reserved + 1 } : b
      )
    );
    appendLedger({
      grantKind: sourceKind,
      event: "reserve",
      deltaAvailable: -1,
      deltaReserved: 1,
      summary: `预占 1 轮（${activeNodeCode}），等待模型流式回复与校验`,
    });

    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: "user", content: trimmed, status: "completed", createdAt: nowTimeLabel() },
      {
        id: draftMsgId,
        role: "assistant",
        content: "正在生成苏格拉底引导思考（流式草稿阶段，右侧节点暂不推进）...",
        status: "streaming_draft",
        hintTier: currentHintTier,
        createdAt: nowTimeLabel(),
      },
    ]);

    setActiveRequest({
      requestId: reqId,
      clientRequestId: clientReqId,
      nodeCode: activeNodeCode,
      status: "running",
      sourceKind,
      draftText: "正在生成苏格拉底引导思考...",
    });

    // 2) 模拟流式完成/断流/失败
    if (simulatedOutcome === "stream_disconnect") {
      return { ok: true, message: "已模拟网络断流：请求处于 running/预占中，可点击上方“恢复请求状态”或“取消”。" };
    }

    replyTimer.current = window.setTimeout(() => {
      replyTimer.current = undefined;
      if (simulatedOutcome === "invalid_schema_release") {
        setBalances((prev) =>
          prev.map((b) =>
            b.kind === sourceKind
              ? { ...b, available: b.available + 1, reserved: Math.max(0, b.reserved - 1) }
              : b
          )
        );
        appendLedger({
          grantKind: sourceKind,
          event: "release",
          deltaAvailable: 1,
          deltaReserved: -1,
          summary: "评估 Schema 校验失败或证据引用无效：释放预占 1 轮（不扣轮数，不改进度）",
        });
        setMessages((prev) =>
          prev.map((m) =>
            m.id === draftMsgId
              ? {
                  ...m,
                  status: "failed",
                  content: "【草稿未完成】模型评估结构校验失败，服务端已退回预占额度，本次不计入进度。",
                }
              : m
          )
        );
        setActiveRequest(null);
        return;
      }

      // 有效评估：同一事务结算 reserved -> 0
      setBalances((prev) =>
        prev.map((b) =>
          b.kind === sourceKind ? { ...b, reserved: Math.max(0, b.reserved - 1) } : b
        )
      );
      appendLedger({
        grantKind: sourceKind,
        event: "settle",
        deltaAvailable: 0,
        deltaReserved: -1,
        summary: `完成结算 1 轮（${activeNodeCode}）并写入评估证据`,
      });

      let replyText = "";
      if (simulatedOutcome === "pass_step") {
        const q = (MOCK_QUESTIONS_BY_NODE[activeNodeCode] || [])[activeQuestionIndex];
        const nextTier = currentHintTier;
        settleProgressOnPass(activeNodeCode, activeQuestionIndex, nextTier);
        setNoProgressCount(0);
        replyText =
          nextTier >= 2
            ? `这一步方向对了！但因为刚才借助了 Tier ${nextTier} 提示，系统已记录提示依赖，并为你切换到了另一道独立变式题，请在不看解析下再过一次。`
            : `回答抓住了核心要点（${q?.checkType} 检查通过）。右侧进度条已更新，你可以继续下一类检验或进入已解锁节点！`;
      } else if (simulatedOutcome === "misconception_stuck") {
        setNodeProgress((prev) => ({
          ...prev,
          [activeNodeCode]: { ...prev[activeNodeCode], status: "stuck" },
        }));
        const nodeObj = SQL_CURRICULUM_NODES.find((n) => n.code === activeNodeCode);
        setMisconceptions((prev) => {
          const exists = prev.some((m) => m.nodeCode === activeNodeCode && m.mistakeKey === "core_concept_confusion");
          if (exists) return prev;
          return [
            {
              id: `misc-${Date.now()}`,
              nodeCode: activeNodeCode,
              nodeTitle: nodeObj?.title ?? activeNodeCode,
              mistakeKey: "core_concept_confusion",
              summary: `在 ${activeNodeCode} 暴露了核心概念边界误区`,
              reviewStage: 1,
              nextReviewDate: "次日（已模拟加入到期队列）",
              isDueToday: true,
              questionPrompt: (MOCK_QUESTIONS_BY_NODE[activeNodeCode] || [])[3]?.promptToStudent ?? "请独立说明该节点的关键约束。",
            },
            ...prev,
          ];
        });
        const nextNoProg = noProgressCount + 1;
        setNoProgressCount(nextNoProg);
        replyText = "这里暴露了一个常见误区（节点已标为 stuck 并记入盲区）：先别急着写最终 SQL，想一想如果输入数据出现空值或重复行，你的前提还成立吗？";
      } else {
        // need_tier2_or_tier3
        const nextNoProg = noProgressCount + 1;
        setNoProgressCount(nextNoProg);
        const targetTier = (nextNoProg >= 2 ? 2 : 1) as HintTier;
        setCurrentHintTier(targetTier);
        replyText =
          nextNoProg >= 3
            ? "连续几次在这里卡壳了（已达 Tier 2 脚手架）。如果你确实需要直接看核心解析，可以点击下方“确认查看解析（Tier 3）”，但看完需要另做一道变式题才算独立掌握。"
            : `你的思路接近了，先给你 Tier ${targetTier} 定位提示：把过滤条件和分组/连接键的执行先后顺序分开检查一下，再试着回答。`;
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === draftMsgId
            ? { ...m, status: "completed", content: replyText, hintTier: currentHintTier }
            : m
        )
      );
      setActiveRequest(null);
    }, 650);

    return { ok: true };
  };

  const recoverInFlightRequest = (resolveAsSuccess: boolean) => {
    if (!activeRequest) return;
    const { sourceKind, nodeCode } = activeRequest;
    if (resolveAsSuccess) {
      setBalances((prev) =>
        prev.map((b) =>
          b.kind === sourceKind ? { ...b, reserved: Math.max(0, b.reserved - 1) } : b
        )
      );
      appendLedger({
        grantKind: sourceKind,
        event: "settle",
        deltaAvailable: 0,
        deltaReserved: -1,
        summary: `断流恢复成功：确认请求 ${activeRequest.requestId} 已完成结算`,
      });
      settleProgressOnPass(nodeCode, activeQuestionIndex, currentHintTier);
      setMessages((prev) =>
        prev.map((m) =>
          m.status === "streaming_draft"
            ? { ...m, status: "completed", content: "【断流恢复】服务端已完成评估并确认通过本项检查！" }
            : m
        )
      );
    } else {
      setBalances((prev) =>
        prev.map((b) =>
          b.kind === sourceKind
            ? { ...b, available: b.available + 1, reserved: Math.max(0, b.reserved - 1) }
            : b
        )
      );
      appendLedger({
        grantKind: sourceKind,
        event: "expire",
        deltaAvailable: 1,
        deltaReserved: -1,
        summary: `断流恢复查询：租约过期/失败，释放预占 1 轮`,
      });
      setMessages((prev) =>
        prev.map((m) =>
          m.status === "streaming_draft"
            ? { ...m, status: "failed", content: "【已释放】服务端未产生有效评估，预占额度已退还，请重新发送。" }
            : m
        )
      );
    }
    setActiveRequest(null);
  };

  const cancelInFlightRequest = () => {
    if (!activeRequest) return;
    window.clearTimeout(replyTimer.current);
    replyTimer.current = undefined;
    const { sourceKind } = activeRequest;
    setBalances((prev) =>
      prev.map((b) =>
        b.kind === sourceKind
          ? { ...b, available: b.available + 1, reserved: Math.max(0, b.reserved - 1) }
          : b
      )
    );
    appendLedger({
      grantKind: sourceKind,
      event: "release",
      deltaAvailable: 1,
      deltaReserved: -1,
      summary: `用户取消在途请求 ${activeRequest.requestId}，释放预占 1 轮`,
    });
    setMessages((prev) =>
      prev.map((m) =>
        m.status === "streaming_draft"
          ? { ...m, status: "cancelled", content: "【已取消】请求已取消并退回预占额度。" }
          : m
      )
    );
    setActiveRequest(null);
  };

  const confirmViewTier3 = () => {
    setCurrentHintTier(3);
    setNodeProgress((prev) => {
      const cur = prev[activeNodeCode];
      if (!cur) return prev;
      return {
        ...prev,
        [activeNodeCode]: {
          ...cur,
          assistanceLevel: 3,
          needsIndependentCheck: true,
          applicationPassed: false,
          masteryScore: (cur.conceptPassed ? 30 : 0) + (cur.boundaryPassed ? 30 : 0),
        },
      };
    });
    setActiveQuestionIndex(3);
    setMessages((prev) => [
      ...prev,
      {
        id: `tier3-${Date.now()}`,
        role: "assistant",
        status: "completed",
        hintTier: 3,
        createdAt: nowTimeLabel(),
        content:
          "【Tier 3 核心解析已展示】核心逻辑已拆解给你。注意：系统已记录提示依赖（assistance_level=3, needs_independent_check=true），已为你切换至独立复测变式题，请仅在 Tier 0/1 下独立答对以清除依赖。",
      },
    ]);
  };

  const performDailyCheckin = () => {
    if (!isLoggedIn) return { ok: false, message: "请先登录后签到。" };
    if (checkedInToday) {
      return { ok: false, message: "今日已领取过 3 轮复习额度，上海时间每日仅发一次且不累计。" };
    }
    const dueCount = misconceptions.filter((m) => m.isDueToday).length;
    if (dueCount === 0) {
      return {
        ok: false,
        message: "当前无到期旧盲区：不发放 3 轮 review 额度，也不消耗你今日的签到资格。",
      };
    }
    setCheckedInToday(true);
    setBalances((prev) =>
      prev.map((b) => (b.kind === "review" ? { ...b, available: b.available + 3 } : b))
    );
    appendLedger({
      grantKind: "review",
      event: "grant",
      deltaAvailable: 3,
      deltaReserved: 0,
      summary: "每日签到成功（存在到期盲区），发放 3 轮当日有效 review 额度",
    });
    return { ok: true, message: "签到成功！已发放今日 3 轮旧盲区复习额度（24:00 失效）。" };
  };

  const submitReviewAttempt = (misconceptionId: string, pass: boolean) => {
    const revBal = balances.find((b) => b.kind === "review")?.available ?? 0;
    const trialBal = balances.find((b) => b.kind === "trial")?.available ?? 0;
    const packBal = isPackRefundFrozen ? 0 : balances.find((b) => b.kind === "pack")?.available ?? 0;

    const sourceKind: "review" | "trial" | "pack" | null =
      revBal > 0 ? "review" : trialBal > 0 ? "trial" : packBal > 0 ? "pack" : null;
    if (!sourceKind) {
      return { ok: false, message: "可用额度不足，请先签到（若未领）或前往购买算力包。" };
    }

    setBalances((prev) =>
      prev.map((b) => (b.kind === sourceKind ? { ...b, available: b.available - 1 } : b))
    );
    appendLedger({
      grantKind: sourceKind,
      event: "settle",
      deltaAvailable: -1,
      deltaReserved: 0,
      summary: `完成 1 轮盲区复习抽查（消耗 ${sourceKind}）`,
    });

    const target = misconceptions.find((m) => m.id === misconceptionId);
    if (!target) return { ok: false, message: "盲区记录不存在。" };

    if (pass) {
      const stages = [1, 3, 7, 14];
      const idx = stages.indexOf(target.reviewStage);
      const nextStage = idx >= 0 && idx < stages.length - 1 ? stages[idx + 1] : 14;
      setMisconceptions((prev) =>
        prev.map((m) =>
          m.id === misconceptionId
            ? { ...m, reviewStage: nextStage, isDueToday: false, nextReviewDate: `${nextStage} 天后` }
            : m
        )
      );
      return { ok: true, message: `复习通过！下一次复习已按规则延后至 ${nextStage} 天后。` };
    }

    // 复习失败：回到次日、当前节点 mastery 证据失效回 learning，已解锁后继节点不强制重锁
    setMisconceptions((prev) =>
      prev.map((m) =>
        m.id === misconceptionId
          ? { ...m, reviewStage: 1, isDueToday: false, nextReviewDate: "次日" }
          : m
      )
    );
    setNodeProgress((prev) => {
      const cur = prev[target.nodeCode];
      if (!cur) return prev;
      return {
        ...prev,
        [target.nodeCode]: {
          ...cur,
          status: "learning",
          applicationPassed: false,
          masteryScore: (cur.conceptPassed ? 30 : 0) + (cur.boundaryPassed ? 30 : 0),
          nextReviewAt: "次日",
        },
      };
    });
    return {
      ok: true,
      message: `复习未通过：${target.nodeCode} 已退回 learning 且下次复习重置为次日（已解锁后继节点保持可用）。`,
    };
  };

  const toggleSampleDueMisconception = () => {
    setMisconceptions((prev) => {
      if (prev.length > 0) return [];
      return [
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
      ];
    });
  };

  const redeemCodeMock = (rawCode: string, clientRequestId: string) => {
    if (!isLoggedIn) {
      return { ok: false, status: 401, message: "401 未登录：请先登录账号再兑换。" };
    }
    const code = rawCode.trim().toUpperCase();
    if (redeemedCodeKeys[clientRequestId]) {
      return {
        ok: true,
        status: 200,
        message: `幂等重试返回原成功结果：兑换码 ${redeemedCodeKeys[clientRequestId]} 已到账 300 轮基础算力包，未重复发额。`,
      };
    }
    if (code === "MATU-PRO-BLOCKED") {
      return {
        ok: false,
        status: 403,
        message: "403 契约拦截：MVP v0.1 暂未开放 Pro 订阅，接口拒绝兑换未售商品。",
      };
    }
    if (code === "MATU-USED-9999" || Object.values(redeemedCodeKeys).includes(code)) {
      return { ok: false, status: 409, message: "409 兑换失败：该兑换码已被核销或已失效。" };
    }
    if (code !== "MATU-PACK-300A") {
      return { ok: false, status: 404, message: "404 无效兑换码：请检查后重试（示例可用码：MATU-PACK-300A）。" };
    }

    setRedeemedCodeKeys((prev) => ({ ...prev, [clientRequestId]: code }));
    setBalances((prev) =>
      prev.map((b) => (b.kind === "pack" ? { ...b, available: b.available + 300 } : b))
    );
    appendLedger({
      grantKind: "pack",
      event: "grant",
      deltaAvailable: 300,
      deltaReserved: 0,
      summary: `核销兑换码（哈希校验通过），发放 ¥9.9 / 300 轮算力包`,
    });
    return { ok: true, status: 200, message: "兑换成功！已到账 300 轮基础模型算力包（不设到期日）。" };
  };

  const togglePackRefundFrozen = () => {
    setIsPackRefundFrozen((v) => !v);
  };

  const updateLearnerBg = (bg: LearnerBackground) => {
    setLearnerBg(bg);
  };

  const resetAllMock = () => {
    window.clearTimeout(replyTimer.current);
    replyTimer.current = undefined;
    setSimulatedChatOutcome("pass_step");
    setIsLoggedIn(true);
    setHasClaimedTrial(true);
    setBalances(createInitialBalances());
    setNodeProgress(createInitialProgress());
    setActiveNodeCode("SQL01");
    setActiveQuestionIndex(0);
    setCurrentHintTier(0);
    setNoProgressCount(0);
    setActiveRequest(null);
    setMisconceptions([]);
    setCheckedInToday(false);
    setIsPackRefundFrozen(false);
    setRedeemedCodeKeys({});
    setMessages([
      {
        id: "msg-reset",
        role: "assistant",
        content: "先选一个你认为合适的字段。假如两名学生用了同一个值，还能靠这个字段找到其中一人吗？",
        status: "completed",
        hintTier: 0,
        createdAt: nowTimeLabel(),
      },
    ]);
    setLedger([
      {
        id: "led-reset",
        createdAt: `今天 ${nowTimeLabel()}`,
        grantKind: "trial",
        event: "grant",
        deltaAvailable: 50,
        deltaReserved: 0,
        summary: "重置为初始态：一次性 50 轮体验额度",
      },
    ]);
  };

  return (
    <MockContext.Provider
      value={{
        isLoggedIn,
        email,
        hasClaimedTrial,
        balances,
        ledger,
        nodeProgress,
        activeNodeCode,
        activeQuestionIndex,
        currentHintTier,
        noProgressCount,
        messages,
        activeRequest,
        simulatedChatOutcome,
        misconceptions,
        checkedInToday,
        isPackRefundFrozen,
        learnerBg,
        setLoggedIn,
        verifyEmailGrantOnce,
        selectNode,
        setActiveQuestionIndex,
        setSimulatedChatOutcome,
        sendLearnMessage,
        recoverInFlightRequest,
        cancelInFlightRequest,
        confirmViewTier3,
        performDailyCheckin,
        submitReviewAttempt,
        toggleSampleDueMisconception,
        redeemCodeMock,
        togglePackRefundFrozen,
        updateLearnerBg,
        resetAllMock,
      }}
    >
      {children}
    </MockContext.Provider>
  );
}

export function useMockState() {
  const ctx = useContext(MockContext);
  if (!ctx) throw new Error("useMockState must be used inside MockStateProvider");
  return ctx;
}
