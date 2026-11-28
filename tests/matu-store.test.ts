import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getPublicSqlCurriculum } from "../src/lib/curriculum-server.ts";
import {
  buildReviewHintScaffold,
  buildReviewSampleAnswer,
  getMistakeLabel,
} from "../src/lib/review-sample-answers.ts";
import { createMatuMockStore } from "../src/lib/state/matu-store.ts";

interface SseEvent {
  event: string;
  data: Record<string, unknown>;
}

function sseResponse(events: SseEvent[]): Response {
  const body = events
    .map(({ event, data }) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
    .join("");
  return new Response(body, {
    status: 200,
    headers: { "Content-Type": "text/event-stream; charset=utf-8" },
  });
}

function stubFetch(events: SseEvent[]): void {
  Object.assign(globalThis, {
    fetch: (async () => sseResponse(events)) as typeof fetch,
  });
}

function restoreFetch(original: typeof fetch): void {
  Object.assign(globalThis, { fetch: original });
}

function passEvents(remainingGuestTurns: number): SseEvent[] {
  return [
    { event: "fragment", data: { delta: "正在核对你的三值逻辑推导……" } },
    {
      event: "completed",
      data: {
        assessment: { result: "pass", rationale: "已正确区分 UNKNOWN 与 TRUE" },
        reply: "通过：你已经真正理解 NULL 比较的语义。",
        remainingGuestTurns,
        guestMaxTurns: 15,
        misconceptions: [],
      },
    },
  ];
}

function failEvents(remainingGuestTurns: number): SseEvent[] {
  return [
    {
      event: "completed",
      data: {
        assessment: { result: "fail", rationale: "仍未说清 WHERE 的保留规则" },
        reply: "再想想：WHERE 只保留判断为 TRUE 的行。",
        remainingGuestTurns,
        guestMaxTurns: 15,
        misconceptions: [{ key: "null_equals_null", summary: "依旧混淆 UNKNOWN 与 FALSE" }],
      },
    },
  ];
}

type Store = ReturnType<typeof createMatuMockStore>;

function trialBalance(store: Store) {
  const bal = store.getClientSnapshot().wallet.balances.find((b) => b.kind === "trial");
  assert.ok(bal, "trial balance should exist");
  return bal;
}

function seedSample(store: Store): string {
  const seed = store.adapter.review.seedSampleMisconception();
  assert.equal(seed.ok, true);
  const sample = store.getClientSnapshot().review.misconceptions[0];
  assert.ok(sample, "sample misconception should be injected");
  return sample.id;
}

describe("seedSampleMisconception", () => {
  it("injects the SQL03 null_equals_null sample as due today", () => {
    const store = createMatuMockStore(getPublicSqlCurriculum());
    assert.equal(store.getClientSnapshot().review.misconceptions.length, 0);

    const seed = store.adapter.review.seedSampleMisconception();
    assert.equal(seed.ok, true);

    const list = store.getClientSnapshot().review.misconceptions;
    assert.equal(list.length, 1);
    assert.equal(list[0].nodeCode, "SQL03");
    assert.equal(list[0].mistakeKey, "null_equals_null");
    assert.equal(list[0].reviewStage, 1);
    assert.equal(list[0].isDueToday, true);
    assert.equal(list[0].nextReviewDate, "今日到期");
    assert.ok(list[0].nodeTitle.length > 0);
    assert.ok(list[0].questionPrompt.length > 0);
  });

  it("blocks duplicate injection of the same SQL03 sample", () => {
    const store = createMatuMockStore(getPublicSqlCurriculum());
    assert.equal(store.adapter.review.seedSampleMisconception().ok, true);

    const duplicate = store.adapter.review.seedSampleMisconception();
    assert.equal(duplicate.ok, false);
    assert.match(duplicate.message, /已在待复习列表中/);
    assert.equal(store.getClientSnapshot().review.misconceptions.length, 1);
  });
});

describe("submitReviewWithAI SSE branches", () => {
  it("advances 1 → 3 → 7 → 14 on completed pass and syncs the shared guest turns", async () => {
    const originalFetch = globalThis.fetch;
    try {
      const store = createMatuMockStore(getPublicSqlCurriculum());
      const misconceptionId = seedSample(store);

      const expected = [
        { remaining: 14, stage: 3, date: "3 天后" },
        { remaining: 13, stage: 7, date: "7 天后" },
        { remaining: 12, stage: 14, date: "14 天后" },
        { remaining: 11, stage: 14, date: "14 天后" },
      ];

      for (const step of expected) {
        stubFetch(passEvents(step.remaining));
        const result = await store.adapter.review.submitReviewWithAI(misconceptionId, "我的复查作答");
        assert.equal(result.ok, true);
        assert.equal(result.verdict, "pass");

        const snap = store.getClientSnapshot();
        const item = snap.review.misconceptions.find((m) => m.id === misconceptionId);
        assert.ok(item);
        assert.equal(item.reviewStage, step.stage);
        assert.equal(item.nextReviewDate, step.date);
        assert.equal(item.isDueToday, false);
        assert.equal(snap.review.activeReview?.status, "completed");
        assert.equal(snap.review.activeReview?.verdict, "pass");
        assert.equal(snap.review.activeReview?.submittedAnswer, "我的复查作答");
        assert.equal(snap.review.activeReview?.nextStage, step.stage);
        assert.equal(snap.review.activeReview?.nextReviewDate, step.date);

        const trial = trialBalance(store);
        assert.equal(trial.reserved, 0);
        assert.equal(trial.available, step.remaining);
      }

      assert.equal(store.getClientSnapshot().learn.guestTurnsUsed, 4);
    } finally {
      restoreFetch(originalFetch);
    }
  });

  it("resets the schedule to next day and rolls back applicationPassed on completed fail", async () => {
    const originalFetch = globalThis.fetch;
    try {
      const store = createMatuMockStore(getPublicSqlCurriculum());
      const misconceptionId = seedSample(store);

      stubFetch(passEvents(14));
      const passed = await store.adapter.review.submitReviewWithAI(misconceptionId, "正确解释 UNKNOWN 语义");
      assert.equal(passed.verdict, "pass");

      // 模拟此前应用维度已通过，验证失败复查会回退证据
      const before = store.getClientSnapshot();
      before.learn.nodeProgress.SQL03 = {
        ...before.learn.nodeProgress.SQL03,
        applicationPassed: true,
        masteryScore: 70,
      };

      stubFetch(failEvents(13));
      const failed = await store.adapter.review.submitReviewWithAI(misconceptionId, "我只知道 NULL 不等于 NULL");
      assert.equal(failed.ok, true);
      assert.equal(failed.verdict, "fail");

      const snap = store.getClientSnapshot();
      const item = snap.review.misconceptions.find((m) => m.id === misconceptionId);
      assert.ok(item);
      assert.equal(item.reviewStage, 1);
      assert.equal(item.nextReviewDate, "次日");
      assert.equal(item.isDueToday, false);

      const progress = snap.learn.nodeProgress.SQL03;
      assert.equal(progress.applicationPassed, false);
      assert.equal(progress.nextReviewAt, "次日");
      assert.equal(snap.review.activeReview?.verdict, "fail");
      assert.equal(trialBalance(store).available, 13);
      assert.equal(trialBalance(store).reserved, 0);
    } finally {
      restoreFetch(originalFetch);
    }
  });

  it("releases the reservation when the stream emits a failed event", async () => {
    const originalFetch = globalThis.fetch;
    try {
      const store = createMatuMockStore(getPublicSqlCurriculum());
      const misconceptionId = seedSample(store);

      stubFetch([
        { event: "fragment", data: { delta: "复查中……" } },
        {
          event: "failed",
          data: {
            code: "MODEL_ERROR",
            message: "模型超时，请重试。",
            quotaReleased: true,
            remainingGuestTurns: 15,
          },
        },
      ]);

      const result = await store.adapter.review.submitReviewWithAI(misconceptionId, "我的复查作答");
      assert.equal(result.ok, false);
      assert.equal(result.code, 502);
      assert.equal(result.errorCode, "MODEL_ERROR");

      const snap = store.getClientSnapshot();
      assert.equal(snap.review.activeReview?.status, "failed");
      assert.equal(snap.review.activeReview?.error, "模型超时，请重试。");
      const trial = trialBalance(store);
      assert.equal(trial.available, 15);
      assert.equal(trial.reserved, 0);

      const item = snap.review.misconceptions.find((m) => m.id === misconceptionId);
      assert.ok(item);
      assert.equal(item.reviewStage, 1);
      assert.equal(item.isDueToday, true);
    } finally {
      restoreFetch(originalFetch);
    }
  });

  it("releases the reservation when the stream ends without a terminal event", async () => {
    const originalFetch = globalThis.fetch;
    try {
      const store = createMatuMockStore(getPublicSqlCurriculum());
      const misconceptionId = seedSample(store);

      stubFetch([{ event: "fragment", data: { delta: "只收到半截答复" } }]);

      const result = await store.adapter.review.submitReviewWithAI(misconceptionId, "我的复查作答");
      assert.equal(result.ok, false);
      assert.equal(result.code, 502);
      assert.equal(result.errorCode, "INCOMPLETE_STREAM");

      const snap = store.getClientSnapshot();
      assert.equal(snap.review.activeReview?.status, "failed");
      assert.equal(snap.review.activeReview?.verdict, null);
      const trial = trialBalance(store);
      assert.equal(trial.available, 15);
      assert.equal(trial.reserved, 0);
    } finally {
      restoreFetch(originalFetch);
    }
  });

  it("assigns distinct review prompts when multiple misconceptions occur in one learn turn", async () => {
    const originalFetch = globalThis.fetch;
    try {
      const store = createMatuMockStore(getPublicSqlCurriculum());
      stubFetch([
        {
          event: "completed",
          data: {
            assessment: { result: "fail", rationale: "暴露两个不同误区" },
            reply: "请再思考主键的唯一性与非空性。",
            remainingGuestTurns: 14,
            guestMaxTurns: 15,
            misconceptions: [
              { key: "pk_not_unique", summary: "误以为姓名可以作为主键" },
              { key: "pk_nullable", summary: "忽略主键必须 NOT NULL" },
            ],
          },
        },
      ]);

      const res = await store.adapter.learn.sendLearnMessage("用 name 当主键就行");
      assert.equal(res.ok, true);

      const list = store.getClientSnapshot().review.misconceptions;
      assert.equal(list.length, 2);
      assert.notEqual(
        list[0].questionPrompt,
        list[1].questionPrompt,
        "different misconception cards should receive different review questions"
      );
    } finally {
      restoreFetch(originalFetch);
    }
  });
});

describe("buildReviewSampleAnswer completeness", () => {
  it("includes both IS NOT NULL and inequality condition for email != 'a@x.com' non-null prompts", () => {
    const ans = buildReviewSampleAnswer({
      mistakeKey: "null_equals_null",
      summary: "曾漏掉 NULL 比较判断",
      questionPrompt: "写出找出 email 不是 'a@x.com' 且 email 不为空的用户",
    });
    assert.equal(ans.isExactMatch, true);
    assert.match(ans.text, /email\s+IS\s+NOT\s+NULL/i);
    assert.match(ans.text, /email\s*<>\s*'a@x\.com'/i);
  });

  it("matches curated devices/status and returns scaffold for unknown dynamic prompts", () => {
    const devAns = buildReviewSampleAnswer({
      mistakeKey: "null_equals_null",
      summary: "漏掉 status IS NULL",
      questionPrompt: "表 devices(id, owner, status) 请写出查询状态不是 online（含 NULL）的 SQL",
    });
    assert.equal(devAns.isExactMatch, true);
    assert.match(devAns.text, /status\s*<>\s*'online'\s+OR\s+status\s+IS\s+NULL/i);

    const unknownAns = buildReviewSampleAnswer({
      mistakeKey: "docker_layer_cache",
      summary: "COPY 顺序导致缓存失效",
      questionPrompt: "优化一段自定义 Dockerfile 构建层缓存顺序",
    });
    assert.equal(unknownAns.isExactMatch, false);
  });

  it("marks completesNodeOnPass and unlocks downstream node when reaching 100/100 mastery", async () => {
    const curriculum = getPublicSqlCurriculum();
    const store = createMatuMockStore(curriculum);
    const originalFetch = globalThis.fetch;
    const seenCompletesFlags: boolean[] = [];

    globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? "{}")) as {
        nodeContext?: { completesNodeOnPass?: boolean };
      };
      seenCompletesFlags.push(Boolean(body.nodeContext?.completesNodeOnPass));
      return sseResponse(passEvents(12));
    }) as typeof fetch;

    try {
      // Pass concept (0), boundary (1), application (2) on SQL01
      store.adapter.learn.setActiveQuestionIndex(0);
      await store.adapter.learn.sendLearnMessage("NULL 是未知值，必须用 IS NULL");
      store.adapter.learn.setActiveQuestionIndex(1);
      await store.adapter.learn.sendLearnMessage("需要补 OR status IS NULL");
      store.adapter.learn.setActiveQuestionIndex(2);
      await store.adapter.learn.sendLearnMessage("WHERE email IS NOT NULL AND email <> 'a@x.com'");

      assert.deepEqual(seenCompletesFlags, [false, false, true]);
      const snap = store.getClientSnapshot();
      assert.equal(snap.learn.nodeProgress.SQL01.masteryScore, 100);
      assert.equal(snap.learn.nodeProgress.SQL01.status, "mastered");
      assert.equal(snap.learn.nodeProgress.SQL02.status, "learning");
      const selectRes = store.adapter.learn.selectNode("SQL02");
      assert.equal(selectRes.ok, true);
      assert.equal(store.getClientSnapshot().learn.activeNodeCode, "SQL02");
    } finally {
      restoreFetch(originalFetch);
    }
  });
});

