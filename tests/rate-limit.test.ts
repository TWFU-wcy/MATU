import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildThinkingControlFields,
  createChatCompletion,
  resolveLlmConfig,
  sanitizeSecretText,
} from "../src/lib/server/llm-client.ts";
import {
  estimateUsageCostCny,
  getShanghaiDayKey,
  ServerRateLimiter,
  signGuestQuotaToken,
  verifyGuestQuotaToken,
} from "../src/lib/server/rate-limit.ts";

describe("LLM config resolution & secret sanitization", () => {
  it("resolves DashScope defaults with MODEL_API_KEY and falls back to DEEPSEEK_API_KEY", () => {
    const dashCfg = resolveLlmConfig({}, { MODEL_API_KEY: "sk-dash-demo" });
    assert.equal(dashCfg.baseUrl, "https://dashscope.aliyuncs.com/compatible-mode/v1");
    assert.equal(dashCfg.model, "qwen-plus");
    assert.equal(dashCfg.isUserKey, false);

    const dsCfg = resolveLlmConfig({}, { DEEPSEEK_API_KEY: "sk-ds-demo" });
    assert.equal(dsCfg.baseUrl, "https://api.deepseek.com");
    assert.equal(dsCfg.model, "deepseek-chat");
    assert.equal(dsCfg.isUserKey, false);

    const byokCfg = resolveLlmConfig(
      { userApiKey: "sk-user-byok-key", userProvider: "deepseek" },
      { MODEL_API_KEY: "sk-server-key" }
    );
    assert.equal(byokCfg.apiKey, "sk-user-byok-key");
    assert.equal(byokCfg.baseUrl, "https://api.deepseek.com");
    assert.equal(byokCfg.isUserKey, true);
  });

  it("redacts API keys and bearer tokens from diagnostic strings", () => {
    const raw = "Authorization: Bearer sk-abc1234567890 failed with api_key=secret-xyz";
    const safe = sanitizeSecretText(raw);
    assert.equal(safe.includes("sk-abc1234567890"), false);
    assert.equal(safe.includes("secret-xyz"), false);
    assert.equal(safe.includes("[REDACTED]"), true);
  });

  it("disables thinking by default for hybrid thinking models on Aliyun/Qianwen endpoints", async () => {
    assert.deepEqual(
      buildThinkingControlFields(
        {
          baseUrl: "https://maas.qianwenaiapi.com/compatible-mode/v1",
          model: "deepseek-v4.1-flash-1017",
        },
        {}
      ),
      { enable_thinking: false }
    );
    assert.deepEqual(
      buildThinkingControlFields(
        {
          baseUrl: "https://api.deepseek.com",
          model: "deepseek-v4.1-flash-1017",
        },
        {}
      ),
      { reasoning_effort: "none" }
    );
    assert.deepEqual(
      buildThinkingControlFields(
        {
          baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
          model: "qwen-plus",
        },
        {}
      ),
      {}
    );

    let capturedBody: Record<string, unknown> | null = null;
    await createChatCompletion({
      messages: [{ role: "user", content: "hi" }],
      config: {
        apiKey: "sk-test-only",
        baseUrl: "https://maas.qianwenaiapi.com/compatible-mode/v1",
        model: "deepseek-v4.1-flash-1017",
        timeoutMs: 5000,
        isUserKey: false,
      },
      fetchImpl: async (_url, init) => {
        capturedBody = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
        return Response.json({ choices: [{ message: { content: "{}" } }] });
      },
    });
    assert.equal(capturedBody?.["enable_thinking"], false);
  });
});

describe("Guest quota HMAC token signing & verification", () => {
  it("verifies authentic tokens and rejects tampered payload or signature", () => {
    const secret = "test-signing-secret-123";
    const token = signGuestQuotaToken(7, secret, 1_700_000_000_000);
    const verified = verifyGuestQuotaToken(token, secret);
    assert.deepEqual(verified, { v: 1, usedTurns: 7, updatedAt: 1_700_000_000_000 });

    // Tamper payload to pretend usedTurns = 0
    const [, sig] = token.split(".");
    const forgedPayload = Buffer.from(
      JSON.stringify({ v: 1, usedTurns: 0, updatedAt: 1_700_000_000_000 }),
      "utf8"
    ).toString("base64url");
    assert.equal(verifyGuestQuotaToken(`${forgedPayload}.${sig}`, secret), null);
    assert.equal(verifyGuestQuotaToken(token, "wrong-secret"), null);
    assert.equal(verifyGuestQuotaToken("malformed-token", secret), null);
  });
});

