import type { PublicSqlCurriculum } from "../curriculum-server";
import { apiUrl } from "../api-url.ts";
import {
  advanceReviewSchedule,
  allocateQuotaSource,
  applyLearnPass,
  applyTier3Confirm,
  createGuestBalances,
  createInitialNodeProgress,
  evaluateRedeemCode,
  findIndependentVariantIndex,
  GUEST_DEFAULT_TRIAL_TURNS,
  willPassMasterNode,
} from "../domain-logic.ts";
import type {
  ChatMessageItem,
  HintTier,
  LearnerBackground,
  LedgerEntry,
  MisconceptionItem,
  MockChatOutcome,
  UserLlmProvider,
} from "../types";
import type {
  MatuClientAdapter,
  MatuStoreSnapshot,
  ReviewVerdict,
  RoadmapApplyPayload,
  SendLearnMessageOptions,
  SendLearnMessageResult,
  SubmitReviewResult,
} from "./client-adapter";

const STORAGE_KEY = "matu-competition-store-v1";

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString("zh-CN", { hour12: false });
}

interface ParsedSseEvent {
  event: string;
  data: Record<string, unknown>;
}

function parseSseBlock(block: string): ParsedSseEvent | null {
  let eventName = "message";
  const dataLines: string[] = [];
  for (const rawLine of block.split(/\r?\n/)) {
    if (!rawLine || rawLine.startsWith(":")) continue;
    if (rawLine.startsWith("event:")) {
      eventName = rawLine.slice(6).trim();
    } else if (rawLine.startsWith("data:")) {
      dataLines.push(rawLine.slice(5).trim());
    }
  }
  if (dataLines.length === 0) return null;
  try {
    const parsed = JSON.parse(dataLines.join("\n"));
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return { event: eventName, data: parsed as Record<string, unknown> };
    }
    return null;
  } catch {
    return null;
  }
}

function createInitialSnapshot(curriculum: PublicSqlCurriculum): MatuStoreSnapshot {
  const firstNodeCode = curriculum.nodes[0]?.code ?? "SQL01";
  const firstQuestion = curriculum.questionsByNode[firstNodeCode]?.[0];

  return {
    auth: {
      isLoggedIn: true,
      email: "guest@matu.study",
      hasClaimedTrial: true,
      learnerBg: {
        roleTag: "在校学生",
        goalNote: "通过 3 题摸底定制专属计算机学习路线",
      },
    },
    wallet: {
      balances: createGuestBalances(GUEST_DEFAULT_TRIAL_TURNS),
      ledger: [
        {
          id: "led-init",
          createdAt: "本次访问",
          grantKind: "trial",
          event: "grant",
          deltaAvailable: GUEST_DEFAULT_TRIAL_TURNS,
          deltaReserved: 0,
          summary: `免登录访客直达：赠送 ${GUEST_DEFAULT_TRIAL_TURNS} 轮免费苏格拉底 AI 体验额度`,
        },
      ],
      isPackRefundFrozen: false,
      redeemedCodeKeys: {},
    },
    learn: {
      hasCompletedOnboarding: false,
      selectedDomainId: null,
      selectedDomainTitle: curriculum.track.title,
      sandboxMode: "sql",
      sandboxLanguage: "sql",
      diagnosisSummary: "",
      track: curriculum.track,
      nodes: curriculum.nodes,
      questionsByNode: curriculum.questionsByNode,
      starterCodeByNode: {},
      nodeProgress: createInitialNodeProgress(curriculum.nodes),
      activeNodeCode: firstNodeCode,
      activeQuestionIndex: 0,
      currentHintTier: 0,
      noProgressCount: 0,
      messages: [
        {
          id: "msg-welcome",
          role: "assistant",
          content: "先写下你的判断，再用题目中的一个具体细节说明理由。",
          status: "completed",
          hintTier: 0,
          questionId: firstQuestion?.questionId,
          checkType: firstQuestion?.checkType,
          createdAt: "准备就绪",
        },
      ],
      activeRequest: null,
      lastApiError: null,
      guestTurnsUsed: 0,
      guestMaxTurns: GUEST_DEFAULT_TRIAL_TURNS,
      guestQuotaToken: null,
      hasUserApiKey: false,
      userProvider: "dashscope",
    },
    review: {
      misconceptions: [],
      activeReview: null,
    },
    demo: {
      simulatedChatOutcome: "pass_step",
    },
  };
}

