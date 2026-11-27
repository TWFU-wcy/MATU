import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  evaluatePresetAnswer,
  getOnboardingDomainById,
  ONBOARDING_DOMAIN_GROUPS,
  ONBOARDING_DOMAIN_IDS,
  ONBOARDING_DOMAINS,
} from "../src/lib/onboarding-domains.ts";
import {
  createGuestBalances,
  GUEST_DEFAULT_TRIAL_TURNS,
} from "../src/lib/domain-logic.ts";
import { getPublicSqlCurriculum } from "../src/lib/curriculum-server.ts";
import { createMatuMockStore } from "../src/lib/state/matu-store.ts";

describe("14-domain preset diagnostic bank integrity", () => {
  it("contains all 14 required mainstream domains with valid groups and sandbox modes", () => {
    assert.equal(ONBOARDING_DOMAINS.length, 14);
    const ids = ONBOARDING_DOMAINS.map((d) => d.id);
    assert.deepEqual(ids, [...ONBOARDING_DOMAIN_IDS]);
    assert.equal(new Set(ids).size, 14);

    const validGroups = new Set<string>(ONBOARDING_DOMAIN_GROUPS);
    const validModes = new Set(["sql", "js", "python", "ai-dry-run"]);

    for (const domain of ONBOARDING_DOMAINS) {
      assert.equal(validGroups.has(domain.group), true, `Invalid group for ${domain.id}`);
      assert.equal(validModes.has(domain.sandboxMode), true, `Invalid sandboxMode for ${domain.id}`);
      assert.ok(domain.title.trim().length > 0);
      assert.ok(domain.tagline.trim().length > 0);
      assert.ok(domain.scenario.trim().length > 0);
      assert.ok(domain.language.trim().length > 0);
      assert.equal(getOnboardingDomainById(domain.id)?.title, domain.title);
    }
  });

  it("provides 3 tiered questions (concept/boundary/application) per domain with consistent sample answers", () => {
    const seenQuestionIds = new Set<string>();

    for (const domain of ONBOARDING_DOMAINS) {
      assert.equal(domain.questions.length, 3, `${domain.id} must have 3 questions`);
      assert.deepEqual(
        domain.questions.map((q) => q.checkType),
        ["concept", "boundary", "application"],
        `${domain.id} checkTypes must be concept -> boundary -> application`
      );

      for (const q of domain.questions) {
        assert.equal(seenQuestionIds.has(q.id), false, `Duplicate question id ${q.id}`);
        seenQuestionIds.add(q.id);

        assert.equal(q.options.length, 4, `${q.id} must have 4 options`);
        assert.ok(q.correctOptionIndex >= 0 && q.correctOptionIndex <= 3);
        assert.ok(q.prompt.trim().length > 10);
        assert.ok(q.referenceTag.trim().length > 3);
        assert.ok(q.sampleBeginnerAnswer.trim().length > 5);
        assert.ok(q.sampleProficientAnswer.trim().length > 5);

        assert.equal(
          evaluatePresetAnswer(q, q.sampleProficientAnswer),
          true,
          `${q.id} proficient sample must evaluate true`
        );
        assert.equal(
          evaluatePresetAnswer(q, q.sampleBeginnerAnswer),
          false,
          `${q.id} beginner sample must evaluate false`
        );
        assert.equal(
          evaluatePresetAnswer(q, q.options[q.correctOptionIndex]),
          true,
          `${q.id} correct option must evaluate true`
        );
        const expectedLetter = ["A", "B", "C", "D"][q.correctOptionIndex];
        assert.ok(
          q.sampleProficientAnswer.startsWith(`${expectedLetter}.`),
          `${q.id} sampleProficientAnswer must start with ${expectedLetter}.`
        );
      }

      const uniqueIndices = new Set(domain.questions.map((q) => q.correctOptionIndex));
      assert.equal(
        uniqueIndices.size,
        3,
        `${domain.id} 3 diagnostic questions should have 3 distinct correct option indices`
      );
    }

    assert.equal(seenQuestionIds.size, 42);
  });
});

