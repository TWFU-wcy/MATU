import crypto from "node:crypto";
import type { LlmUsage } from "./llm-client.ts";

export type RateLimitScope = "chat" | "onboarding";

export type RateLimitRejectCode =
  | "GUEST_QUOTA_EXCEEDED"
  | "IP_RATE_LIMITED"
  | "IP_DAILY_LIMIT_EXCEEDED"
  | "DAILY_BUDGET_EXCEEDED";

export interface RateLimiterConfig {
  guestMaxTurns: number;
  dailyGlobalBudgetCny: number;
  ipWindowMs: number;
  ipWindowMax: number;
  ipDailyChatMax: number;
  ipDailyOnboardingMax: number;
  userKeyIpWindowMax: number;
  inputCostPer1kTokensCny: number;
  outputCostPer1kTokensCny: number;
  estimatedChatCostCny: number;
  estimatedOnboardingCostCny: number;
  signingSecret: string;
}

export interface RateLimitReserveInput {
  scope: RateLimitScope;
  ip: string;
  guestSid?: string;
  clientUsedTurns?: number;
  verifiedGuestTokenTurns?: number;
  hasUserApiKey?: boolean;
}

export interface RateLimitLease {
  id: string;
  scope: RateLimitScope;
  ip: string;
  guestSid: string | null;
  dayKey: string;
  hasUserApiKey: boolean;
  reservedCostCny: number;
  timestampMs: number;
  settled: boolean;
  released: boolean;
}

export interface RateLimitAllowedResult {
  ok: true;
  lease: RateLimitLease;
  guestMaxTurns: number;
  usedGuestTurnsAfter: number;
  remainingGuestTurns: number;
}

export interface RateLimitRejectedResult {
  ok: false;
  status: 402 | 429 | 503;
  code: RateLimitRejectCode;
  message: string;
  retryAfterSec?: number;
  guestMaxTurns: number;
  remainingGuestTurns: number;
}

export type RateLimitReserveResult = RateLimitAllowedResult | RateLimitRejectedResult;

export interface GuestQuotaTokenPayload {
  v: 1;
  usedTurns: number;
  updatedAt: number;
}

export const GUEST_QUOTA_COOKIE_NAME = "matu_guest_quota";
export const GUEST_SID_COOKIE_NAME = "matu_guest_sid";

// Runtime-neutral base64url helpers so the same code runs in Next's Node runtime and the
// Qoder Sites edge (Deno) Function without depending on Node's Buffer global.
function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(value: string): Uint8Array {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString("hex");

function readPositiveInt(value: string | undefined, fallback: number, min = 1): number {
  if (!value) return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < min) return fallback;
  return Math.floor(parsed);
}

function readPositiveFloat(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return parsed;
}

export function loadRateLimiterConfig(
  env: Record<string, string | undefined> = process.env
): RateLimiterConfig {
  const signingSeed =
    env.GUEST_QUOTA_SECRET?.trim() ||
    env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    env.MODEL_API_KEY?.trim() ||
    env.DEEPSEEK_API_KEY?.trim() ||
    EPHEMERAL_FALLBACK_SECRET;

  // Derive an isolated HMAC signing key so raw env secrets are never directly used as token MAC key
  const signingSecret = crypto
    .createHash("sha256")
    .update(`matu-guest-quota-v1:${signingSeed}`)
    .digest("hex");

  return {
    guestMaxTurns: readPositiveInt(env.GUEST_MAX_TURNS, 15, 1),
    dailyGlobalBudgetCny: readPositiveFloat(env.DAILY_GLOBAL_BUDGET_CNY, 20),
    ipWindowMs: readPositiveInt(env.RATE_LIMIT_IP_WINDOW_MS, 60_000, 1_000),
    ipWindowMax: readPositiveInt(env.RATE_LIMIT_IP_WINDOW_MAX, 10, 1),
    ipDailyChatMax: readPositiveInt(env.RATE_LIMIT_IP_DAILY_CHAT_MAX, 25, 1),
    ipDailyOnboardingMax: readPositiveInt(env.RATE_LIMIT_IP_DAILY_ONBOARDING_MAX, 12, 1),
    userKeyIpWindowMax: 30,
    inputCostPer1kTokensCny: 0.004,
    outputCostPer1kTokensCny: 0.012,
    estimatedChatCostCny: 0.018,
    estimatedOnboardingCostCny: 0.015,
    signingSecret,
  };
}

/**
 * 返回上海时间（UTC+8）自然日键 YYYY-MM-DD，用于日预算与单 IP 每日上限重置。
 */