export function createMatuMockStore(curriculum: PublicSqlCurriculum) {
  const serverSnapshot = createInitialSnapshot(curriculum);
  let state: MatuStoreSnapshot = createInitialSnapshot(curriculum);
  let loadedFromStorage = false;
  // In-memory ONLY BYOK key — NEVER persisted to sessionStorage or serialized to snapshots
  let memoryUserApiKey = "";
  // 按节点分桶缓存对话历史，切去查看其他节点再切回时不丢失当前节点追问上下文
  const messagesByNode = new Map<string, ChatMessageItem[]>();
  let inFlightAbortController: AbortController | null = null;
  let reviewInFlightAbortController: AbortController | null = null;
  let activeReviewSourceKind: ReturnType<typeof allocateQuotaSource> = null;
  const listeners = new Set<() => void>();

  const abortInFlight = () => {
    if (inFlightAbortController) {
      inFlightAbortController.abort();
      inFlightAbortController = null;
    }
    if (reviewInFlightAbortController) {
      reviewInFlightAbortController.abort();
      reviewInFlightAbortController = null;
    }
    activeReviewSourceKind = null;
  };

  const persist = () => {
    if (typeof window === "undefined") return;
    try {
      // Never persist transient activeRequest or any secret key
      const snapshotToSave: MatuStoreSnapshot = {
        ...state,
        learn: {
          ...state.learn,
          activeRequest: null,
          hasUserApiKey: false,
          activeModel: undefined,
        },
        review: { ...state.review, activeReview: null },
      };
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(snapshotToSave));
    } catch {
      /* 隐私模式写入失败时静默忽略 */
    }
  };

  const ensureLoaded = () => {
    if (loadedFromStorage || typeof window === "undefined") return;
    loadedFromStorage = true;
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<MatuStoreSnapshot>;

      // Release any dangling reserved turns if browser was refreshed mid-stream
      const restoredBalances = saved.wallet?.balances
        ? saved.wallet.balances.map((b) =>
            b.reserved > 0
              ? { ...b, available: b.available + b.reserved, reserved: 0 }
              : b
          )
        : state.wallet.balances;

      const restoredNodes =
        Array.isArray(saved.learn?.nodes) && saved.learn.nodes.length > 0
          ? saved.learn.nodes
          : state.learn.nodes;

      state = {
        auth: saved.auth ? { ...state.auth, ...saved.auth } : state.auth,
        wallet: saved.wallet
          ? { ...state.wallet, ...saved.wallet, balances: restoredBalances }
          : state.wallet,
        learn: saved.learn
          ? {
              ...state.learn,
              ...saved.learn,
              nodes: restoredNodes,
              activeRequest: null,
              hasUserApiKey: memoryUserApiKey.length > 0,
            }
          : state.learn,
        review: saved.review
          ? { ...state.review, ...saved.review, activeReview: null }
          : state.review,
        demo: saved.demo ? { ...state.demo, ...saved.demo } : state.demo,
      };
    } catch {
      /* 损坏快照忽略 */
    }
  };

  const commit = (updater: (prev: MatuStoreSnapshot) => MatuStoreSnapshot) => {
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

  const getServerSnapshot = () => serverSnapshot;

  const prependLedger = (
    ledger: LedgerEntry[],
    entry: Omit<LedgerEntry, "id" | "createdAt">
  ): LedgerEntry[] => [
    { ...entry, id: makeId("led"), createdAt: `今天 ${nowTimeLabel()}` },
    ...ledger,
  ];

  const releaseLocalReservation = (
    sourceKind: "trial" | "pack" | "review" | null,
    draftMsgId: string,
    failedText: string,
    summary: string,
    apiError?: { code?: number; errorCode?: string; message: string },
    serverRemainingTurns?: number
  ) => {
    commit((prev) => ({
      ...prev,
      wallet: sourceKind
        ? {
            ...prev.wallet,
            balances: prev.wallet.balances.map((b) => {
              if (b.kind !== sourceKind) return b;
              const nextAvail =
                sourceKind === "trial" && typeof serverRemainingTurns === "number"
                  ? serverRemainingTurns
                  : b.available + 1;
              return {
                ...b,
                available: Math.max(0, nextAvail),
                reserved: Math.max(0, b.reserved - 1),
              };
            }),
            ledger: prependLedger(prev.wallet.ledger, {
              grantKind: sourceKind,
              event: "release",
              deltaAvailable: 1,
              deltaReserved: -1,
              summary,
            }),
          }
        : prev.wallet,
      learn: {
        ...prev.learn,
        messages: prev.learn.messages.map((m) =>
          m.id === draftMsgId ? { ...m, status: "failed", content: failedText } : m
        ),
        activeRequest: null,
        lastApiError: apiError ?? prev.learn.lastApiError,
        guestTurnsUsed:
          typeof serverRemainingTurns === "number"
            ? Math.max(0, prev.learn.guestMaxTurns - serverRemainingTurns)
            : prev.learn.guestTurnsUsed,
      },
    }));
  };

  const adapter: MatuClientAdapter = {
    auth: {
      setLoggedIn: (loggedIn: boolean, nextEmail?: string) => {
        commit((prev) => ({
          ...prev,
          auth: {
            ...prev.auth,
            isLoggedIn: loggedIn,
            email: nextEmail ?? prev.auth.email,
          },
        }));
      },

      verifyEmailGrantOnce: (emailInput: string) => {
        ensureLoaded();
        if (state.auth.hasClaimedTrial) {
          commit((prev) => ({
            ...prev,
            auth: { ...prev.auth, isLoggedIn: true, email: emailInput },
          }));
          return {
            granted: false,
            message: "当前访客已具备体验额度，本次不重复发放。",
          };
        }
        commit((prev) => ({
          ...prev,
          auth: {
            ...prev.auth,
            isLoggedIn: true,
            email: emailInput,
            hasClaimedTrial: true,
          },
          wallet: {
            ...prev.wallet,
            balances: prev.wallet.balances.map((b) =>
              b.kind === "trial"
                ? { ...b, available: b.available + GUEST_DEFAULT_TRIAL_TURNS }
                : b
            ),
            ledger: prependLedger(prev.wallet.ledger, {
              grantKind: "trial",
              event: "grant",
              deltaAvailable: GUEST_DEFAULT_TRIAL_TURNS,
              deltaReserved: 0,
              summary: `发放 ${GUEST_DEFAULT_TRIAL_TURNS} 轮免费体验额度`,
            }),
          },
        }));
        return {
          granted: true,
          message: `验证通过！已发放 ${GUEST_DEFAULT_TRIAL_TURNS} 轮免费体验额度。`,
        };
      },

      updateLearnerBg: (bg: LearnerBackground) => {
        commit((prev) => ({
          ...prev,
          auth: { ...prev.auth, learnerBg: bg },
        }));
      },
    },

    wallet: {
      redeemCode: (rawCode: string, clientRequestId: string) => {
        ensureLoaded();
        const evaluation = evaluateRedeemCode({
          isLoggedIn: state.auth.isLoggedIn,
          rawCode,
          clientRequestId,
          redeemedCodeKeys: state.wallet.redeemedCodeKeys,
        });
        if (!evaluation.ok || !evaluation.redeemedCode) {
          return { ok: evaluation.ok, status: evaluation.status, message: evaluation.message };
        }

        const redeemedCode = evaluation.redeemedCode;
        commit((prev) => ({
          ...prev,
          wallet: {
            ...prev.wallet,
            redeemedCodeKeys: { ...prev.wallet.redeemedCodeKeys, [clientRequestId]: redeemedCode },
            balances: prev.wallet.balances.map((b) =>
              b.kind === "pack" ? { ...b, available: b.available + 300 } : b
            ),
            ledger: prependLedger(prev.wallet.ledger, {
              grantKind: "pack",
              event: "grant",
              deltaAvailable: 300,
              deltaReserved: 0,
              summary: "核销兑换码（哈希校验通过），发放 ¥9.9 / 300 轮算力包",
            }),
          },
        }));
        return { ok: true, status: 200, message: evaluation.message };
      },
    },

    learn: {
      selectNode: (code: string) => {
        ensureLoaded();
        if (state.learn.activeRequest) {
          return { ok: false, error: "请先等待当前回复完成，或取消请求后再切换节点。" };
        }
        const progress = state.learn.nodeProgress[code];
        if (!progress || progress.status === "locked") {
          return {
            ok: false,
            error: "这一关需要先掌握前置知识点才能解锁，你可以先回到当前学习中的节点继续闯关。",
          };
        }
        const questions = state.learn.questionsByNode[code] ?? [];
        const nextQIdx = !progress.conceptPassed
          ? 0
          : !progress.boundaryPassed
            ? Math.min(1, Math.max(0, questions.length - 1))
            : progress.needsIndependentCheck
              ? findIndependentVariantIndex(questions, -1, progress.lastAssistedQuestionId)
              : 0;
        const nextQuestion = questions[nextQIdx] ?? questions[0];

        commit((prev) => {
          messagesByNode.set(prev.learn.activeNodeCode, prev.learn.messages);
          const restoredMessages = messagesByNode.get(code);
          return {
            ...prev,
            learn: {
              ...prev.learn,
              activeNodeCode: code,
              activeQuestionIndex: nextQIdx,
              currentHintTier: 0,
              noProgressCount: 0,
              lastApiError: null,
              messages:
                restoredMessages && restoredMessages.length > 0
                  ? restoredMessages
                  : [
                      {
                        id: makeId("msg-switch"),
                        role: "assistant",
                        content: `已切换到节点 **${code}**。先写下你的判断，并用题目中的关键边界说明理由；你也可以直接在代码台先实验再发给我。`,
                        status: "completed",
                        hintTier: 0,
                        questionId: nextQuestion?.questionId,
                        checkType: nextQuestion?.checkType,
                        createdAt: nowTimeLabel(),
                      },
                    ],
            },
          };
        });
        return { ok: true };
      },

      setActiveQuestionIndex: (idx: number) => {
        commit((prev) => ({
          ...prev,
          learn: { ...prev.learn, activeQuestionIndex: idx, lastApiError: null },
        }));
      },

      applyCustomRoadmap: (payload: RoadmapApplyPayload) => {
        abortInFlight();
        messagesByNode.clear();
        const startCode =
          payload.nodes.find((n) => n.code === payload.recommendedStartNodeCode)?.code ??
          payload.nodes[0]?.code ??
          "SQL01";
        const startNode = payload.nodes.find((n) => n.code === startCode);
        const startQuestion = payload.questionsByNode[startCode]?.[0];

        commit((prev) => ({
          ...prev,
          learn: {
            ...prev.learn,
            hasCompletedOnboarding: true,
            selectedDomainId: payload.domainId,
            selectedDomainTitle: payload.domainTitle,
            diagnosisSummary: payload.diagnosisSummary,
            sandboxMode: payload.sandboxMode,
            sandboxLanguage: payload.sandboxLanguage,
            track: payload.track,
            nodes: payload.nodes,
            nodeProgress: payload.nodeProgress,
            questionsByNode: payload.questionsByNode,
            starterCodeByNode: payload.starterCodeByNode,
            activeNodeCode: startCode,
            activeQuestionIndex: 0,
            currentHintTier: 0,
            noProgressCount: 0,
            activeRequest: null,
            lastApiError: null,
            messages: [
              {
                id: makeId("msg-intro"),
                role: "assistant",
                content: `专属路线「**${payload.track.title}**」已生成！${payload.diagnosisSummary}\n\n我们从 **${startCode} ${startNode?.title ?? ""}** 开始：先读上方当前问题，写出你的第一直觉与判断理由，我会根据你的思路逐层追问，不直接剧透答案。`,
                status: "completed",
                hintTier: 0,
                questionId: startQuestion?.questionId,
                checkType: startQuestion?.checkType,
                createdAt: nowTimeLabel(),
              },
            ],
          },
        }));
      },

      resetRoadmap: () => {
        abortInFlight();
        messagesByNode.clear();
        commit((prev) => ({
          ...prev,
          learn: {
            ...prev.learn,
            hasCompletedOnboarding: false,
            activeRequest: null,
            lastApiError: null,
          },
        }));
      },

      setUserApiKey: (apiKey: string, provider: UserLlmProvider = "dashscope") => {
        memoryUserApiKey = apiKey.trim();
        commit((prev) => ({
          ...prev,
          learn: {
            ...prev.learn,
            hasUserApiKey: memoryUserApiKey.length > 0,
            userProvider: provider,
            lastApiError: memoryUserApiKey.length > 0 ? null : prev.learn.lastApiError,
          },
        }));
      },

      clearUserApiKey: () => {
        memoryUserApiKey = "";
        commit((prev) => ({
          ...prev,
          learn: {
            ...prev.learn,
            hasUserApiKey: false,
          },
        }));
      },

      getUserApiKeyConfig: () => ({
        userApiKey: memoryUserApiKey || undefined,
        userProvider: state.learn.userProvider,
      }),

      clearLastApiError: () => {
        commit((prev) => ({
          ...prev,
          learn: { ...prev.learn, lastApiError: null },
        }));
      },

      sendLearnMessage: async (
        content: string,
        options: SendLearnMessageOptions = {}
      ): Promise<SendLearnMessageResult> => {
        ensureLoaded();
        const trimmed = content.trim();
        if (!trimmed) {
          return { ok: false, code: 422, message: "请输入你的思路或代码结论后再发送。" };
        }
        if (trimmed.length > 4000) {
          return { ok: false, code: 422, message: "单次回答最多 4000 字符。" };
        }

        const targetNodeCode = state.learn.activeNodeCode;
        const curNodeProgress = state.learn.nodeProgress[targetNodeCode];
        if (!curNodeProgress || curNodeProgress.status === "locked") {
          return { ok: false, code: 403, message: "请先独立掌握前置节点，再解锁此节点。" };
        }
        if (
          state.learn.activeRequest &&
          (state.learn.activeRequest.status === "pending" ||
            state.learn.activeRequest.status === "running")
        ) {
          return { ok: false, code: 409, message: "当前已有导师回复正在生成，请稍候或取消后再发送。" };
        }

        const usingUserApiKey = memoryUserApiKey.length > 0;
        const sourceKind = usingUserApiKey
          ? null
          : allocateQuotaSource(state.wallet.balances, "learn", state.wallet.isPackRefundFrozen);

        if (!usingUserApiKey && (!sourceKind || sourceKind === "review")) {
          const notice = {
            code: 402,
            errorCode: "GUEST_QUOTA_EXCEEDED",
            message: `未登录访客免费体验额度（${state.learn.guestMaxTurns} 轮）已用完。可展开下方「自备 API Key（仅存内存）」继续体验。`,
          };
          commit((prev) => ({
            ...prev,
            learn: { ...prev.learn, lastApiError: notice },
          }));
          return { ok: false, ...notice };
        }

        const questions = state.learn.questionsByNode[targetNodeCode] ?? [];
        const targetQuestionIndex =
          typeof options.questionIndexOverride === "number"
            ? options.questionIndexOverride
            : state.learn.activeQuestionIndex;
        const targetQuestion = questions[targetQuestionIndex] ?? questions[0];
        const targetNode = state.learn.nodes.find((n) => n.code === targetNodeCode);
        if (!targetQuestion || !targetNode) {
          return { ok: false, code: 400, message: "当前节点缺少有效题目，请重新定制路线。" };
        }

        const requestHintTier = options.tier3Confirmed ? 3 : state.learn.currentHintTier;
        const reqId = makeId("req");
        const clientReqId = makeId("cli");
        const userMsgId = makeId("u");
        const draftMsgId = makeId("a");
        const resolvedSourceKind = sourceKind;

        // Collect recent history for context before appending current user message
        const recentHistory = state.learn.messages
          .filter((m) => (m.role === "user" || m.role === "assistant") && m.status === "completed")
          .slice(-6)
          .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));

        const usedTurnsSnapshot = state.learn.guestTurnsUsed;
        const guestTokenSnapshot = state.learn.guestQuotaToken;
        const noProgressSnapshot = state.learn.noProgressCount;
        const domainTitleSnapshot = state.learn.selectedDomainTitle || state.learn.track.title;

        // Optimistically reserve 1 turn (unless BYOK) and append user + streaming draft messages
        commit((prev) => ({
          ...prev,
          wallet: resolvedSourceKind
            ? {
                ...prev.wallet,
                balances: prev.wallet.balances.map((b) =>
                  b.kind === resolvedSourceKind
                    ? { ...b, available: Math.max(0, b.available - 1), reserved: b.reserved + 1 }
                    : b
                ),
                ledger: prependLedger(prev.wallet.ledger, {
                  grantKind: resolvedSourceKind,
                  event: "reserve",
                  deltaAvailable: -1,
                  deltaReserved: 1,
                  summary: `预占 1 轮（${targetNodeCode}），等待服务端评估与流式追问`,
                }),
              }
            : prev.wallet,
          learn: {
            ...prev.learn,
            lastApiError: null,
            messages: [
              ...prev.learn.messages,
              {
                id: userMsgId,
                role: "user",
                content: trimmed,
                status: "completed",
                questionId: targetQuestion.questionId,
                checkType: targetQuestion.checkType,
                createdAt: nowTimeLabel(),
              },
              {
                id: draftMsgId,
                role: "assistant",
                content: "正在评估思路并组织苏格拉底追问...",
                status: "streaming_draft",
                hintTier: requestHintTier,
                questionId: targetQuestion.questionId,
                checkType: targetQuestion.checkType,
                createdAt: nowTimeLabel(),
              },
            ],
            activeRequest: {
              requestId: reqId,
              clientRequestId: clientReqId,
              nodeCode: targetNodeCode,
              questionId: targetQuestion.questionId,
              questionIndex: targetQuestionIndex,
              hintTier: requestHintTier,
              status: "running",
              sourceKind: resolvedSourceKind ?? "trial",
              draftText: "",
            },
          },
        }));

        const controller = new AbortController();
        inFlightAbortController = controller;

        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (guestTokenSnapshot) {
          headers["x-matu-guest-token"] = guestTokenSnapshot;
        }

        const requestPayload = {
          clientRequestId: clientReqId,
          mode: "learn" as const,
          nodeCode: targetNodeCode,
          questionId: targetQuestion.questionId,
          message: trimmed,
          history: recentHistory,
          noProgressCount: noProgressSnapshot,
          tier3Confirmed: Boolean(options.tier3Confirmed),
          usedTurns: usedTurnsSnapshot,
          nodeContext: {
            domainTitle: domainTitleSnapshot,
            nodeTitle: targetNode.title,
            coreObjectives: targetNode.coreObjectives,
            dialectNotes: targetNode.dialectNotes,
            checkType: targetQuestion.checkType,
            promptToStudent: targetQuestion.promptToStudent,
            completesNodeOnPass: willPassMasterNode(
              state.learn.nodes,
              state.learn.questionsByNode,
              state.learn.nodeProgress,
              targetNodeCode,
              targetQuestionIndex
            ),
          },
          codeContext: options.codeContext,
          userApiKey: usingUserApiKey ? memoryUserApiKey : undefined,
          userProvider: usingUserApiKey ? state.learn.userProvider : undefined,
        };

        try {
          const response = await fetch(apiUrl("/api/chat"), {
            method: "POST",
            headers,
            body: JSON.stringify(requestPayload),
            signal: controller.signal,
          });

          if (!response.ok) {
            type ChatErrorBody = {
              error?: {
                code?: string;
                message?: string;
                remainingGuestTurns?: number;
              };
            };
            let errBody: ChatErrorBody | null = null;
            try {
              errBody = (await response.json()) as ChatErrorBody;
            } catch {
              errBody = null;
            }
            const errMsg =
              errBody?.error?.message ??
              (response.status === 402
                ? "免费体验额度已用完，可填入自备 API Key 继续体验。"
                : response.status === 429
                  ? "请求过于频繁或达到今日网络上限，请稍后再试或填入自备 API Key。"
                  : "导师服务暂时不可用，本次额度已释放，请重试。");
            const apiError = {
              code: response.status,
              errorCode: errBody?.error?.code,
              message: errMsg,
            };

            releaseLocalReservation(
              resolvedSourceKind,
              draftMsgId,
              `【未完成】${errMsg}`,
              `请求被拒绝（HTTP ${response.status}）：释放预占 1 轮`,
              apiError,
              errBody?.error?.remainingGuestTurns
            );
            return { ok: false, ...apiError };
          }

          if (!response.body) {
            const apiError = {
              code: 502,
              errorCode: "EMPTY_STREAM",
              message: "服务端未返回流式响应，本次额度已释放，请重试。",
            };
            releaseLocalReservation(
              resolvedSourceKind,
              draftMsgId,
              `【未完成】${apiError.message}`,
              "流式通道为空：释放预占 1 轮",
              apiError
            );
            return { ok: false, ...apiError };
          }

          const reader = response.body.getReader();
          const decoder = new TextDecoder("utf-8");
          let buffer = "";
          let accumulatedReply = "";
          let terminalHandled = false;
          let finalResult: SendLearnMessageResult = { ok: true };

          const handleSseEvent = (evt: ParsedSseEvent) => {
            if (evt.event === "request") {
              const serverReqId =
                typeof evt.data.requestId === "string" ? evt.data.requestId : reqId;
              commit((prev) => ({
                ...prev,
                learn: {
                  ...prev.learn,
                  activeModel:
                    typeof evt.data.model === "string" && evt.data.model.trim()
                      ? evt.data.model.trim()
                      : prev.learn.activeModel,
                  activeRequest: prev.learn.activeRequest
                    ? { ...prev.learn.activeRequest, requestId: serverReqId }
                    : null,
                },
              }));
              return;
            }

            if (evt.event === "fragment") {
              const delta = typeof evt.data.delta === "string" ? evt.data.delta : "";
              if (!delta) return;
              accumulatedReply += delta;
              const currentText = accumulatedReply;
              commit((prev) => ({
                ...prev,
                learn: {
                  ...prev.learn,
                  messages: prev.learn.messages.map((m) =>
                    m.id === draftMsgId ? { ...m, content: currentText } : m
                  ),
                  activeRequest: prev.learn.activeRequest
                    ? { ...prev.learn.activeRequest, draftText: currentText }
                    : null,
                },
              }));
              return;
            }

            if (evt.event === "completed") {
              terminalHandled = true;
              const assessment = evt.data.assessment as
                | {
                    result?: "pass" | "fail" | "insufficient";
                    misconception_keys?: string[];
                    rationale?: string;
                  }
                | undefined;
              const verdict = assessment?.result ?? "insufficient";
              const effectiveHintTier = (
                typeof evt.data.effectiveHintTier === "number"
                  ? evt.data.effectiveHintTier
                  : requestHintTier
              ) as HintTier;
              const replyText =
                typeof evt.data.reply === "string" && evt.data.reply.trim()
                  ? evt.data.reply.trim()
                  : accumulatedReply.trim();
              const misconceptions = Array.isArray(evt.data.misconceptions)
                ? (evt.data.misconceptions as Array<{ key: string; summary: string }>)
                : [];
              const remainingGuestTurns =
                typeof evt.data.remainingGuestTurns === "number"
                  ? evt.data.remainingGuestTurns
                  : undefined;
              const guestMaxTurns =
                typeof evt.data.guestMaxTurns === "number"
                  ? evt.data.guestMaxTurns
                  : state.learn.guestMaxTurns;
              const nextQuotaToken =
                typeof evt.data.guestQuotaToken === "string" ? evt.data.guestQuotaToken : null;
              const completedModel =
                typeof evt.data.model === "string" && evt.data.model.trim()
                  ? evt.data.model.trim()
                  : undefined;

              commit((prev) => {
                let nextNodeProgress = prev.learn.nodeProgress;
                let nextQuestionIndex = prev.learn.activeQuestionIndex;
                let nextHintTier: HintTier = effectiveHintTier;
                let nextNoProg = prev.learn.noProgressCount;
                let nextReview = prev.review;

                if (options.tier3Confirmed) {
                  // Tier 3 explanation viewed: keep independence requirement and variant index already set
                  nextNoProg = 0;
                  nextHintTier = 3;
                } else if (verdict === "pass") {
                  const passed = applyLearnPass(
                    prev.learn.nodes,
                    prev.learn.questionsByNode,
                    prev.learn.nodeProgress,
                    targetNodeCode,
                    targetQuestionIndex,
                    effectiveHintTier
                  );
                  nextNodeProgress = passed.nextProgress;
                  if (passed.switchQuestionIdx !== undefined) {
                    nextQuestionIndex = passed.switchQuestionIdx;
                  }
                  nextNoProg = 0;
                  nextHintTier = 0;
                } else {
                  nextNoProg = prev.learn.noProgressCount + 1;
                  nextHintTier = effectiveHintTier;

                  if (misconceptions.length > 0) {
                    const existingNodeProg = prev.learn.nodeProgress[targetNodeCode];
                    if (existingNodeProg && existingNodeProg.status !== "mastered") {
                      nextNodeProgress = {
                        ...prev.learn.nodeProgress,
                        [targetNodeCode]: { ...existingNodeProg, status: "stuck" },
                      };
                    }

                    const variantIdx = findIndependentVariantIndex(questions, targetQuestionIndex);
                    const nextMiscList = [...prev.review.misconceptions];
                    const usedPrompts = new Set(nextMiscList.map((m) => m.questionPrompt));
                    const candidatePrompts: string[] = [];
                    if (questions.length > 0) {
                      for (let offset = 0; offset < questions.length; offset++) {
                        const q = questions[(variantIdx + offset) % questions.length];
                        if (q?.promptToStudent && !candidatePrompts.includes(q.promptToStudent)) {
                          candidatePrompts.push(q.promptToStudent);
                        }
                      }
                    }

                    let assignedOffset = 0;
                    for (const item of misconceptions) {
                      const exists = nextMiscList.some(
                        (m) => m.nodeCode === targetNodeCode && m.mistakeKey === item.key
                      );
                      if (!exists) {
                        const unusedPrompt = candidatePrompts.find((p) => !usedPrompts.has(p));
                        const basePrompt =
                          unusedPrompt ??
                          candidatePrompts[assignedOffset % Math.max(1, candidatePrompts.length)] ??
                          targetQuestion.promptToStudent;
                        const assignedPrompt =
                          unusedPrompt || !usedPrompts.has(basePrompt)
                            ? basePrompt
                            : `【针对误区「${item.summary}」的专项复查】${basePrompt}`;
                        usedPrompts.add(assignedPrompt);
                        assignedOffset += 1;

                        nextMiscList.unshift({
                          id: makeId("misc"),
                          nodeCode: targetNodeCode,
                          nodeTitle: targetNode.title,
                          mistakeKey: item.key,
                          summary: item.summary,
                          reviewStage: 1,
                          nextReviewDate: "今日到期",
                          isDueToday: true,
                          questionPrompt: assignedPrompt,
                        });
                      }
                    }
                    nextReview = { ...prev.review, misconceptions: nextMiscList };
                  }
                }

                const nextWallet = resolvedSourceKind
                  ? {
                      ...prev.wallet,
                      balances: prev.wallet.balances.map((b) => {
                        if (b.kind !== resolvedSourceKind) return b;
                        const syncedAvailable =
                          resolvedSourceKind === "trial" && typeof remainingGuestTurns === "number"
                            ? Math.max(0, remainingGuestTurns)
                            : b.available;
                        return {
                          ...b,
                          available: syncedAvailable,
                          reserved: Math.max(0, b.reserved - 1),
                        };
                      }),
                      ledger: prependLedger(prev.wallet.ledger, {
                        grantKind: resolvedSourceKind,
                        event: "settle",
                        deltaAvailable: 0,
                        deltaReserved: -1,
                        summary: `完成结算 1 轮（${targetNodeCode} · ${verdict.toUpperCase()}）`,
                      }),
                    }
                  : prev.wallet;

                return {
                  ...prev,
                  wallet: nextWallet,
                  review: nextReview,
                  learn: {
                    ...prev.learn,
                    nodeProgress: nextNodeProgress,
                    activeQuestionIndex: nextQuestionIndex,
                    currentHintTier: nextHintTier,
                    noProgressCount: nextNoProg,
                    guestMaxTurns,
                    guestTurnsUsed:
                      typeof remainingGuestTurns === "number" && !usingUserApiKey
                        ? Math.max(0, guestMaxTurns - remainingGuestTurns)
                        : prev.learn.guestTurnsUsed,
                    guestQuotaToken: nextQuotaToken ?? prev.learn.guestQuotaToken,
                    activeModel: completedModel ?? prev.learn.activeModel,
                    messages: prev.learn.messages.map((m) =>
                      m.id === draftMsgId
                        ? {
                            ...m,
                            status: "completed",
                            content: replyText,
                            hintTier: effectiveHintTier,
                            model: completedModel ?? m.model,
                          }
                        : m
                    ),
                    activeRequest: null,
                    lastApiError: null,
                  },
                };
              });
              finalResult = { ok: true };
              return;
            }

            if (evt.event === "failed") {
              terminalHandled = true;
              const errCode = typeof evt.data.code === "string" ? evt.data.code : "STREAM_FAILED";
              const errMsg =
                typeof evt.data.message === "string"
                  ? evt.data.message
                  : "导师响应中断，本次额度已释放，请重试。";
              const restoredRemaining =
                typeof evt.data.remainingGuestTurns === "number"
                  ? evt.data.remainingGuestTurns
                  : undefined;
              const apiError = { code: 502, errorCode: errCode, message: errMsg };
              releaseLocalReservation(
                resolvedSourceKind,
                draftMsgId,
                `【未完成】${errMsg}`,
                `服务端评估或流式失败（${errCode}）：释放预占 1 轮`,
                apiError,
                restoredRemaining
              );
              finalResult = { ok: false, ...apiError };
            }
          };

          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });

              const parts = buffer.split(/\r?\n\r?\n/);
              buffer = parts.pop() ?? "";
              for (const part of parts) {
                const parsed = parseSseBlock(part);
                if (parsed) handleSseEvent(parsed);
              }
            }
            const trailing = decoder.decode();
            if (trailing) buffer += trailing;
            if (buffer.trim()) {
              const parsed = parseSseBlock(buffer);
              if (parsed) handleSseEvent(parsed);
            }
          } finally {
            reader.releaseLock();
          }

          if (!terminalHandled) {
            const apiError = {
              code: 502,
              errorCode: "INCOMPLETE_STREAM",
              message: "流式连接意外中断，未收到服务端完成确认，预占额度已自动释放。",
            };
            releaseLocalReservation(
              resolvedSourceKind,
              draftMsgId,
              `【连接中断】${apiError.message}`,
              "SSE 未收到完成事件：释放预占 1 轮",
              apiError
            );
            return { ok: false, ...apiError };
          }

          return finalResult;
        } catch (err) {
          if (controller.signal.aborted) {
            return { ok: false, code: 499, errorCode: "ABORTED", message: "已取消本次请求。" };
          }
          const apiError = {
            code: 502,
            errorCode: "NETWORK_ERROR",
            message:
              err instanceof Error && err.message
                ? "网络请求失败，本次额度已释放，请稍后重试。"
                : "连接导师接口失败，本次额度已释放，请重试。",
          };
          releaseLocalReservation(
            resolvedSourceKind,
            draftMsgId,
            `【网络异常】${apiError.message}`,
            "网络异常：释放预占 1 轮",
            apiError
          );
          return { ok: false, ...apiError };
        } finally {
          if (inFlightAbortController === controller) {
            inFlightAbortController = null;
          }
        }
      },

      recoverInFlightRequest: (resolveAsSuccess: boolean) => {
        ensureLoaded();
        if (!state.learn.activeRequest) return;
        abortInFlight();

        commit((prev) => {
          const req = prev.learn.activeRequest;
          if (!req) return prev;
          const { sourceKind, nodeCode, questionIndex, hintTier, requestId } = req;

          if (resolveAsSuccess) {
            const passed = applyLearnPass(
              prev.learn.nodes,
              prev.learn.questionsByNode,
              prev.learn.nodeProgress,
              nodeCode,
              questionIndex,
              hintTier
            );
            return {
              ...prev,
              wallet: {
                ...prev.wallet,
                balances: prev.wallet.balances.map((b) =>
                  b.kind === sourceKind ? { ...b, reserved: Math.max(0, b.reserved - 1) } : b
                ),
                ledger: prependLedger(prev.wallet.ledger, {
                  grantKind: sourceKind,
                  event: "settle",
                  deltaAvailable: 0,
                  deltaReserved: -1,
                  summary: `断流恢复成功：确认请求 ${requestId} 已完成结算`,
                }),
              },
              learn: {
                ...prev.learn,
                nodeProgress: passed.nextProgress,
                activeQuestionIndex: passed.switchQuestionIdx ?? prev.learn.activeQuestionIndex,
                messages: prev.learn.messages.map((m) =>
                  m.status === "streaming_draft"
                    ? { ...m, status: "completed", content: "【断流恢复】已完成评估并确认通过本项检查。" }
                    : m
                ),
                activeRequest: null,
              },
            };
          }

          return {
            ...prev,
            wallet: {
              ...prev.wallet,
              balances: prev.wallet.balances.map((b) =>
                b.kind === sourceKind
                  ? { ...b, available: b.available + 1, reserved: Math.max(0, b.reserved - 1) }
                  : b
              ),
              ledger: prependLedger(prev.wallet.ledger, {
                grantKind: sourceKind,
                event: "expire",
                deltaAvailable: 1,
                deltaReserved: -1,
                summary: "断流恢复查询：释放预占 1 轮",
              }),
            },
            learn: {
              ...prev.learn,
              messages: prev.learn.messages.map((m) =>
                m.status === "streaming_draft"
                  ? { ...m, status: "failed", content: "【已释放】未产生有效评估，预占额度已退还，请重新发送。" }
                  : m
              ),
              activeRequest: null,
            },
          };
        });
      },

      cancelInFlightRequest: () => {
        ensureLoaded();
        if (!state.learn.activeRequest) return;
        abortInFlight();

        commit((prev) => {
          const req = prev.learn.activeRequest;
          if (!req) return prev;
          const usingUserApiKey = memoryUserApiKey.length > 0;
          return {
            ...prev,
            wallet: usingUserApiKey
              ? prev.wallet
              : {
                  ...prev.wallet,
                  balances: prev.wallet.balances.map((b) =>
                    b.kind === req.sourceKind
                      ? { ...b, available: b.available + 1, reserved: Math.max(0, b.reserved - 1) }
                      : b
                  ),
                  ledger: prependLedger(prev.wallet.ledger, {
                    grantKind: req.sourceKind,
                    event: "release",
                    deltaAvailable: 1,
                    deltaReserved: -1,
                    summary: `用户取消在途请求 ${req.requestId}，释放预占 1 轮`,
                  }),
                },
            learn: {
              ...prev.learn,
              messages: prev.learn.messages.map((m) =>
                m.status === "streaming_draft"
                  ? { ...m, status: "cancelled", content: "【已取消】请求已中止并退回预占额度。" }
                  : m
              ),
              activeRequest: null,
            },
          };
        });
      },

      confirmViewTier3: async () => {
        ensureLoaded();
        const originalQIdx = state.learn.activeQuestionIndex;
        const activeNodeCode = state.learn.activeNodeCode;
        const questions = state.learn.questionsByNode[activeNodeCode] ?? [];
        const currentQuestion = questions[originalQIdx] ?? questions[0];
        if (!currentQuestion) return;

        let nextQIdx = originalQIdx;
        commit((prev) => {
          const applied = applyTier3Confirm(
            prev.learn.questionsByNode,
            prev.learn.nodeProgress,
            prev.learn.activeNodeCode,
            prev.learn.activeQuestionIndex
          );
          nextQIdx = applied.nextQuestionIdx;
          return {
            ...prev,
            learn: {
              ...prev.learn,
              currentHintTier: 3,
              nodeProgress: applied.nextProgress,
            },
          };
        });

        const hasQuotaOrKey =
          memoryUserApiKey.length > 0 ||
          Boolean(allocateQuotaSource(state.wallet.balances, "learn", state.wallet.isPackRefundFrozen));

        if (hasQuotaOrKey) {
          await adapter.learn.sendLearnMessage(
            "我已确认查看本题 Tier 3 核心解析，请结合当前题目拆解核心结论与关键推理步骤。",
            { tier3Confirmed: true, questionIndexOverride: originalQIdx }
          );
          if (nextQIdx !== originalQIdx) {
            commit((prev) => ({
              ...prev,
              learn: { ...prev.learn, activeQuestionIndex: nextQIdx },
            }));
          }
          return;
        }

        commit((prev) => ({
          ...prev,
          learn: {
            ...prev.learn,
            activeQuestionIndex: nextQIdx,
            messages: [
              ...prev.learn.messages,
              {
                id: makeId("tier3"),
                role: "assistant",
                status: "completed",
                hintTier: 3,
                questionId: currentQuestion.questionId,
                checkType: currentQuestion.checkType,
                createdAt: nowTimeLabel(),
                content:
                  "【已记录查看核心解析】当前剩余体验轮次为 0，暂无法调用模型生成详细解析。填入自备 API Key 后即可继续请求解析，且需独立通过一道变式题恢复掌握认证。",
              },
            ],
          },
        }));
      },
    },

    review: {
      seedSampleMisconception: () => {
        ensureLoaded();
        const already = state.review.misconceptions.some(
          (m) => m.nodeCode === "SQL03" && m.mistakeKey === "null_equals_null"
        );
        if (already) {
          return { ok: false, message: "「NULL = NULL」样本误区已在待复习列表中。" };
        }
        const node = state.learn.nodes.find((n) => n.code === "SQL03");
        const questions = state.learn.questionsByNode.SQL03 ?? [];
        const matchedSeedPrompt = questions.find(
          (q) => q.questionId === "SQL03-app-02" && /devices/i.test(q.promptToStudent)
        )?.promptToStudent;
        const prompt =
          matchedSeedPrompt ??
          "表 devices(id, owner, status) 中有 4 行：(1,'u1','offline')、(2,'u2','online')、(3,'u3',NULL)、(4,NULL,'offline')。请写出查询“状态明确不是 online（含状态尚未上报即 NULL 的设备）”的 SQL，并推导出返回哪些设备 id。";
        const sample: MisconceptionItem = {
          id: makeId("misc"),
          nodeCode: "SQL03",
          nodeTitle: node?.title ?? "NULL 与三值逻辑",
          mistakeKey: "null_equals_null",
          summary:
            "曾误以为 NULL = NULL 结果为 TRUE，导致 WHERE status <> 'online' 漏掉 status 为 NULL 的记录",
          reviewStage: 1,
          nextReviewDate: "今日到期",
          isDueToday: true,
          questionPrompt: prompt,
        };
        commit((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            misconceptions: [sample, ...prev.review.misconceptions],
            activeReview: null,
          },
        }));
        return {
          ok: true,
          message: "已注入「NULL = NULL」典型盲区，请在卡片中作答并提交，体验真实 AI 复查判定。",
        };
      },

      submitReviewWithAI: async (
        misconceptionId: string,
        answerText: string
      ): Promise<SubmitReviewResult> => {
        ensureLoaded();
        const trimmed = answerText.trim();
        if (!trimmed) {
          return { ok: false, code: 422, message: "请先写下你的复查作答，再提交给 AI 评估。" };
        }
        if (trimmed.length > 4000) {
          return { ok: false, code: 422, message: "单次回答最多 4000 字符。" };
        }

        const target = state.review.misconceptions.find((m) => m.id === misconceptionId);
        if (!target) {
          return { ok: false, code: 404, message: "盲区记录不存在，可能已被清理。" };
        }
        if (state.review.activeReview?.status === "running") {
          return { ok: false, code: 409, message: "正在生成 AI 复查结果，请稍候。" };
        }

        const usingUserApiKey = memoryUserApiKey.length > 0;
        const sourceKind = usingUserApiKey
          ? null
          : allocateQuotaSource(state.wallet.balances, "review", state.wallet.isPackRefundFrozen);
        if (!usingUserApiKey && !sourceKind) {
          return {
            ok: false,
            code: 402,
            errorCode: "NO_QUOTA",
            message: "共享免费体验额度已用完，请展开「自备 API Key」继续复查（仅存内存，不落盘）。",
          };
        }

        const node = state.learn.nodes.find((n) => n.code === target.nodeCode);
        const nodeTitle = target.nodeTitle || node?.title || target.nodeCode;
        const reviewQuestionId = `review-${target.id}`;
        const domainTitle = state.learn.selectedDomainTitle || state.learn.track.title;
        const usedTurnsSnapshot = state.learn.guestTurnsUsed;
        const guestTokenSnapshot = state.learn.guestQuotaToken;
        const clientReqId = makeId("cli");
        const resolvedSourceKind = sourceKind;
        activeReviewSourceKind = resolvedSourceKind;

        commit((prev) => ({
          ...prev,
          wallet: resolvedSourceKind
            ? {
                ...prev.wallet,
                balances: prev.wallet.balances.map((b) =>
                  b.kind === resolvedSourceKind
                    ? { ...b, available: Math.max(0, b.available - 1), reserved: b.reserved + 1 }
                    : b
                ),
                ledger: prependLedger(prev.wallet.ledger, {
                  grantKind: resolvedSourceKind,
                  event: "reserve",
                  deltaAvailable: -1,
                  deltaReserved: 1,
                  summary: `预占 1 轮盲区复查（${target.nodeCode}），等待 AI 判定是否消除误区`,
                }),
              }
            : prev.wallet,
          review: {
            ...prev.review,
            activeReview: {
              misconceptionId: target.id,
              nodeCode: target.nodeCode,
              nodeTitle,
              status: "running",
              draftText: "",
              submittedAnswer: trimmed,
              verdict: null,
              rationale: null,
              error: null,
              nextReviewDate: null,
              previousStage: target.reviewStage,
            },
          },
          learn: { ...prev.learn, lastApiError: null },
        }));

        const controller = new AbortController();
        reviewInFlightAbortController = controller;

        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (guestTokenSnapshot) {
          headers["x-matu-guest-token"] = guestTokenSnapshot;
        }

        const requestPayload = {
          clientRequestId: clientReqId,
          mode: "review" as const,
          nodeCode: target.nodeCode,
          questionId: reviewQuestionId,
          message: trimmed,
          history: [],
          noProgressCount: 0,
          tier3Confirmed: false,
          usedTurns: usedTurnsSnapshot,
          nodeContext: {
            domainTitle,
            nodeTitle: node?.title ?? nodeTitle,
            coreObjectives: node?.coreObjectives,
            dialectNotes: node?.dialectNotes,
            checkType: "application" as const,
            promptToStudent: target.questionPrompt,
            misconceptionKey: target.mistakeKey,
            misconceptionSummary: target.summary,
          },
          userApiKey: usingUserApiKey ? memoryUserApiKey : undefined,
          userProvider: usingUserApiKey ? state.learn.userProvider : undefined,
        };

        const failReview = (
          visibleText: string,
          summary: string,
          apiError: { code?: number; errorCode?: string; message: string },
          serverRemainingTurns?: number
        ) => {
          activeReviewSourceKind = null;
          commit((prev) => ({
            ...prev,
            wallet: resolvedSourceKind
              ? {
                  ...prev.wallet,
                  balances: prev.wallet.balances.map((b) => {
                    if (b.kind !== resolvedSourceKind) return b;
                    const nextAvail =
                      resolvedSourceKind === "trial" && typeof serverRemainingTurns === "number"
                        ? serverRemainingTurns
                        : b.available + 1;
                    return {
                      ...b,
                      available: Math.max(0, nextAvail),
                      reserved: Math.max(0, b.reserved - 1),
                    };
                  }),
                  ledger: prependLedger(prev.wallet.ledger, {
                    grantKind: resolvedSourceKind,
                    event: "release",
                    deltaAvailable: 1,
                    deltaReserved: -1,
                    summary,
                  }),
                }
              : prev.wallet,
            review: {
              ...prev.review,
              activeReview:
                prev.review.activeReview?.misconceptionId === target.id
                  ? {
                      ...prev.review.activeReview,
                      status: "failed",
                      draftText: visibleText,
                      error: apiError.message,
                    }
                  : prev.review.activeReview,
            },
            learn: {
              ...prev.learn,
              lastApiError: apiError,
              guestTurnsUsed:
                typeof serverRemainingTurns === "number"
                  ? Math.max(0, prev.learn.guestMaxTurns - serverRemainingTurns)
                  : prev.learn.guestTurnsUsed,
            },
          }));
        };

        try {
          const response = await fetch(apiUrl("/api/chat"), {
            method: "POST",
            headers,
            body: JSON.stringify(requestPayload),
            signal: controller.signal,
          });

          if (!response.ok) {
            type ChatErrorBody = {
              error?: { code?: string; message?: string; remainingGuestTurns?: number };
            };
            let errBody: ChatErrorBody | null = null;
            try {
              errBody = (await response.json()) as ChatErrorBody;
            } catch {
              errBody = null;
            }
            const errMsg =
              errBody?.error?.message ??
              (response.status === 402
                ? "共享免费体验额度已用完，可展开「自备 API Key」继续复查。"
                : response.status === 429
                  ? "请求过于频繁或达到今日网络上限，请稍后再试。"
                  : "复查服务暂时不可用，本次额度已释放，请重试。");
            const apiError = {
              code: response.status,
              errorCode: errBody?.error?.code,
              message: errMsg,
            };
            failReview(
              `【未完成】${errMsg}`,
              `复查请求被拒绝（HTTP ${response.status}）：释放预占 1 轮`,
              apiError,
              errBody?.error?.remainingGuestTurns
            );
            return { ok: false, ...apiError };
          }

          if (!response.body) {
            const apiError = {
              code: 502,
              errorCode: "EMPTY_STREAM",
              message: "服务端未返回流式响应，本次额度已释放，请重试。",
            };
            failReview(`【未完成】${apiError.message}`, "复查流式通道为空：释放预占 1 轮", apiError);
            return { ok: false, ...apiError };
          }

          const reader = response.body.getReader();
          const decoder = new TextDecoder("utf-8");
          let buffer = "";
          let accumulatedReply = "";
          let terminalHandled = false;
          let finalResult: SubmitReviewResult = { ok: true };

          const handleSseEvent = (evt: ParsedSseEvent) => {
            if (evt.event === "fragment") {
              const delta = typeof evt.data.delta === "string" ? evt.data.delta : "";
              if (!delta) return;
              accumulatedReply += delta;
              const currentText = accumulatedReply;
              commit((prev) => ({
                ...prev,
                review: {
                  ...prev.review,
                  activeReview:
                    prev.review.activeReview?.misconceptionId === target.id
                      ? { ...prev.review.activeReview, draftText: currentText }
                      : prev.review.activeReview,
                },
              }));
              return;
            }

            if (evt.event === "completed") {
              terminalHandled = true;
              const assessment = evt.data.assessment as
                | { result?: string; rationale?: string }
                | undefined;
              const rawVerdict = assessment?.result;
              const verdict: ReviewVerdict =
                rawVerdict === "pass" || rawVerdict === "fail" || rawVerdict === "insufficient"
                  ? rawVerdict
                  : "insufficient";
              const replyText =
                typeof evt.data.reply === "string" && evt.data.reply.trim()
                  ? evt.data.reply.trim()
                  : accumulatedReply.trim();
              const rationale =
                typeof assessment?.rationale === "string" && assessment.rationale.trim()
                  ? assessment.rationale.trim()
                  : null;
              const pass = verdict === "pass";
              const { nextStage, nextDateLabel } = advanceReviewSchedule(target.reviewStage, pass);
              const remainingGuestTurns =
                typeof evt.data.remainingGuestTurns === "number"
                  ? evt.data.remainingGuestTurns
                  : undefined;
              const guestMaxTurns =
                typeof evt.data.guestMaxTurns === "number"
                  ? evt.data.guestMaxTurns
                  : state.learn.guestMaxTurns;
              const nextQuotaToken =
                typeof evt.data.guestQuotaToken === "string" ? evt.data.guestQuotaToken : null;

              commit((prev) => {
                const curNode = prev.learn.nodeProgress[target.nodeCode];
                const nextLearnProgress =
                  !pass && curNode
                    ? {
                        ...prev.learn.nodeProgress,
                        [target.nodeCode]: {
                          ...curNode,
                          status: "learning" as const,
                          applicationPassed: false,
                          masteryScore:
                            (curNode.conceptPassed ? 30 : 0) + (curNode.boundaryPassed ? 30 : 0),
                          nextReviewAt: "次日",
                        },
                      }
                    : prev.learn.nodeProgress;

                return {
                  ...prev,
                  wallet: resolvedSourceKind
                    ? {
                        ...prev.wallet,
                        balances: prev.wallet.balances.map((b) => {
                          if (b.kind !== resolvedSourceKind) return b;
                          const syncedAvailable =
                            resolvedSourceKind === "trial" &&
                            typeof remainingGuestTurns === "number"
                              ? Math.max(0, remainingGuestTurns)
                              : b.available;
                          return {
                            ...b,
                            available: syncedAvailable,
                            reserved: Math.max(0, b.reserved - 1),
                          };
                        }),
                        ledger: prependLedger(prev.wallet.ledger, {
                          grantKind: resolvedSourceKind,
                          event: "settle",
                          deltaAvailable: 0,
                          deltaReserved: -1,
                          summary: `完成 1 轮盲区复查（${target.nodeCode} · ${verdict.toUpperCase()}）`,
                        }),
                      }
                    : prev.wallet,
                  review: {
                    ...prev.review,
                    misconceptions: prev.review.misconceptions.map((m) =>
                      m.id === target.id
                        ? {
                            ...m,
                            reviewStage: nextStage,
                            isDueToday: false,
                            nextReviewDate: nextDateLabel,
                          }
                        : m
                    ),
                    activeReview: {
                      misconceptionId: target.id,
                      nodeCode: target.nodeCode,
                      nodeTitle,
                      status: "completed",
                      draftText: replyText,
                      submittedAnswer: trimmed,
                      verdict,
                      rationale,
                      error: null,
                      nextReviewDate: nextDateLabel,
                      previousStage: target.reviewStage,
                      nextStage,
                    },
                  },
                  learn: {
                    ...prev.learn,
                    nodeProgress: nextLearnProgress,
                    guestMaxTurns,
                    guestTurnsUsed:
                      typeof remainingGuestTurns === "number" && !usingUserApiKey
                        ? Math.max(0, guestMaxTurns - remainingGuestTurns)
                        : prev.learn.guestTurnsUsed,
                    guestQuotaToken: nextQuotaToken ?? prev.learn.guestQuotaToken,
                    lastApiError: null,
                  },
                };
              });

              finalResult = { ok: true, verdict };
              return;
            }

            if (evt.event === "failed") {
              terminalHandled = true;
              const errMsg =
                typeof evt.data.message === "string"
                  ? evt.data.message
                  : "复查响应中断，本次额度已释放，请重试。";
              const apiError = {
                code: 502,
                errorCode: typeof evt.data.code === "string" ? evt.data.code : "STREAM_FAILED",
                message: errMsg,
              };
              const restoredRemaining =
                typeof evt.data.remainingGuestTurns === "number"
                  ? evt.data.remainingGuestTurns
                  : undefined;
              failReview(
                `【未完成】${errMsg}`,
                "复查评估或流式失败：释放预占 1 轮",
                apiError,
                restoredRemaining
              );
              finalResult = { ok: false, ...apiError };
            }
          };

          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });
              const parts = buffer.split(/\r?\n\r?\n/);
              buffer = parts.pop() ?? "";
              for (const part of parts) {
                const parsed = parseSseBlock(part);
                if (parsed) handleSseEvent(parsed);
              }
            }
            const trailing = decoder.decode();
            if (trailing) buffer += trailing;
            if (buffer.trim()) {
              const parsed = parseSseBlock(buffer);
              if (parsed) handleSseEvent(parsed);
            }
          } finally {
            reader.releaseLock();
          }

          if (!terminalHandled) {
            const apiError = {
              code: 502,
              errorCode: "INCOMPLETE_STREAM",
              message: "流式连接意外中断，未收到服务端完成确认，预占额度已自动释放。",
            };
            failReview(
              `【连接中断】${apiError.message}`,
              "复查 SSE 未收到完成事件：释放预占 1 轮",
              apiError
            );
            return { ok: false, ...apiError };
          }

          return finalResult;
        } catch {
          if (controller.signal.aborted) {
            return { ok: false, code: 499, errorCode: "ABORTED", message: "已取消本次复查。" };
          }
          const apiError = {
            code: 502,
            errorCode: "NETWORK_ERROR",
            message: "网络请求失败，本次额度已释放，请稍后重试。",
          };
          failReview(`【网络异常】${apiError.message}`, "复查网络异常：释放预占 1 轮", apiError);
          return { ok: false, ...apiError };
        } finally {
          if (reviewInFlightAbortController === controller) {
            reviewInFlightAbortController = null;
            activeReviewSourceKind = null;
          }
        }
      },

      cancelReview: () => {
        ensureLoaded();
        const active = state.review.activeReview;
        if (!active || active.status !== "running") return;

        const sourceToRelease = activeReviewSourceKind;
        if (reviewInFlightAbortController) {
          reviewInFlightAbortController.abort();
          reviewInFlightAbortController = null;
        }
        activeReviewSourceKind = null;

        commit((prev) => ({
          ...prev,
          wallet: sourceToRelease
            ? {
                ...prev.wallet,
                balances: prev.wallet.balances.map((b) =>
                  b.kind === sourceToRelease
                    ? { ...b, available: b.available + 1, reserved: Math.max(0, b.reserved - 1) }
                    : b
                ),
                ledger: prependLedger(prev.wallet.ledger, {
                  grantKind: sourceToRelease,
                  event: "release",
                  deltaAvailable: 1,
                  deltaReserved: -1,
                  summary: `用户停止盲区复查（${active.nodeCode}），释放预占 1 轮`,
                }),
              }
            : prev.wallet,
          review: {
            ...prev.review,
            activeReview: null,
          },
        }));
      },
    },

    demo: {
      setSimulatedChatOutcome: (outcome: MockChatOutcome) => {
        commit((prev) => ({ ...prev, demo: { ...prev.demo, simulatedChatOutcome: outcome } }));
      },

      toggleSampleDueMisconception: () => {
        commit((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            misconceptions:
              prev.review.misconceptions.length > 0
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
                      questionPrompt:
                        curriculum.questionsByNode.SQL03?.[3]?.promptToStudent ??
                        "请说明 WHERE email IS NULL 与 = NULL 的差异。",
                    },
                  ],
          },
        }));
      },

      togglePackRefundFrozen: () => {
        commit((prev) => ({
          ...prev,
          wallet: { ...prev.wallet, isPackRefundFrozen: !prev.wallet.isPackRefundFrozen },
        }));
      },

      resetAllMock: () => {
        abortInFlight();
        memoryUserApiKey = "";
        if (typeof window !== "undefined") {
          try {
            window.sessionStorage.removeItem(STORAGE_KEY);
          } catch {
            /* ignore */
          }
        }
        const fresh = createInitialSnapshot(curriculum);
        commit(() => fresh);
      },
    },

    dispose: () => {
      abortInFlight();
    },
  };

  return { subscribe, getClientSnapshot, getServerSnapshot, adapter };
}