describe("quota reservation consistency on cancel / reset / refresh", () => {
  function pendingFetch(): void {
    globalThis.fetch = ((_url: string | URL | Request, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(new DOMException("Aborted", "AbortError"));
        });
      })) as typeof fetch;
  }

  it("refunds by request-time reservation even if BYOK key is set mid-flight", async () => {
    const originalFetch = globalThis.fetch;
    const store = createMatuMockStore(getPublicSqlCurriculum());
    pendingFetch();
    try {
      const pending = store.adapter.learn.sendLearnMessage("NULL 比较会得到 UNKNOWN");
      assert.equal(trialBalance(store).reserved, 1);
      assert.equal(trialBalance(store).available, 14);

      store.adapter.learn.setUserApiKey("sk-test-mid-flight");
      store.adapter.learn.cancelInFlightRequest();
      const res = await pending;
      assert.equal(res.code, 499);
      assert.equal(trialBalance(store).reserved, 0);
      assert.equal(trialBalance(store).available, 15);
    } finally {
      restoreFetch(originalFetch);
    }
  });

  it("does not refund a BYOK request when the key is cleared mid-flight", async () => {
    const originalFetch = globalThis.fetch;
    const store = createMatuMockStore(getPublicSqlCurriculum());
    pendingFetch();
    try {
      store.adapter.learn.setUserApiKey("sk-test-byok");
      const pending = store.adapter.learn.sendLearnMessage("用 IS NULL 判断");
      assert.equal(trialBalance(store).reserved, 0);
      assert.equal(trialBalance(store).available, 15);

      store.adapter.learn.clearUserApiKey();
      store.adapter.learn.cancelInFlightRequest();
      const res = await pending;
      assert.equal(res.code, 499);
      assert.equal(trialBalance(store).reserved, 0);
      assert.equal(trialBalance(store).available, 15);
    } finally {
      restoreFetch(originalFetch);
    }
  });

  it("cancelling a learn request leaves an in-flight review untouched", async () => {
    const originalFetch = globalThis.fetch;
    const store = createMatuMockStore(getPublicSqlCurriculum());
    const misconceptionId = seedSample(store);
    pendingFetch();
    try {
      const reviewPending = store.adapter.review.submitReviewWithAI(misconceptionId, "复查作答");
      const learnPending = store.adapter.learn.sendLearnMessage("我的学习作答");
      assert.equal(trialBalance(store).reserved, 2);
      assert.equal(trialBalance(store).available, 13);

      store.adapter.learn.cancelInFlightRequest();
      const learnRes = await learnPending;
      assert.equal(learnRes.code, 499);

      const snap = store.getClientSnapshot();
      assert.equal(snap.review.activeReview?.status, "running");
      assert.equal(trialBalance(store).reserved, 1);
      assert.equal(trialBalance(store).available, 14);

      store.adapter.review.cancelReview();
      const reviewRes = await reviewPending;
      assert.equal(reviewRes.code, 499);
      assert.equal(trialBalance(store).reserved, 0);
      assert.equal(trialBalance(store).available, 15);
    } finally {
      restoreFetch(originalFetch);
    }
  });

  it("resetRoadmap releases the dangling learn reservation", async () => {
    const originalFetch = globalThis.fetch;
    const store = createMatuMockStore(getPublicSqlCurriculum());
    pendingFetch();
    try {
      const pending = store.adapter.learn.sendLearnMessage("我的作答");
      assert.equal(trialBalance(store).reserved, 1);

      store.adapter.learn.resetRoadmap();
      const res = await pending;
      assert.equal(res.code, 499);

      const snap = store.getClientSnapshot();
      assert.equal(snap.learn.activeRequest, null);
      assert.equal(snap.learn.hasCompletedOnboarding, false);
      assert.equal(trialBalance(store).reserved, 0);
      assert.equal(trialBalance(store).available, 15);
      assert.equal(
        snap.learn.messages.some((m) => m.status === "streaming_draft"),
        false
      );
    } finally {
      restoreFetch(originalFetch);
    }
  });

  it("persisted snapshot never keeps streaming_draft messages across refresh", async () => {
    const originalFetch = globalThis.fetch;
    const originalWindow = (globalThis as { window?: unknown }).window;
    const storageMap = new Map<string, string>();
    Object.assign(globalThis, {
      window: {
        sessionStorage: {
          getItem: (k: string) => storageMap.get(k) ?? null,
          setItem: (k: string, v: string) => storageMap.set(k, v),
          removeItem: (k: string) => storageMap.delete(k),
        },
      },
    });
    const store = createMatuMockStore(getPublicSqlCurriculum());
    pendingFetch();
    try {
      const pending = store.adapter.learn.sendLearnMessage("刷新前的作答");
      assert.equal(store.getClientSnapshot().learn.activeRequest?.status, "running");

      const savedRaw = [...storageMap.values()].find((v) => v.includes("刷新前的作答"));
      assert.ok(savedRaw, "snapshot should be persisted");
      const saved = JSON.parse(savedRaw) as {
        learn: { messages: Array<{ status: string }> };
      };
      assert.equal(
        saved.learn.messages.some((m) => m.status === "streaming_draft"),
        false
      );

      store.adapter.learn.cancelInFlightRequest();
      await pending;

      const restored = createMatuMockStore(getPublicSqlCurriculum());
      const restoredSnap = restored.getClientSnapshot();
      assert.equal(
        restoredSnap.learn.messages.some((m) => m.status === "streaming_draft"),
        false
      );
      assert.equal(trialBalance(restored).reserved, 0);
    } finally {
      restoreFetch(originalFetch);
      if (originalWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        Object.assign(globalThis, { window: originalWindow });
      }
    }
  });
});

