import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  advanceReviewSchedule,
  allocateQuotaSource,
  applyLearnPass,
  applyTier3Confirm,
  computeMasteryScore,
  createInitialBalances,
  createInitialNodeProgress,
  evaluateRedeemCode,
  parseQuestionSegments,
} from "../src/lib/domain-logic.ts";
import { getPublicSqlCurriculum } from "../src/lib/curriculum-server.ts";
import { IS_DEMO_MODE } from "../src/lib/state/demo-config.ts";

const { nodes: SQL_CURRICULUM_NODES, questionsByNode: MOCK_QUESTIONS_BY_NODE } =
  getPublicSqlCurriculum();

describe("parseQuestionSegments", () => {
  it("parses fenced sql blocks, statement blocks, inline code, and bold segments", () => {
    const input =
      "请分析 **重要约束** 与 `email`：\n```sql\nCREATE TABLE users (id INT PRIMARY KEY);\n```\n以及 `BEGIN; UPDATE t SET x = 1; COMMIT;`";
    const segments = parseQuestionSegments(input);

    assert.equal(segments.some((s) => s.type === "bold" && s.content === "重要约束"), true);
    assert.equal(segments.some((s) => s.type === "inline-code" && s.content === "email"), true);
    assert.equal(
      segments.some((s) => s.type === "code-block" && s.content.includes("CREATE TABLE users")),
      true
    );
    assert.equal(
      segments.some((s) => s.type === "code-block" && s.content.startsWith("BEGIN;")),
      true
    );
  });
});

describe("allocateQuotaSource", () => {
  it("forbids spending review quota in learn mode and respects frozen pack", () => {
    const balances = [
      { kind: "trial" as const, label: "体验包", available: 0, reserved: 0, expiresLabel: "" },
      { kind: "pack" as const, label: "算力包", available: 300, reserved: 0, expiresLabel: "" },
      { kind: "review" as const, label: "复习", available: 3, reserved: 0, expiresLabel: "" },
    ];

    assert.equal(allocateQuotaSource(balances, "learn", false), "pack");
    assert.equal(allocateQuotaSource(balances, "learn", true), null);
    assert.equal(allocateQuotaSource(balances, "review", true), "review");
  });

  it("prioritizes review -> trial -> pack in review mode", () => {
    const balances = createInitialBalances();
    assert.equal(allocateQuotaSource(balances, "review", false), "trial");

    const withReview = balances.map((b) => (b.kind === "review" ? { ...b, available: 2 } : b));
    assert.equal(allocateQuotaSource(withReview, "review", false), "review");
  });
});

describe("applyLearnPass & applyTier3Confirm", () => {
  it("computes 30/30/40 mastery and unlocks downstream DAG nodes only when all prerequisites mastered", () => {
    let progress = createInitialNodeProgress(SQL_CURRICULUM_NODES);
    assert.equal(progress.SQL01.status, "learning");
    assert.equal(progress.SQL02.status, "locked");

    progress = applyLearnPass(SQL_CURRICULUM_NODES, MOCK_QUESTIONS_BY_NODE, progress, "SQL01", 0, 0).nextProgress;
    assert.equal(progress.SQL01.masteryScore, 30);
    assert.equal(progress.SQL02.status, "locked");

    progress = applyLearnPass(SQL_CURRICULUM_NODES, MOCK_QUESTIONS_BY_NODE, progress, "SQL01", 1, 1).nextProgress;
    assert.equal(progress.SQL01.masteryScore, 60);

    progress = applyLearnPass(SQL_CURRICULUM_NODES, MOCK_QUESTIONS_BY_NODE, progress, "SQL01", 2, 0).nextProgress;
    assert.equal(progress.SQL01.masteryScore, 100);
    assert.equal(progress.SQL01.status, "mastered");
    assert.equal(progress.SQL02.status, "learning");
  });

  it("requires independent variant re-check after Tier 2/3 or viewing Tier 3 explanation", () => {
    let progress = createInitialNodeProgress(SQL_CURRICULUM_NODES);
    progress = applyLearnPass(SQL_CURRICULUM_NODES, MOCK_QUESTIONS_BY_NODE, progress, "SQL01", 0, 0).nextProgress;
    progress = applyLearnPass(SQL_CURRICULUM_NODES, MOCK_QUESTIONS_BY_NODE, progress, "SQL01", 1, 0).nextProgress;

    const tier2Pass = applyLearnPass(
      SQL_CURRICULUM_NODES,
      MOCK_QUESTIONS_BY_NODE,
      progress,
      "SQL01",
      2,
      2
    );
    assert.equal(tier2Pass.nextProgress.SQL01.needsIndependentCheck, true);
    assert.equal(tier2Pass.nextProgress.SQL01.applicationPassed, false);
    assert.equal(tier2Pass.nextProgress.SQL01.status, "learning");
    assert.equal(tier2Pass.switchQuestionIdx, 3);

    // TC-11/12 回归：严禁切回刚借助 Tier 2/3 的同一道 app-01 复述答案直接通关
    const sameQuestionRetry = applyLearnPass(
      SQL_CURRICULUM_NODES,
      MOCK_QUESTIONS_BY_NODE,
      tier2Pass.nextProgress,
      "SQL01",
      2,
      0
    );
    assert.equal(sameQuestionRetry.nextProgress.SQL01.needsIndependentCheck, true);
    assert.equal(sameQuestionRetry.nextProgress.SQL01.applicationPassed, false);
    assert.equal(sameQuestionRetry.nextProgress.SQL01.status, "learning");
    assert.equal(sameQuestionRetry.switchQuestionIdx, 3);

    const independentPass = applyLearnPass(
      SQL_CURRICULUM_NODES,
      MOCK_QUESTIONS_BY_NODE,
      sameQuestionRetry.nextProgress,
      "SQL01",
      3,
      0
    );
    assert.equal(independentPass.nextProgress.SQL01.needsIndependentCheck, false);
    assert.equal(independentPass.nextProgress.SQL01.status, "mastered");
    assert.equal(independentPass.nextProgress.SQL01.assistanceLevel, 2);
    assert.equal(computeMasteryScore(independentPass.nextProgress.SQL01), 100);

    // 在概念题（索引 0）查看 Tier 3 后，重答概念题 + 独立重验应用变式可正常恢复 mastered 且保留历史 assistanceLevel=3
    const afterTier3 = applyTier3Confirm(
      MOCK_QUESTIONS_BY_NODE,
      independentPass.nextProgress,
      "SQL01",
      0
    );
    assert.equal(afterTier3.nextProgress.SQL01.assistanceLevel, 3);
    assert.equal(afterTier3.nextProgress.SQL01.needsIndependentCheck, true);
    assert.equal(afterTier3.nextProgress.SQL01.conceptPassed, false);
    assert.equal(afterTier3.nextProgress.SQL01.status, "learning");
    assert.equal(afterTier3.nextQuestionIdx, 0);

    const conceptRecovered = applyLearnPass(
      SQL_CURRICULUM_NODES,
      MOCK_QUESTIONS_BY_NODE,
      afterTier3.nextProgress,
      "SQL01",
      0,
      0
    );
    assert.equal(conceptRecovered.nextProgress.SQL01.conceptPassed, true);
    assert.equal(conceptRecovered.nextProgress.SQL01.needsIndependentCheck, true);
    assert.equal(conceptRecovered.nextProgress.SQL01.status, "learning");
    assert.equal(conceptRecovered.switchQuestionIdx, 2);

    const reMastered = applyLearnPass(
      SQL_CURRICULUM_NODES,
      MOCK_QUESTIONS_BY_NODE,
      conceptRecovered.nextProgress,
      "SQL01",
      2,
      0
    );
    assert.equal(reMastered.nextProgress.SQL01.needsIndependentCheck, false);
    assert.equal(reMastered.nextProgress.SQL01.status, "mastered");
    assert.equal(reMastered.nextProgress.SQL01.assistanceLevel, 3);
  });
});

