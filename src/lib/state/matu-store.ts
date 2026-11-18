import type { PublicSqlCurriculum } from "../curriculum-server";
import {
  advanceReviewSchedule,
  allocateQuotaSource,
  applyLearnPass,
  applyTier3Confirm,
  createInitialBalances,
  createInitialNodeProgress,
  evaluateRedeemCode,
  findIndependentVariantIndex,
} from "../domain-logic";
import type {
  HintTier,
  LearnerBackground,
  LedgerEntry,
  MockChatOutcome,
  PublicCourseNode,
} from "../types";
import type { MatuClientAdapter, MatuStoreSnapshot } from "./client-adapter";

const STORAGE_KEY = "matu-stage2-store-v3";

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString("zh-CN", { hour12: false });
}

function createInitialSnapshot(nodes: PublicCourseNode[]): MatuStoreSnapshot {
  return {
    auth: {
      isLoggedIn: true,
      email: "student@matu.example",
      hasClaimedTrial: true,
      learnerBg: {
        roleTag: "在校学生",
        goalNote: "准备数据库课程期中与校招基础",
      },
    },
    wallet: {
      balances: createInitialBalances(),
      ledger: [
        {
          id: "led-init",
          createdAt: "今天 09:00:00",
          grantKind: "trial",
          event: "grant",
          deltaAvailable: 50,
          deltaReserved: 0,
          summary: "邮箱验证通过，一次性发放 50 轮体验额度",
        },
      ],
      isPackRefundFrozen: false,
      redeemedCodeKeys: {},
    },
    learn: {
      nodeProgress: createInitialNodeProgress(nodes),
      activeNodeCode: "SQL01",
      activeQuestionIndex: 0,
      currentHintTier: 0,
      noProgressCount: 0,
      messages: [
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
      ],
      activeRequest: null,
    },
    review: {
      misconceptions: [],
      checkedInToday: false,
    },
    demo: {
      simulatedChatOutcome: "pass_step",
    },
  };
}