export function getShanghaiDayKey(nowMs: number = Date.now()): string {
  const shanghaiMs = nowMs + 8 * 60 * 60 * 1000;
  return new Date(shanghaiMs).toISOString().slice(0, 10);
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first && first.length <= 64) return first;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp && realIp.length <= 64) return realIp;
  const cfIp = headers.get("cf-connecting-ip")?.trim();
  if (cfIp && cfIp.length <= 64) return cfIp;
  return "127.0.0.1";
}

export function parseCookieHeader(cookieHeader: string | null): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(";")) {
    const eqIdx = part.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key) {
      result[key] = decodeURIComponent(val);
    }
  }
  return result;
}

export function signGuestQuotaToken(
  usedTurns: number,
  secret: string,
  nowMs: number = Date.now()
): string {
  const payload: GuestQuotaTokenPayload = {
    v: 1,
    usedTurns: Math.max(0, Math.floor(usedTurns)),
    updatedAt: Math.floor(nowMs),
  };
  const encoded = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const sig = bytesToBase64Url(crypto.createHmac("sha256", secret).update(encoded).digest());
  return `${encoded}.${sig}`;
}

export function verifyGuestQuotaToken(
  token: string | undefined | null,
  secret: string
): GuestQuotaTokenPayload | null {
  if (!token || typeof token !== "string") return null;
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0 || dotIdx === token.length - 1) return null;

  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expectedSig = bytesToBase64Url(
    crypto.createHmac("sha256", secret).update(encoded).digest()
  );

  const sigBuf = new TextEncoder().encode(sig);
  const expectedBuf = new TextEncoder().encode(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      new TextDecoder().decode(base64UrlToBytes(encoded))
    ) as Partial<GuestQuotaTokenPayload>;
    if (
      parsed.v !== 1 ||
      typeof parsed.usedTurns !== "number" ||
      !Number.isInteger(parsed.usedTurns) ||
      parsed.usedTurns < 0 ||
      typeof parsed.updatedAt !== "number"
    ) {
      return null;
    }
    return {
      v: 1,
      usedTurns: parsed.usedTurns,
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return null;
  }
}

export function estimateUsageCostCny(
  usage: Partial<LlmUsage> | undefined,
  config: Pick<
    RateLimiterConfig,
    "inputCostPer1kTokensCny" | "outputCostPer1kTokensCny" | "estimatedChatCostCny"
  >,
  fallbackCostCny?: number
): number {
  const prompt = typeof usage?.promptTokens === "number" && usage.promptTokens > 0 ? usage.promptTokens : 0;
  const completion =
    typeof usage?.completionTokens === "number" && usage.completionTokens > 0
      ? usage.completionTokens
      : 0;
  if (prompt === 0 && completion === 0) {
    return fallbackCostCny ?? config.estimatedChatCostCny;
  }
  const cacheHit =
    typeof usage?.cacheHitTokens === "number" && usage.cacheHitTokens > 0
      ? Math.min(usage.cacheHitTokens, prompt)
      : 0;
  const uncachedPrompt = prompt - cacheHit;
  const inputCost =
    ((uncachedPrompt + cacheHit * 0.2) / 1000) * config.inputCostPer1kTokensCny;
  const outputCost = (completion / 1000) * config.outputCostPer1kTokensCny;
  return Number(Math.max(0.0001, inputCost + outputCost).toFixed(6));
}

interface DailyIpCounters {
  chat: number;
  onboarding: number;
}

export class ServerRateLimiter {
  readonly config: RateLimiterConfig;
  private readonly nowFn: () => number;
  private readonly windowHits = new Map<string, number[]>();
  private readonly dailyIpCounts = new Map<string, DailyIpCounters>();
  private readonly guestTurnsBySid = new Map<string, number>();
  private budgetDayKey: string;
  private spentBudgetCny = 0;
  private reservedBudgetCny = 0;

  constructor(config: Partial<RateLimiterConfig> = {}, nowFn: () => number = () => Date.now()) {
    this.config = { ...loadRateLimiterConfig(), ...config };
    this.nowFn = nowFn;
    this.budgetDayKey = getShanghaiDayKey(this.nowFn());
  }

  private rollDayIfNeeded(nowMs: number): string {
    const dayKey = getShanghaiDayKey(nowMs);
    if (dayKey !== this.budgetDayKey) {
      this.budgetDayKey = dayKey;
      this.spentBudgetCny = 0;
      this.reservedBudgetCny = 0;
      this.dailyIpCounts.clear();
    }
    return dayKey;
  }