describe("Stage 5 review scaffold, mistake labels, and cancelReview", () => {
  it("maps internal mistakeKeys into readable Chinese labels and builds spoiler-free scaffolds", () => {
    assert.equal(getMistakeLabel("null_equals_null"), "NULL 等值比较误区");
    assert.equal(getMistakeLabel("unknown_custom_error"), "待巩固盲区");

    const scaffold = buildReviewHintScaffold({
      mistakeKey: "null_equals_null",
      summary: "混淆了 = NULL 与 IS NULL",
      questionPrompt: "表 users(id, email) 找出未填邮箱的用户",
    });
    assert.match(scaffold, /思路步骤 1/);
    assert.match(scaffold, /思路步骤 3/);
    assert.equal(/SELECT\s+id\s+FROM\s+users/i.test(scaffold), false);
  });

  it("cancels in-flight review via cancelReview, releases quota, and keeps schedule unchanged", async () => {
    const originalFetch = globalThis.fetch;
    const store = createMatuMockStore(getPublicSqlCurriculum());
    const misconceptionId = seedSample(store);

    globalThis.fetch = ((_url: string | URL | Request, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(new DOMException("Aborted", "AbortError"));
        });
      })) as typeof fetch;

    try {
      const pending = store.adapter.review.submitReviewWithAI(misconceptionId, "我的测试作答");
      assert.equal(store.getClientSnapshot().review.activeReview?.status, "running");
      assert.equal(store.getClientSnapshot().review.activeReview?.submittedAnswer, "我的测试作答");
      assert.equal(trialBalance(store).reserved, 1);
      assert.equal(trialBalance(store).available, 14);

      store.adapter.review.cancelReview();
      const res = await pending;
      assert.equal(res.ok, false);
      assert.equal(res.code, 499);

      const after = store.getClientSnapshot();
      assert.equal(after.review.activeReview, null);
      assert.equal(trialBalance(store).reserved, 0);
      assert.equal(trialBalance(store).available, 15);
      const item = after.review.misconceptions.find((m) => m.id === misconceptionId);
      assert.equal(item?.isDueToday, true);
      assert.equal(item?.reviewStage, 1);
    } finally {
      restoreFetch(originalFetch);
    }
  });
});