describe("competition guest store & dynamic roadmap state", () => {
  it("initializes guest mode with 15 free turns and onboarding gate enabled", () => {
    assert.equal(GUEST_DEFAULT_TRIAL_TURNS, 15);
    const guestBalances = createGuestBalances();
    const trial = guestBalances.find((b) => b.kind === "trial");
    assert.equal(trial?.available, 15);

    const store = createMatuMockStore(getPublicSqlCurriculum());
    const snap = store.getClientSnapshot();
    assert.equal(snap.auth.isLoggedIn, true);
    assert.equal(snap.learn.hasCompletedOnboarding, false);
    assert.equal(snap.learn.guestMaxTurns, 15);
    assert.equal(snap.wallet.balances.find((b) => b.kind === "trial")?.available, 15);
  });

  it("applies dynamic roadmap, keeps BYOK key out of snapshot, and preserves quota on reset", () => {
    const store = createMatuMockStore(getPublicSqlCurriculum());

    store.adapter.learn.applyCustomRoadmap({
      domainId: "python",
      domainTitle: "Python 编程与工程",
      diagnosisSummary: "已掌握基础列表语义，建议从 PY02 默认参数陷阱开始。",
      sandboxMode: "python",
      sandboxLanguage: "python",
      recommendedStartNodeCode: "PY02",
      track: {
        slug: "python-engineering",
        title: "Python 编程与工程",
        version: "1",
        dialectPolicy: "Python 3.11 标准语义",
      },
      nodes: [
        {
          code: "PY01",
          slug: "py01-objects",
          title: "对象与引用",
          orderIndex: 1,
          prerequisites: [],
          coreObjectives: ["区分可变与不可变对象"],
          dialectNotes: "Python 3.11",
        },
        {
          code: "PY02",
          slug: "py02-defaults",
          title: "默认可变参数陷阱",
          orderIndex: 2,
          prerequisites: ["PY01"],
          coreObjectives: ["掌握默认参数定义期求值机制"],
          dialectNotes: "Python 3.11",
        },
      ],
      nodeProgress: {
        PY01: {
          nodeCode: "PY01",
          status: "mastered",
          conceptPassed: true,
          boundaryPassed: true,
          applicationPassed: true,
          masteryScore: 100,
          assistanceLevel: 0,
          needsIndependentCheck: false,
          lastAssistedQuestionId: null,
          nextReviewAt: null,
        },
        PY02: {
          nodeCode: "PY02",
          status: "learning",
          conceptPassed: false,
          boundaryPassed: false,
          applicationPassed: false,
          masteryScore: 0,
          assistanceLevel: 0,
          needsIndependentCheck: false,
          lastAssistedQuestionId: null,
          nextReviewAt: null,
        },
      },
      questionsByNode: {
        PY01: [
          { questionId: "PY01-c1", checkType: "concept", promptToStudent: "解释可变对象" },
        ],
        PY02: [
          { questionId: "PY02-c1", checkType: "concept", promptToStudent: "解释默认参数陷阱" },
        ],
      },
      starterCodeByNode: {
        PY01: "a = [1, 2]\nprint(a)",
        PY02: "def f(x=None):\n  return x or []",
      },
    });

    const afterApply = store.getClientSnapshot();
    assert.equal(afterApply.learn.hasCompletedOnboarding, true);
    assert.equal(afterApply.learn.activeNodeCode, "PY02");
    assert.equal(afterApply.learn.sandboxMode, "python");
    assert.equal(afterApply.learn.starterCodeByNode.PY02.includes("def f"), true);

    // BYOK key must live only in memory closure and never appear in snapshot serialization
    store.adapter.learn.setUserApiKey("sk-secret-memory-only-test", "deepseek");
    const withKeySnap = store.getClientSnapshot();
    assert.equal(withKeySnap.learn.hasUserApiKey, true);
    assert.equal(withKeySnap.learn.userProvider, "deepseek");
    assert.equal(JSON.stringify(withKeySnap).includes("sk-secret-memory-only-test"), false);
    assert.equal(store.adapter.learn.getUserApiKeyConfig().userApiKey, "sk-secret-memory-only-test");

    store.adapter.learn.clearUserApiKey();
    assert.equal(store.getClientSnapshot().learn.hasUserApiKey, false);

    // Resetting roadmap re-enables onboarding wizard cleanly
    store.adapter.learn.resetRoadmap();
    assert.equal(store.getClientSnapshot().learn.hasCompletedOnboarding, false);
  });
});
