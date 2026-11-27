import type {
  CheckType,
  EntitlementBalance,
  HintTier,
  NodeProgressState,
  NodeQuestionPrompt,
  PublicCourseNode,
} from "./types.ts";

const SQL_BLOCK_PATTERN = /^(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|WITH|BEGIN)\b[\s\S]*;?$/i;

export type QuestionSegment =
  | { type: "text"; content: string }
  | { type: "bold"; content: string }
  | { type: "inline-code"; content: string }
  | { type: "code-block"; content: string };

/**
 * 解析题面与导师回复中的围栏代码块、单反引号代码与 **加粗** 片段。
 */
export function parseQuestionSegments(text: string): QuestionSegment[] {
  const parts = text.split(/(```[\s\S]*?```|`[^`]+`|\*\*[^*]+\*\*)/g);
  const result: QuestionSegment[] = [];

  for (const part of parts) {
    if (!part) continue;

    if (part.startsWith("```") && part.endsWith("```") && part.length >= 6) {
      const inner = part.slice(3, -3).replace(/^[a-zA-Z0-9_-]*\r?\n/, "").trim();
      result.push({ type: "code-block", content: inner });
      continue;
    }

    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      const code = part.slice(1, -1);
      const isStatement =
        (code.includes("\n") || code.trimEnd().endsWith(";")) &&
        SQL_BLOCK_PATTERN.test(code.trim());
      result.push({ type: isStatement ? "code-block" : "inline-code", content: code });
      continue;
    }

    if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
      result.push({ type: "bold", content: part.slice(2, -2) });
      continue;
    }

    result.push({ type: "text", content: part });
  }

  return result;
}

export function createInitialNodeProgress(
  nodes: PublicCourseNode[]
): Record<string, NodeProgressState> {
  const map: Record<string, NodeProgressState> = {};
  for (const node of nodes) {
    map[node.code] = {
      nodeCode: node.code,
      status: node.prerequisites.length === 0 ? "learning" : "locked",
      conceptPassed: false,
      boundaryPassed: false,
      applicationPassed: false,
      masteryScore: 0,
      assistanceLevel: 0,
      needsIndependentCheck: false,
      lastAssistedQuestionId: null,
      nextReviewAt: null,
    };
  }
  return map;
}

export const GUEST_DEFAULT_TRIAL_TURNS = 15;

export function createInitialBalances(trialTurns = 50): EntitlementBalance[] {
  return [
    { kind: "trial", label: "一次性新手体验包", available: trialTurns, reserved: 0, expiresLabel: "一次性发放" },
    { kind: "pack", label: "¥9.9 基础算力包", available: 0, reserved: 0, expiresLabel: "不设额度到期日" },
    { kind: "review", label: "今日盲区复习额度", available: 0, reserved: 0, expiresLabel: "当日 24:00 失效（上海时间）" },
  ];
}

export function createGuestBalances(maxTurns = GUEST_DEFAULT_TRIAL_TURNS): EntitlementBalance[] {
  return [
    { kind: "trial", label: "免登录访客体验额度", available: maxTurns, reserved: 0, expiresLabel: `单访客限 ${maxTurns} 轮` },
    { kind: "pack", label: "算力包（商业版）", available: 0, reserved: 0, expiresLabel: "参赛演示版暂未开启" },
    { kind: "review", label: "今日盲区复习额度", available: 0, reserved: 0, expiresLabel: "当日 24:00 失效（上海时间）" },
  ];
}

export function computeMasteryScore(
  progress: Pick<NodeProgressState, "conceptPassed" | "boundaryPassed" | "applicationPassed">
): number {
  return (
    (progress.conceptPassed ? 30 : 0) +
    (progress.boundaryPassed ? 30 : 0) +
    (progress.applicationPassed ? 40 : 0)
  );
}

export function clearCheckTypePass(
  progress: NodeProgressState,
  checkType: CheckType
): NodeProgressState {
  if (checkType === "concept") return { ...progress, conceptPassed: false };
  if (checkType === "boundary") return { ...progress, boundaryPassed: false };
  return { ...progress, applicationPassed: false };
}

export function findIndependentVariantIndex(
  questions: NodeQuestionPrompt[],
  currentIdx: number,
  excludeQuestionId?: string | null
): number {
  const unassistedAppIdx = questions.findIndex(
    (q, idx) =>
      idx !== currentIdx &&
      q.checkType === "application" &&
      (!excludeQuestionId || q.questionId !== excludeQuestionId)
  );
  if (unassistedAppIdx >= 0) return unassistedAppIdx;
  const otherAppIdx = questions.findIndex(
    (q, idx) => idx !== currentIdx && q.checkType === "application"
  );
  if (otherAppIdx >= 0) return otherAppIdx;
  const fallbackAppIdx = questions.findIndex((q) => q.checkType === "application");
  return fallbackAppIdx >= 0 ? fallbackAppIdx : Math.max(0, questions.length - 1);
}

export function unlockReadyDownstream(
  nodes: PublicCourseNode[],
  progressMap: Record<string, NodeProgressState>
): Record<string, NodeProgressState> {
  const nextMap = { ...progressMap };
  for (const node of nodes) {
    if (nextMap[node.code]?.status === "locked") {
      const allMet = node.prerequisites.every((p) => nextMap[p]?.status === "mastered");
      if (allMet) {
        nextMap[node.code] = { ...nextMap[node.code], status: "learning" };
      }
    }
  }
  return nextMap;
}

/**
 * 严格遵循 05 额度消耗顺序契约：
 * - learn: trial -> pack（禁止消耗 review 额度开启新课）
 * - review: review -> trial -> pack
 * - 退款冻结中的 pack 不可消耗
 */
export function allocateQuotaSource(
  balances: EntitlementBalance[],
  mode: "learn" | "review",
  isPackFrozen: boolean
): "review" | "trial" | "pack" | null {
  const revBal = balances.find((b) => b.kind === "review")?.available ?? 0;
  const trialBal = balances.find((b) => b.kind === "trial")?.available ?? 0;
  const packBal = isPackFrozen ? 0 : balances.find((b) => b.kind === "pack")?.available ?? 0;

  if (mode === "review") {
    if (revBal > 0) return "review";
    if (trialBal > 0) return "trial";
    if (packBal > 0) return "pack";
    return null;
  }

  if (trialBal > 0) return "trial";
  if (packBal > 0) return "pack";
  return null;
}

export function applyLearnPass(
  nodes: PublicCourseNode[],
  questionsByNode: Record<string, NodeQuestionPrompt[]>,
  progressMap: Record<string, NodeProgressState>,
  nodeCode: string,
  qIdx: number,
  usedTier: HintTier
): { nextProgress: Record<string, NodeProgressState>; switchQuestionIdx?: number } {
  const questions = questionsByNode[nodeCode] ?? [];
  const q = questions[qIdx];
  const cur = progressMap[nodeCode];
  if (!cur || !q) return { nextProgress: progressMap };

  let next: NodeProgressState = {
    ...cur,
    assistanceLevel: Math.max(cur.assistanceLevel, usedTier) as HintTier,
  };
  let switchQuestionIdx: number | undefined;

  if (usedTier >= 2) {
    next = clearCheckTypePass(next, q.checkType);
    next.needsIndependentCheck = true;
    next.lastAssistedQuestionId = q.questionId;
    if (q.checkType === "application") {
      const variantIdx = findIndependentVariantIndex(questions, qIdx, q.questionId);
      if (variantIdx >= 0 && variantIdx !== qIdx) {
        switchQuestionIdx = variantIdx;
      }
    }
  } else {
    if (q.checkType === "concept") {
      next.conceptPassed = true;
      if (next.needsIndependentCheck && next.boundaryPassed) {
        const variantIdx = findIndependentVariantIndex(
          questions,
          qIdx,
          next.lastAssistedQuestionId
        );
        if (variantIdx >= 0) switchQuestionIdx = variantIdx;
      }
    } else if (q.checkType === "boundary") {
      next.boundaryPassed = true;
      if (next.needsIndependentCheck && next.conceptPassed) {
        const variantIdx = findIndependentVariantIndex(
          questions,
          qIdx,
          next.lastAssistedQuestionId
        );
        if (variantIdx >= 0) switchQuestionIdx = variantIdx;
      }
    } else if (q.checkType === "application") {
      const variantIdx = findIndependentVariantIndex(
        questions,
        qIdx,
        next.lastAssistedQuestionId
      );
      const hasDistinctVariant =
        variantIdx >= 0 && questions[variantIdx]?.questionId !== q.questionId;

      if (
        next.needsIndependentCheck &&
        next.lastAssistedQuestionId === q.questionId &&
        hasDistinctVariant
      ) {
        next.applicationPassed = false;
        switchQuestionIdx = variantIdx;
      } else {
        next.applicationPassed = true;
        if (next.needsIndependentCheck) {
          next.needsIndependentCheck = false;
          next.lastAssistedQuestionId = null;
        }
      }
    }
  }

  if (next.status === "stuck") next.status = "learning";
  const score = computeMasteryScore(next);
  next.masteryScore = score;

  if (score === 100 && !next.needsIndependentCheck) {
    next.status = "mastered";
    next.nextReviewAt = "明日";
  }

  return {
    nextProgress: unlockReadyDownstream(nodes, { ...progressMap, [nodeCode]: next }),
    switchQuestionIdx,
  };
}

export function willPassMasterNode(
  nodes: PublicCourseNode[],
  questionsByNode: Record<string, NodeQuestionPrompt[]>,
  progressMap: Record<string, NodeProgressState>,
  nodeCode: string,
  qIdx: number
): boolean {
  const cur = progressMap[nodeCode];
  if (!cur) return false;
  if (cur.status === "mastered") return true;
  const simulated = applyLearnPass(nodes, questionsByNode, progressMap, nodeCode, qIdx, 0);
  return simulated.nextProgress[nodeCode]?.status === "mastered";
}

export function applyTier3Confirm(
  questionsByNode: Record<string, NodeQuestionPrompt[]>,
  progressMap: Record<string, NodeProgressState>,
  nodeCode: string,
  qIdx: number
): { nextProgress: Record<string, NodeProgressState>; nextQuestionIdx: number } {
  const questions = questionsByNode[nodeCode] ?? [];
  const currentQuestion = questions[qIdx] ?? questions[0];
  const cur = progressMap[nodeCode];
  if (!currentQuestion || !cur) {
    return { nextProgress: progressMap, nextQuestionIdx: qIdx };
  }

  const nextVariantIdx = findIndependentVariantIndex(
    questions,
    qIdx,
    currentQuestion.questionId
  );
  let nextNode = clearCheckTypePass(cur, currentQuestion.checkType);
  nextNode = {
    ...nextNode,
    assistanceLevel: 3,
    needsIndependentCheck: true,
    lastAssistedQuestionId: currentQuestion.questionId,
  };
  nextNode.masteryScore = computeMasteryScore(nextNode);
  if (nextNode.status === "mastered") {
    nextNode.status = "learning";
  }

  return {
    nextProgress: { ...progressMap, [nodeCode]: nextNode },
    nextQuestionIdx:
      currentQuestion.checkType === "application" && nextVariantIdx >= 0 ? nextVariantIdx : qIdx,
  };
}

const REVIEW_STAGES = [1, 3, 7, 14] as const;

export function advanceReviewSchedule(
  currentStage: number,
  pass: boolean
): { nextStage: number; nextDateLabel: string } {
  if (!pass) {
    return { nextStage: 1, nextDateLabel: "次日" };
  }
  const idx = REVIEW_STAGES.indexOf(currentStage as (typeof REVIEW_STAGES)[number]);
  const nextStage =
    idx >= 0 && idx < REVIEW_STAGES.length - 1 ? REVIEW_STAGES[idx + 1] : 14;
  return { nextStage, nextDateLabel: `${nextStage} 天后` };
}

export function evaluateRedeemCode(params: {
  isLoggedIn: boolean;
  rawCode: string;
  clientRequestId: string;
  redeemedCodeKeys: Record<string, string>;
}): { ok: boolean; status: number; message: string; redeemedCode?: string } {
  if (!params.isLoggedIn) {
    return { ok: false, status: 401, message: "401 未登录：请先登录账号再兑换。" };
  }
  const code = params.rawCode.trim().toUpperCase();
  if (params.redeemedCodeKeys[params.clientRequestId]) {
    const existing = params.redeemedCodeKeys[params.clientRequestId];
    return {
      ok: true,
      status: 200,
      message: `幂等重试返回原成功结果：兑换码 ${existing} 已到账 300 轮基础算力包，未重复发额。`,
    };
  }
  if (code === "MATU-PRO-BLOCKED") {
    return {
      ok: false,
      status: 403,
      message: "403 契约拦截：MVP v0.1 暂未开放 Pro 订阅，接口拒绝兑换未售商品。",
    };
  }
  if (code === "MATU-USED-9999" || Object.values(params.redeemedCodeKeys).includes(code)) {
    return { ok: false, status: 409, message: "409 兑换失败：该兑换码已被核销或已失效。" };
  }
  if (code !== "MATU-PACK-300A") {
    return {
      ok: false,
      status: 404,
      message: "404 无效兑换码：请检查后重试（示例可用码：MATU-PACK-300A）。",
    };
  }
  return {
    ok: true,
    status: 200,
    redeemedCode: code,
    message: "兑换成功！已到账 300 轮基础模型算力包（不设到期日）。",
  };
}