export function createMatuMockStore(curriculum: PublicSqlCurriculum) {
  const { nodes: curriculumNodes, questionsByNode } = curriculum;
  const serverSnapshot = createInitialSnapshot(curriculumNodes);
  let state: MatuStoreSnapshot = createInitialSnapshot(curriculumNodes);
  let loadedFromStorage = false;
  let replyTimer: number | undefined;
  let streamInterval: number | undefined;
  const listeners = new Set<() => void>();

  const clearTimers = () => {
    if (typeof window === "undefined") return;
    window.clearTimeout(replyTimer);
    window.clearInterval(streamInterval);
    replyTimer = undefined;
    streamInterval = undefined;
  };

  const persist = () => {
    if (typeof window === "undefined") return;
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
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
      state = {
        auth: saved.auth ? { ...state.auth, ...saved.auth } : state.auth,
        wallet: saved.wallet ? { ...state.wallet, ...saved.wallet } : state.wallet,
        learn: saved.learn ? { ...state.learn, ...saved.learn } : state.learn,
        review: saved.review ? { ...state.review, ...saved.review } : state.review,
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
            message: "重复验证回调：该稳定身份标识已领过一次性 50 轮体验包，本次不重复发放。",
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
              b.kind === "trial" ? { ...b, available: b.available + 50 } : b
            ),
            ledger: prependLedger(prev.wallet.ledger, {
              grantKind: "trial",
              event: "grant",
              deltaAvailable: 50,
              deltaReserved: 0,
              summary: "首次邮箱验证通过，发放 50 轮一次性体验额度",
            }),
          },
        }));
        return { granted: true, message: "验证通过！已发放一次性 50 轮体验额度。" };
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
          return { ok: false, error: "403 锁定拦截：请先独立掌握前置节点（mastered），再解锁此节点。" };
        }
        const questions = questionsByNode[code] ?? [];
        const nextQIdx = !progress.conceptPassed
          ? 0
          : !progress.boundaryPassed
            ? Math.min(1, Math.max(0, questions.length - 1))
            : progress.needsIndependentCheck
              ? findIndependentVariantIndex(questions, -1, progress.lastAssistedQuestionId)
              : 0;
        const nextQuestion = questions[nextQIdx] ?? questions[0];

        commit((prev) => ({
          ...prev,
          learn: {
            ...prev.learn,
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
          },
        }));
        return { ok: true };
      },

      setActiveQuestionIndex: (idx: number) => {
        commit((prev) => ({
          ...prev,
          learn: { ...prev.learn, activeQuestionIndex: idx },
        }));
      },

      sendLearnMessage: (content: string, simulatedOutcome?: MockChatOutcome) => {
        ensureLoaded();
        const outcome = simulatedOutcome ?? state.demo.simulatedChatOutcome;
        if (!state.auth.isLoggedIn) {
          return { ok: false, code: 401, message: "401 未登录：请先前往登录页完成邮箱验证。" };
        }
        const trimmed = content.trim();
        if (!trimmed) {
          return { ok: false, code: 422, message: "422 参数错误：请输入你的思路后再发送。" };
        }
        if (trimmed.length > 4000) {
          return { ok: false, code: 422, message: "422 参数错误：单次正文最多 4000 字符。" };
        }
        const curNode = state.learn.nodeProgress[state.learn.activeNodeCode];
        if (!curNode || curNode.status === "locked") {
          return { ok: false, code: 403, message: "403 越权/锁定：前置节点尚未掌握。" };
        }
        if (
          state.learn.activeRequest &&
          (state.learn.activeRequest.status === "pending" ||
            state.learn.activeRequest.status === "running")
        ) {
          return { ok: false, code: 409, message: "409 在途请求：同一时间最多 1 个在途请求，请等待完成或取消。" };
        }

        const sourceKind =
          outcome === "insufficient_quota"
            ? null
            : allocateQuotaSource(state.wallet.balances, "learn", state.wallet.isPackRefundFrozen);
        if (!sourceKind || sourceKind === "review") {
          return {
            ok: false,
            code: 402,
            message: "402 额度不足：当前体验与算力包可用余额为 0（review 额度不可用于学习新课），请前往购买或兑换算力包。",
          };
        }

        const targetNodeCode = state.learn.activeNodeCode;
        const targetQuestionIndex = state.learn.activeQuestionIndex;
        const questions = questionsByNode[targetNodeCode] ?? [];
        const targetQuestion = questions[targetQuestionIndex] ?? questions[0];
        const requestHintTier = state.learn.currentHintTier;

        const reqId = makeId("req");
        const clientReqId = makeId("cli");
        const userMsgId = makeId("u");
        const draftMsgId = makeId("a");
        const resolvedSourceKind = sourceKind;

        commit((prev) => ({
          ...prev,
          wallet: {
            ...prev.wallet,
            balances: prev.wallet.balances.map((b) =>
              b.kind === resolvedSourceKind
                ? { ...b, available: b.available - 1, reserved: b.reserved + 1 }
                : b
            ),
            ledger: prependLedger(prev.wallet.ledger, {
              grantKind: resolvedSourceKind,
              event: "reserve",
              deltaAvailable: -1,
              deltaReserved: 1,
              summary: `预占 1 轮（${targetNodeCode}），等待模型流式回复与校验`,
            }),
          },
          learn: {
            ...prev.learn,
            messages: [
              ...prev.learn.messages,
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
          },
        }));

        if (outcome === "stream_disconnect") {
          return { ok: true, message: "已模拟网络断流：请求处于 running/预占中，可在工作台恢复或取消。" };
        }

        const previewDraft =
          outcome === "invalid_schema_release"
            ? "先对照题干检查条件与数据边界，正在校验评估结构..."
            : outcome === "pass_step"
              ? requestHintTier >= 2
                ? `这一步方向对了！但因为刚才借助了 Tier ${requestHintTier} 提示，系统已记录提示依赖，并为你切换到了另一道独立变式题，请在不看解析下再过一次。`
                : `回答抓住了核心要点（${targetQuestion?.checkType} 检查通过）。进度已更新，你可以继续下一类检验或进入已解锁节点！`
              : outcome === "misconception_stuck"
                ? "这里暴露了一个常见误区（节点已标为 stuck 并记入盲区）：先别急着写最终 SQL，想一想如果输入数据出现空值或重复行，你的前提还成立吗？"
                : state.learn.noProgressCount + 1 >= 3
                  ? "连续几次在这里卡壳了（已达 Tier 2 脚手架）。如果你确实需要直接看核心解析，可以点击下方“查看解析”，但看完需要另做一道变式题才算独立掌握。"
                  : `你的思路接近了，先给你 Tier ${state.learn.noProgressCount + 1 >= 2 ? 2 : 1} 定位提示：把过滤条件和分组/连接键的执行先后顺序分开检查一下，再试着回答。`;

        const finalizeOutcome = () => {
          commit((prev) => {
            if (outcome === "invalid_schema_release") {
              return {
                ...prev,
                wallet: {
                  ...prev.wallet,
                  balances: prev.wallet.balances.map((b) =>
                    b.kind === resolvedSourceKind
                      ? { ...b, available: b.available + 1, reserved: Math.max(0, b.reserved - 1) }
                      : b
                  ),
                  ledger: prependLedger(prev.wallet.ledger, {
                    grantKind: resolvedSourceKind,
                    event: "release",
                    deltaAvailable: 1,
                    deltaReserved: -1,
                    summary: "评估 Schema 校验失败或证据引用无效：释放预占 1 轮（不扣轮数，不改进度）",
                  }),
                },
                learn: {
                  ...prev.learn,
                  messages: prev.learn.messages.map((m) =>
                    m.id === draftMsgId
                      ? {
                          ...m,
                          status: "failed",
                          content: "【草稿未完成】模型评估结构校验失败，服务端已退回预占额度，本次不计入进度。",
                        }
                      : m
                  ),
                  activeRequest: null,
                },
              };
            }

            let nextNodeProgress = prev.learn.nodeProgress;
            let nextQuestionIndex = prev.learn.activeQuestionIndex;
            let nextHintTier = prev.learn.currentHintTier;
            let nextNoProg = prev.learn.noProgressCount;
            let nextReview = prev.review;
            let replyText = "";
            let messageHintTier: HintTier = requestHintTier;

            if (outcome === "pass_step") {
              const passed = applyLearnPass(
                curriculumNodes,
                questionsByNode,
                prev.learn.nodeProgress,
                targetNodeCode,
                targetQuestionIndex,
                requestHintTier
              );
              nextNodeProgress = passed.nextProgress;
              if (passed.switchQuestionIdx !== undefined) {
                nextQuestionIndex = passed.switchQuestionIdx;
              }
              nextNoProg = 0;
              replyText = previewDraft;
            } else if (outcome === "misconception_stuck") {
              nextNodeProgress = {
                ...prev.learn.nodeProgress,
                [targetNodeCode]: { ...prev.learn.nodeProgress[targetNodeCode], status: "stuck" },
              };
              const nodeObj = curriculumNodes.find((n) => n.code === targetNodeCode);
              const variantIdx = findIndependentVariantIndex(questions, targetQuestionIndex);
              const exists = prev.review.misconceptions.some(
                (m) => m.nodeCode === targetNodeCode && m.mistakeKey === "core_concept_confusion"
              );
              if (!exists) {
                nextReview = {
                  ...prev.review,
                  misconceptions: [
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
                        questions[variantIdx]?.promptToStudent ?? "请独立说明该节点的关键约束。",
                    },
                    ...prev.review.misconceptions,
                  ],
                };
              }
              nextNoProg = prev.learn.noProgressCount + 1;
              replyText = previewDraft;
            } else {
              nextNoProg = prev.learn.noProgressCount + 1;
              const escalated = (nextNoProg >= 2 ? 2 : 1) as HintTier;
              nextHintTier = escalated;
              messageHintTier = escalated;
              replyText = previewDraft;
            }

            return {
              ...prev,
              wallet: {
                ...prev.wallet,
                balances: prev.wallet.balances.map((b) =>
                  b.kind === resolvedSourceKind ? { ...b, reserved: Math.max(0, b.reserved - 1) } : b
                ),
                ledger: prependLedger(prev.wallet.ledger, {
                  grantKind: resolvedSourceKind,
                  event: "settle",
                  deltaAvailable: 0,
                  deltaReserved: -1,
                  summary: `完成结算 1 轮（${targetNodeCode}）并写入评估证据`,
                }),
              },
              review: nextReview,
              learn: {
                ...prev.learn,
                nodeProgress: nextNodeProgress,
                activeQuestionIndex: nextQuestionIndex,
                currentHintTier: nextHintTier,
                noProgressCount: nextNoProg,
                messages: prev.learn.messages.map((m) =>
                  m.id === draftMsgId
                    ? { ...m, status: "completed", content: replyText, hintTier: messageHintTier }
                    : m
                ),
                activeRequest: null,
              },
            };
          });
        };

        let cursor = 0;
        replyTimer = window.setTimeout(() => {
          replyTimer = undefined;
          streamInterval = window.setInterval(() => {
            cursor = Math.min(previewDraft.length, cursor + 5);
            const partial = previewDraft.slice(0, cursor);
            commit((prev) => ({
              ...prev,
              learn: {
                ...prev.learn,
                messages: prev.learn.messages.map((m) =>
                  m.id === draftMsgId ? { ...m, content: partial } : m
                ),
                activeRequest: prev.learn.activeRequest
                  ? { ...prev.learn.activeRequest, draftText: partial }
                  : null,
              },
            }));

            if (cursor >= previewDraft.length) {
              window.clearInterval(streamInterval);
              streamInterval = undefined;
              finalizeOutcome();
            }
          }, 26);
        }, 180);

        return { ok: true };
      },

      recoverInFlightRequest: (resolveAsSuccess: boolean) => {
        ensureLoaded();
        if (!state.learn.activeRequest) return;
        clearTimers();

        commit((prev) => {
          const req = prev.learn.activeRequest;
          if (!req) return prev;
          const { sourceKind, nodeCode, questionIndex, hintTier, requestId } = req;

          if (resolveAsSuccess) {
            const passed = applyLearnPass(
              curriculumNodes,
              questionsByNode,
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
                    ? { ...m, status: "completed", content: "【断流恢复】服务端已完成评估并确认通过本项检查！" }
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
                summary: "断流恢复查询：租约过期/失败，释放预占 1 轮",
              }),
            },
            learn: {
              ...prev.learn,
              messages: prev.learn.messages.map((m) =>
                m.status === "streaming_draft"
                  ? { ...m, status: "failed", content: "【已释放】服务端未产生有效评估，预占额度已退还，请重新发送。" }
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
        clearTimers();

        commit((prev) => {
          const req = prev.learn.activeRequest;
          if (!req) return prev;
          return {
            ...prev,
            wallet: {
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
                  ? { ...m, status: "cancelled", content: "【已取消】请求已取消并退回预占额度。" }
                  : m
              ),
              activeRequest: null,
            },
          };
        });
      },

      confirmViewTier3: () => {
        commit((prev) => {
          const questions = questionsByNode[prev.learn.activeNodeCode] ?? [];
          const currentQuestion = questions[prev.learn.activeQuestionIndex] ?? questions[0];
          if (!currentQuestion) return prev;

          const { nextProgress, nextQuestionIdx } = applyTier3Confirm(
            questionsByNode,
            prev.learn.nodeProgress,
            prev.learn.activeNodeCode,
            prev.learn.activeQuestionIndex
          );

          return {
            ...prev,
            learn: {
              ...prev.learn,
              currentHintTier: 3,
              nodeProgress: nextProgress,
              activeQuestionIndex: nextQuestionIdx,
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
                    "【Tier 3 核心解析已展示】核心逻辑已拆解给你。注意：系统已记录提示依赖（assistance_level=3, needs_independent_check=true），已清除本题通过证据，请在不看解析（Tier 0/1）下独立完成变式复测以清除依赖。",
                },
              ],
            },
          };
        });
      },
    },

    review: {
      performDailyCheckin: () => {
        ensureLoaded();
        if (!state.auth.isLoggedIn) return { ok: false, message: "请先登录后签到。" };
        if (state.review.checkedInToday) {
          return { ok: false, message: "今日已领取过 3 轮复习额度，上海时间每日仅发一次且不累计。" };
        }
        const dueCount = state.review.misconceptions.filter((m) => m.isDueToday).length;
        if (dueCount === 0) {
          return {
            ok: false,
            message: "当前无到期旧盲区：不发放 3 轮 review 额度，也不消耗你今日的签到资格。",
          };
        }
        commit((prev) => ({
          ...prev,
          review: { ...prev.review, checkedInToday: true },
          wallet: {
            ...prev.wallet,
            balances: prev.wallet.balances.map((b) =>
              b.kind === "review" ? { ...b, available: b.available + 3 } : b
            ),
            ledger: prependLedger(prev.wallet.ledger, {
              grantKind: "review",
              event: "grant",
              deltaAvailable: 3,
              deltaReserved: 0,
              summary: "每日签到成功（存在到期盲区），发放 3 轮当日有效 review 额度",
            }),
          },
        }));
        return { ok: true, message: "签到成功！已发放今日 3 轮旧盲区复习额度（24:00 失效）。" };
      },

      submitReviewAttempt: (misconceptionId: string, pass: boolean, answerText?: string) => {
        ensureLoaded();
        if (!state.auth.isLoggedIn) {
          return { ok: false, message: "请先登录后再提交盲区复习作答。" };
        }
        const sourceKind = allocateQuotaSource(
          state.wallet.balances,
          "review",
          state.wallet.isPackRefundFrozen
        );
        if (!sourceKind) {
          return { ok: false, message: "可用额度不足，请先签到（若未领）或前往购买算力包。" };
        }

        const target = state.review.misconceptions.find((m) => m.id === misconceptionId);
        if (!target) return { ok: false, message: "盲区记录不存在。" };

        const { nextStage, nextDateLabel } = advanceReviewSchedule(target.reviewStage, pass);
        const answerSnippet = answerText?.trim() ? `（已提交作答 ${answerText.trim().length} 字）` : "";

        commit((prev) => {
          const curNode = prev.learn.nodeProgress[target.nodeCode];
          return {
            ...prev,
            wallet: {
              ...prev.wallet,
              balances: prev.wallet.balances.map((b) =>
                b.kind === sourceKind ? { ...b, available: b.available - 1 } : b
              ),
              ledger: prependLedger(prev.wallet.ledger, {
                grantKind: sourceKind,
                event: "settle",
                deltaAvailable: -1,
                deltaReserved: 0,
                summary: `完成 1 轮盲区复习抽查（消耗 ${sourceKind}）${answerSnippet}`,
              }),
            },
            review: {
              ...prev.review,
              misconceptions: prev.review.misconceptions.map((m) =>
                m.id === misconceptionId
                  ? {
                      ...m,
                      reviewStage: nextStage,
                      isDueToday: false,
                      nextReviewDate: nextDateLabel,
                    }
                  : m
              ),
            },
            learn:
              !pass && curNode
                ? {
                    ...prev.learn,
                    nodeProgress: {
                      ...prev.learn.nodeProgress,
                      [target.nodeCode]: {
                        ...curNode,
                        status: "learning",
                        applicationPassed: false,
                        masteryScore:
                          (curNode.conceptPassed ? 30 : 0) + (curNode.boundaryPassed ? 30 : 0),
                        nextReviewAt: "次日",
                      },
                    },
                  }
                : prev.learn,
          };
        });

        return pass
          ? { ok: true, message: `复习通过${answerSnippet}！下一次复习已按规则延后至 ${nextDateLabel}。` }
          : {
              ok: true,
              message: `复习未通过${answerSnippet}：${target.nodeCode} 已退回 learning 且下次复习重置为次日（已解锁后继节点保持可用）。`,
            };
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
                        questionsByNode.SQL03?.[3]?.promptToStudent ??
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
        clearTimers();
        if (typeof window !== "undefined") {
          try {
            window.sessionStorage.removeItem(STORAGE_KEY);
          } catch {
            /* ignore */
          }
        }
        const fresh = createInitialSnapshot(curriculumNodes);
        fresh.learn.messages = [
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
        ];
        fresh.wallet.ledger = [
          {
            id: "led-reset",
            createdAt: `今天 ${nowTimeLabel()}`,
            grantKind: "trial",
            event: "grant",
            deltaAvailable: 50,
            deltaReserved: 0,
            summary: "重置为初始态：一次性 50 轮体验额度",
          },
        ];
        commit(() => fresh);
      },
    },

    dispose: () => {
      clearTimers();
    },
  };

  return { subscribe, getClientSnapshot, getServerSnapshot, adapter };
}
