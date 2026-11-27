import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getPublicSqlCurriculum } from "../src/lib/curriculum-server.ts";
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
});