describe("demo mode safety default", () => {
  it("defaults IS_DEMO_MODE to false when NEXT_PUBLIC_DEMO_MODE is unset", () => {
    assert.equal(IS_DEMO_MODE, process.env.NEXT_PUBLIC_DEMO_MODE === "true");
  });
});

describe("advanceReviewSchedule & evaluateRedeemCode", () => {
  it("advances 1 -> 3 -> 7 -> 14 on pass and resets to 1 on fail", () => {
    assert.deepEqual(advanceReviewSchedule(1, true), { nextStage: 3, nextDateLabel: "3 天后" });
    assert.deepEqual(advanceReviewSchedule(3, true), { nextStage: 7, nextDateLabel: "7 天后" });
    assert.deepEqual(advanceReviewSchedule(7, true), { nextStage: 14, nextDateLabel: "14 天后" });
    assert.deepEqual(advanceReviewSchedule(14, true), { nextStage: 14, nextDateLabel: "14 天后" });
    assert.deepEqual(advanceReviewSchedule(7, false), { nextStage: 1, nextDateLabel: "次日" });
  });

  it("enforces auth, idempotency, MVP v0.1 Pro block, and used-code conflict", () => {
    assert.equal(
      evaluateRedeemCode({
        isLoggedIn: false,
        rawCode: "MATU-PACK-300A",
        clientRequestId: "req-1",
        redeemedCodeKeys: {},
      }).status,
      401
    );

    assert.equal(
      evaluateRedeemCode({
        isLoggedIn: true,
        rawCode: "MATU-PRO-BLOCKED",
        clientRequestId: "req-2",
        redeemedCodeKeys: {},
      }).status,
      403
    );

    const first = evaluateRedeemCode({
      isLoggedIn: true,
      rawCode: "matu-pack-300a",
      clientRequestId: "req-3",
      redeemedCodeKeys: {},
    });
    assert.equal(first.ok, true);
    assert.equal(first.redeemedCode, "MATU-PACK-300A");

    const replay = evaluateRedeemCode({
      isLoggedIn: true,
      rawCode: "MATU-PACK-300A",
      clientRequestId: "req-3",
      redeemedCodeKeys: { "req-3": "MATU-PACK-300A" },
    });
    assert.equal(replay.ok, true);
    assert.equal(replay.redeemedCode, undefined);

    const conflict = evaluateRedeemCode({
      isLoggedIn: true,
      rawCode: "MATU-PACK-300A",
      clientRequestId: "req-4",
      redeemedCodeKeys: { "req-3": "MATU-PACK-300A" },
    });
    assert.equal(conflict.status, 409);
  });
});