  private pruneWindow(ip: string, nowMs: number): number[] {
    const cutoff = nowMs - this.config.ipWindowMs;
    const hits = this.windowHits.get(ip) ?? [];
    const active = hits.filter((ts) => ts > cutoff);
    if (active.length === 0) {
      this.windowHits.delete(ip);
    } else {
      this.windowHits.set(ip, active);
    }
    return active;
  }

  private getDailyIpCounter(dayKey: string, ip: string): DailyIpCounters {
    const key = `${dayKey}:${ip}`;
    let counter = this.dailyIpCounts.get(key);
    if (!counter) {
      counter = { chat: 0, onboarding: 0 };
      this.dailyIpCounts.set(key, counter);
    }
    return counter;
  }

  getBudgetSnapshot(): {
    dayKey: string;
    spentCny: number;
    reservedCny: number;
    limitCny: number;
  } {
    const dayKey = this.rollDayIfNeeded(this.nowFn());
    return {
      dayKey,
      spentCny: Number(this.spentBudgetCny.toFixed(6)),
      reservedCny: Number(this.reservedBudgetCny.toFixed(6)),
      limitCny: this.config.dailyGlobalBudgetCny,
    };
  }

  reserve(input: RateLimitReserveInput): RateLimitReserveResult {
    const nowMs = this.nowFn();
    const dayKey = this.rollDayIfNeeded(nowMs);
    const hasUserApiKey = Boolean(input.hasUserApiKey);

    const sidUsed = input.guestSid ? (this.guestTurnsBySid.get(input.guestSid) ?? 0) : 0;
    const clientUsed =
      typeof input.clientUsedTurns === "number" &&
      Number.isFinite(input.clientUsedTurns) &&
      input.clientUsedTurns >= 0
        ? Math.floor(input.clientUsedTurns)
        : 0;
    const tokenUsed =
      typeof input.verifiedGuestTokenTurns === "number" &&
      Number.isFinite(input.verifiedGuestTokenTurns) &&
      input.verifiedGuestTokenTurns >= 0
        ? Math.floor(input.verifiedGuestTokenTurns)
        : 0;
    const effectiveGuestUsed = Math.max(sidUsed, clientUsed, tokenUsed);
    const remainingBefore = Math.max(0, this.config.guestMaxTurns - effectiveGuestUsed);

    // 1. Sliding-window burst guard (generous for BYOK, strict for server key)
    const activeHits = this.pruneWindow(input.ip, nowMs);
    const windowCap = hasUserApiKey ? this.config.userKeyIpWindowMax : this.config.ipWindowMax;
    if (activeHits.length >= windowCap) {
      const oldest = activeHits[0] ?? nowMs;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + this.config.ipWindowMs - nowMs) / 1000));
      return {
        ok: false,
        status: 429,
        code: "IP_RATE_LIMITED",
        message: `请求过于频繁，请 ${retryAfterSec} 秒后再试。`,
        retryAfterSec,
        guestMaxTurns: this.config.guestMaxTurns,
        remainingGuestTurns: remainingBefore,
      };
    }

    // BYOK fallback: bypass guest 15-turn cap, daily IP quota, and server CNY budget
    if (hasUserApiKey) {
      activeHits.push(nowMs);
      this.windowHits.set(input.ip, activeHits);
      return {
        ok: true,
        lease: {
          id: crypto.randomUUID(),
          scope: input.scope,
          ip: input.ip,
          guestSid: null,
          dayKey,
          hasUserApiKey: true,
          reservedCostCny: 0,
          timestampMs: nowMs,
          settled: false,
          released: false,
        },
        guestMaxTurns: this.config.guestMaxTurns,
        usedGuestTurnsAfter: effectiveGuestUsed,
        remainingGuestTurns: remainingBefore,
      };
    }

    // 2. Guest 15-turn strict cap (applies to core chat turns)
    if (input.scope === "chat" && effectiveGuestUsed >= this.config.guestMaxTurns) {
      return {
        ok: false,
        status: 402,
        code: "GUEST_QUOTA_EXCEEDED",
        message: `未登录访客免费体验额度（${this.config.guestMaxTurns} 轮）已用完。可折叠填入自备 API Key 继续体验（仅当次透传，不落盘）。`,
        guestMaxTurns: this.config.guestMaxTurns,
        remainingGuestTurns: 0,
      };
    }

    // 3. Per-IP daily cap
    const dailyCounter = this.getDailyIpCounter(dayKey, input.ip);
    const dailyCap =
      input.scope === "chat" ? this.config.ipDailyChatMax : this.config.ipDailyOnboardingMax;
    const currentDailyCount = input.scope === "chat" ? dailyCounter.chat : dailyCounter.onboarding;
    if (currentDailyCount >= dailyCap) {
      return {
        ok: false,
        status: 429,
        code: "IP_DAILY_LIMIT_EXCEEDED",
        message:
          input.scope === "chat"
            ? "当前网络今日免费体验次数已达上限，可填入自备 API Key 继续或明日再试。"
            : "当前网络今日路线定制次数已达上限，可直接使用预设领域或明日再试。",
        guestMaxTurns: this.config.guestMaxTurns,
        remainingGuestTurns: remainingBefore,
      };
    }

    // 4. Global daily CNY budget circuit breaker
    const estimatedCost =
      input.scope === "chat"
        ? this.config.estimatedChatCostCny
        : this.config.estimatedOnboardingCostCny;
    if (this.spentBudgetCny + this.reservedBudgetCny + estimatedCost > this.config.dailyGlobalBudgetCny) {
      return {
        ok: false,
        status: 503,
        code: "DAILY_BUDGET_EXCEEDED",
        message: "平台今日免费算力预算已触发熔断保护，可折叠填入自备 API Key 继续或明日再试。",
        guestMaxTurns: this.config.guestMaxTurns,
        remainingGuestTurns: remainingBefore,
      };
    }

    // Atomically commit reservation
    activeHits.push(nowMs);
    this.windowHits.set(input.ip, activeHits);
    if (input.scope === "chat") {
      dailyCounter.chat += 1;
      if (input.guestSid) {
        this.guestTurnsBySid.set(input.guestSid, effectiveGuestUsed + 1);
      }
    } else {
      dailyCounter.onboarding += 1;
    }
    this.reservedBudgetCny += estimatedCost;

    const usedAfter = input.scope === "chat" ? effectiveGuestUsed + 1 : effectiveGuestUsed;
    const remainingAfter = Math.max(0, this.config.guestMaxTurns - usedAfter);

    return {
      ok: true,
      lease: {
        id: crypto.randomUUID(),
        scope: input.scope,
        ip: input.ip,
        guestSid: input.guestSid ?? null,
        dayKey,
        hasUserApiKey: false,
        reservedCostCny: estimatedCost,
        timestampMs: nowMs,
        settled: false,
        released: false,
      },
      guestMaxTurns: this.config.guestMaxTurns,
      usedGuestTurnsAfter: usedAfter,
      remainingGuestTurns: remainingAfter,
    };
  }

  settle(lease: RateLimitLease, usage?: Partial<LlmUsage>): number {
    if (lease.settled || lease.released) return 0;
    lease.settled = true;
    if (lease.hasUserApiKey) return 0;

    const currentDay = this.rollDayIfNeeded(this.nowFn());
    const actualCost = estimateUsageCostCny(usage, this.config, lease.reservedCostCny);
    if (lease.dayKey === currentDay) {
      this.reservedBudgetCny = Math.max(0, this.reservedBudgetCny - lease.reservedCostCny);
      this.spentBudgetCny += actualCost;
    }
    return actualCost;
  }

  release(lease: RateLimitLease): void {
    if (lease.settled || lease.released) return;
    lease.released = true;
    if (lease.hasUserApiKey) return;

    const currentDay = this.rollDayIfNeeded(this.nowFn());
    if (lease.dayKey === currentDay) {
      this.reservedBudgetCny = Math.max(0, this.reservedBudgetCny - lease.reservedCostCny);
      const dailyCounter = this.dailyIpCounts.get(`${lease.dayKey}:${lease.ip}`);
      if (dailyCounter) {
        if (lease.scope === "chat") {
          dailyCounter.chat = Math.max(0, dailyCounter.chat - 1);
        } else {
          dailyCounter.onboarding = Math.max(0, dailyCounter.onboarding - 1);
        }
      }
    }

    if (lease.scope === "chat" && lease.guestSid) {
      const current = this.guestTurnsBySid.get(lease.guestSid) ?? 0;
      this.guestTurnsBySid.set(lease.guestSid, Math.max(0, current - 1));
    }
  }
}

const GLOBAL_LIMITER_KEY = "__matuServerRateLimiter";

export function getServerRateLimiter(): ServerRateLimiter {
  const g = globalThis as Record<string, unknown>;
  if (!(g[GLOBAL_LIMITER_KEY] instanceof ServerRateLimiter)) {
    g[GLOBAL_LIMITER_KEY] = new ServerRateLimiter();
  }
  return g[GLOBAL_LIMITER_KEY] as ServerRateLimiter;
}