describe("ServerRateLimiter", () => {
  it("enforces guest 15-turn strict cap and prevents client-side reset tampering", () => {
    let now = Date.UTC(2026, 10, 27, 4, 0, 0);
    const limiter = new ServerRateLimiter(
      {
        guestMaxTurns: 15,
        ipWindowMax: 50,
        ipDailyChatMax: 50,
        dailyGlobalBudgetCny: 100,
      },
      () => now
    );

    for (let i = 0; i < 15; i++) {
      // Even if client claims usedTurns=0, server sid tracks actual turns
      const res = limiter.reserve({
        scope: "chat",
        ip: "10.0.0.1",
        guestSid: "guest-session-alpha",
        clientUsedTurns: 0,
      });
      assert.equal(res.ok, true);
      if (res.ok) {
        assert.equal(res.remainingGuestTurns, 14 - i);
        limiter.settle(res.lease, { promptTokens: 500, completionTokens: 200 });
      }
      now += 1000;
    }

    const blocked = limiter.reserve({
      scope: "chat",
      ip: "10.0.0.2",
      guestSid: "guest-session-alpha",
      clientUsedTurns: 0,
    });
    assert.equal(blocked.ok, false);
    if (!blocked.ok) {
      assert.equal(blocked.status, 402);
      assert.equal(blocked.code, "GUEST_QUOTA_EXCEEDED");
      assert.equal(blocked.remainingGuestTurns, 0);
    }

    // Even with a fresh sid, verified signed token from prior turns blocks bypass
    const blockedByToken = limiter.reserve({
      scope: "chat",
      ip: "10.0.0.3",
      guestSid: "guest-session-new",
      clientUsedTurns: 0,
      verifiedGuestTokenTurns: 15,
    });
    assert.equal(blockedByToken.ok, false);
    if (!blockedByToken.ok) {
      assert.equal(blockedByToken.status, 402);
      assert.equal(blockedByToken.code, "GUEST_QUOTA_EXCEEDED");
    }
  });

  it("enforces single-IP sliding window and daily caps for chat and onboarding", () => {
    let now = Date.UTC(2026, 10, 27, 4, 0, 0);
    const limiter = new ServerRateLimiter(
      {
        guestMaxTurns: 15,
        ipWindowMs: 60_000,
        ipWindowMax: 2,
        ipDailyChatMax: 3,
        ipDailyOnboardingMax: 2,
        dailyGlobalBudgetCny: 100,
      },
      () => now
    );

    const r1 = limiter.reserve({ scope: "chat", ip: "192.168.1.10" });
    const r2 = limiter.reserve({ scope: "chat", ip: "192.168.1.10" });
    assert.equal(r1.ok, true);
    assert.equal(r2.ok, true);

    const burstBlocked = limiter.reserve({ scope: "chat", ip: "192.168.1.10" });
    assert.equal(burstBlocked.ok, false);
    if (!burstBlocked.ok) {
      assert.equal(burstBlocked.status, 429);
      assert.equal(burstBlocked.code, "IP_RATE_LIMITED");
      assert.ok((burstBlocked.retryAfterSec ?? 0) > 0);
    }

    // Advance past sliding window -> 3rd chat succeeds, 4th hits daily chat cap
    now += 61_000;
    const r3 = limiter.reserve({ scope: "chat", ip: "192.168.1.10" });
    assert.equal(r3.ok, true);
    const dailyBlocked = limiter.reserve({ scope: "chat", ip: "192.168.1.10" });
    assert.equal(dailyBlocked.ok, false);
    if (!dailyBlocked.ok) {
      assert.equal(dailyBlocked.status, 429);
      assert.equal(dailyBlocked.code, "IP_DAILY_LIMIT_EXCEEDED");
    }

    // Onboarding has separate daily counter
    now += 61_000;
    assert.equal(limiter.reserve({ scope: "onboarding", ip: "192.168.1.10" }).ok, true);
    assert.equal(limiter.reserve({ scope: "onboarding", ip: "192.168.1.10" }).ok, true);
    now += 61_000;
    const onboardingBlocked = limiter.reserve({ scope: "onboarding", ip: "192.168.1.10" });
    assert.equal(onboardingBlocked.ok, false);
    if (!onboardingBlocked.ok) {
      assert.equal(onboardingBlocked.code, "IP_DAILY_LIMIT_EXCEEDED");
    }
  });

  it("trips global daily CNY budget breaker, rolls back on release, and resets next Shanghai day", () => {
    // 2026-11-27 23:55 Asia/Shanghai = 2026-11-27 15:55 UTC
    let now = Date.UTC(2026, 10, 27, 15, 55, 0);
    assert.equal(getShanghaiDayKey(now), "2026-11-27");

    const limiter = new ServerRateLimiter(
      {
        guestMaxTurns: 15,
        ipWindowMax: 20,
        ipDailyChatMax: 20,
        dailyGlobalBudgetCny: 0.03,
        estimatedChatCostCny: 0.02,
      },
      () => now
    );

    const first = limiter.reserve({ scope: "chat", ip: "10.0.1.1", guestSid: "sid-1" });
    assert.equal(first.ok, true);

    // Second reservation would push reservedCost to 0.04 > 0.03 -> tripped
    const tripped = limiter.reserve({ scope: "chat", ip: "10.0.1.2", guestSid: "sid-2" });
    assert.equal(tripped.ok, false);
    if (!tripped.ok) {
      assert.equal(tripped.status, 503);
      assert.equal(tripped.code, "DAILY_BUDGET_EXCEEDED");
    }

    // Releasing first reservation restores both budget and guest turn count
    if (first.ok) {
      limiter.release(first.lease);
    }
    assert.equal(limiter.getBudgetSnapshot().reservedCny, 0);

    const retry = limiter.reserve({ scope: "chat", ip: "10.0.1.1", guestSid: "sid-1" });
    assert.equal(retry.ok, true);
    if (retry.ok) {
      assert.equal(retry.remainingGuestTurns, 14);
      const settled = limiter.settle(retry.lease, { promptTokens: 2000, completionTokens: 1500 });
      assert.ok(settled > 0.02);
    }

    // Next call trips daily budget
    const trippedAfterSettle = limiter.reserve({ scope: "chat", ip: "10.0.1.3" });
    assert.equal(trippedAfterSettle.ok, false);

    // Advance 10 minutes past Shanghai midnight -> 2026-11-28 -> daily budget resets
    now += 10 * 60_000;
    assert.equal(getShanghaiDayKey(now), "2026-11-28");
    const nextDay = limiter.reserve({ scope: "chat", ip: "10.0.1.3" });
    assert.equal(nextDay.ok, true);
  });

  it("allows userApiKey fallback to bypass guest 15-turn cap and server CNY budget", () => {
    const limiter = new ServerRateLimiter({
      guestMaxTurns: 15,
      dailyGlobalBudgetCny: 0.001,
      estimatedChatCostCny: 0.02,
      ipWindowMax: 5,
    });

    const withoutKey = limiter.reserve({
      scope: "chat",
      ip: "10.0.2.1",
      clientUsedTurns: 15,
      hasUserApiKey: false,
    });
    assert.equal(withoutKey.ok, false);

    const withKey = limiter.reserve({
      scope: "chat",
      ip: "10.0.2.1",
      clientUsedTurns: 15,
      hasUserApiKey: true,
    });
    assert.equal(withKey.ok, true);
    if (withKey.ok) {
      assert.equal(withKey.lease.hasUserApiKey, true);
      assert.equal(withKey.lease.reservedCostCny, 0);
      assert.equal(limiter.settle(withKey.lease, { promptTokens: 1000, completionTokens: 500 }), 0);
    }
  });

  it("estimates token cost with cache hit discount and fallback", () => {
    const cfg = {
      inputCostPer1kTokensCny: 0.004,
      outputCostPer1kTokensCny: 0.012,
      estimatedChatCostCny: 0.018,
    };
    const noUsage = estimateUsageCostCny(undefined, cfg);
    assert.equal(noUsage, 0.018);

    const uncached = estimateUsageCostCny(
      { promptTokens: 1000, completionTokens: 500, cacheHitTokens: 0 },
      cfg
    );
    const cached = estimateUsageCostCny(
      { promptTokens: 1000, completionTokens: 500, cacheHitTokens: 800 },
      cfg
    );
    assert.equal(uncached, 0.01);
    assert.ok(cached < uncached);
  });
});
