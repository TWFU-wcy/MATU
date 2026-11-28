import crypto from "node:crypto";
import { LlmClientError, resolveLlmConfig, type SupportedUserProvider } from "../../lib/server/llm-client.ts";
import {
  extractClientIp,
  getServerRateLimiter,
  GUEST_QUOTA_COOKIE_NAME,
  GUEST_SID_COOKIE_NAME,
  parseCookieHeader,
  signGuestQuotaToken,
  verifyGuestQuotaToken,
} from "../../lib/server/rate-limit.ts";
import {
  resolveTeachingContext,
  runSocraticTurn,
  SocraticEngineError,
  type ChatHistoryTurn,
  type CodeSandboxContext,
  type DynamicNodeContext,
} from "../../lib/server/socratic-engine.ts";

interface ChatRequestPayload {
  clientRequestId?: unknown;
  mode?: unknown;
  nodeCode?: unknown;
  questionId?: unknown;
  message?: unknown;
  history?: unknown;
  noProgressCount?: unknown;
  tier3Confirmed?: unknown;
  usedTurns?: unknown;
  nodeContext?: unknown;
  codeContext?: unknown;
  userApiKey?: unknown;
  userProvider?: unknown;
  locale?: unknown;
}

function parseUserProvider(raw: unknown): SupportedUserProvider | undefined {
  if (raw === "dashscope" || raw === "deepseek") return raw;
  return undefined;
}

function parseHistory(raw: unknown): ChatHistoryTurn[] {
  if (!Array.isArray(raw)) return [];
  const items: ChatHistoryTurn[] = [];
  for (const entry of raw.slice(-6)) {
    if (!entry || typeof entry !== "object") continue;
    const rec = entry as Record<string, unknown>;
    if (
      (rec.role === "user" || rec.role === "assistant") &&
      typeof rec.content === "string" &&
      rec.content.trim().length > 0
    ) {
      items.push({ role: rec.role, content: rec.content.trim().slice(0, 800) });
    }
  }
  return items;
}

function parseNodeContext(raw: unknown): DynamicNodeContext | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const rec = raw as Record<string, unknown>;
  if (typeof rec.nodeTitle !== "string" || typeof rec.promptToStudent !== "string") {
    return undefined;
  }
  return {
    domainTitle: typeof rec.domainTitle === "string" ? rec.domainTitle.slice(0, 120) : undefined,
    nodeTitle: rec.nodeTitle.slice(0, 200),
    coreObjectives: Array.isArray(rec.coreObjectives)
      ? rec.coreObjectives
          .filter((v): v is string => typeof v === "string")
          .slice(0, 8)
          .map((v) => v.slice(0, 300))
      : undefined,
    dialectNotes: typeof rec.dialectNotes === "string" ? rec.dialectNotes.slice(0, 1000) : undefined,
    checkType:
      rec.checkType === "concept" ||
      rec.checkType === "boundary" ||
      rec.checkType === "application"
        ? rec.checkType
        : undefined,
    promptToStudent: rec.promptToStudent.slice(0, 2000),
    misconceptionKey:
      typeof rec.misconceptionKey === "string" ? rec.misconceptionKey.slice(0, 80) : undefined,
    misconceptionSummary:
      typeof rec.misconceptionSummary === "string"
        ? rec.misconceptionSummary.slice(0, 500)
        : undefined,
    completesNodeOnPass: Boolean(rec.completesNodeOnPass),
  };
}

function parseCodeContext(raw: unknown): CodeSandboxContext | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const rec = raw as Record<string, unknown>;
  return {
    language: typeof rec.language === "string" ? rec.language.slice(0, 40) : undefined,
    code: typeof rec.code === "string" ? rec.code.slice(0, 8000) : undefined,
    output: typeof rec.output === "string" ? rec.output.slice(0, 4000) : undefined,
    error: typeof rec.error === "string" ? rec.error.slice(0, 2000) : undefined,
  };
}

function buildCookieHeader(
  name: string,
  value: string,
  maxAgeSec: number,
  secure: boolean
): string {
  return `${name}=${encodeURIComponent(value)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAgeSec}${secure ? "; Secure" : ""}`;
}

function formatSseEvent(event: string, data: unknown): Uint8Array {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  return new TextEncoder().encode(payload);
}

function resolveRequestModelName(
  override: { userApiKey: string; userProvider?: SupportedUserProvider } | undefined
): string | undefined {
  try {
    return resolveLlmConfig(override).model;
  } catch (err) {
    if (err instanceof LlmClientError) return undefined;
    throw err;
  }
}

export async function handleChatRequest(request: Request): Promise<Response> {
  let body: ChatRequestPayload;
  try {
    body = (await request.json()) as ChatRequestPayload;
  } catch {
    return Response.json(
      { error: { code: "INVALID_JSON", message: "请求体必须是合法 JSON。" } },
      { status: 400 }
    );
  }

  const nodeCode = typeof body.nodeCode === "string" ? body.nodeCode.trim().slice(0, 80) : "";
  const questionId = typeof body.questionId === "string" ? body.questionId.trim().slice(0, 80) : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const mode = body.mode === "review" ? "review" : "learn";
  const locale = body.locale === "en" ? "en" : "zh";

  if (!nodeCode || !questionId || !message) {
    return Response.json(
      { error: { code: "MISSING_FIELDS", message: "请提供有效的学习节点、题目与回答内容。" } },
      { status: 400 }
    );
  }

  if (message.length > 4000) {
    return Response.json(
      { error: { code: "MESSAGE_TOO_LONG", message: "单次回答长度不能超过 4000 字符。" } },
      { status: 400 }
    );
  }

  // Validate teaching context early before reserving quota or opening SSE
  let teachingCtx;
  try {
    teachingCtx = resolveTeachingContext({
      nodeCode,
      questionId,
      mode,
      nodeContext: parseNodeContext(body.nodeContext),
    });
  } catch (err) {
    const safeMsg =
      err instanceof SocraticEngineError ? err.safeMessage : "节点上下文校验失败。";
    return Response.json(
      { error: { code: "INVALID_CONTEXT", message: safeMsg } },
      { status: 400 }
    );
  }

  const limiter = getServerRateLimiter();
  const cookies = parseCookieHeader(request.headers.get("cookie"));
  const existingSid = cookies[GUEST_SID_COOKIE_NAME];
  const guestSid =
    existingSid && /^[a-zA-Z0-9_-]{12,64}$/.test(existingSid)
      ? existingSid
      : crypto.randomUUID().replace(/-/g, "");
  const isNewSid = guestSid !== existingSid;

  const headerToken = request.headers.get("x-matu-guest-token");
  const cookieToken = cookies[GUEST_QUOTA_COOKIE_NAME];
  const verifiedHeader = verifyGuestQuotaToken(headerToken, limiter.config.signingSecret);
  const verifiedCookie = verifyGuestQuotaToken(cookieToken, limiter.config.signingSecret);
  const verifiedGuestTokenTurns = Math.max(
    verifiedHeader?.usedTurns ?? 0,
    verifiedCookie?.usedTurns ?? 0
  );

  // Optional BYOK fallback: pass-through ONLY, NEVER logged or persisted
  const userApiKey =
    typeof body.userApiKey === "string" && body.userApiKey.trim().length > 0
      ? body.userApiKey.trim()
      : undefined;
  const userProvider = parseUserProvider(body.userProvider);

  const clientUsedTurns =
    typeof body.usedTurns === "number" && Number.isFinite(body.usedTurns) && body.usedTurns >= 0
      ? Math.floor(body.usedTurns)
      : 0;

  const ip = extractClientIp(request.headers);
  const reservation = limiter.reserve({
    scope: "chat",
    ip,
    guestSid,
    clientUsedTurns,
    verifiedGuestTokenTurns,
    hasUserApiKey: Boolean(userApiKey),
  });

  if (!reservation.ok) {
    const headers = new Headers({ "Content-Type": "application/json; charset=utf-8" });
    if (reservation.retryAfterSec) {
      headers.set("Retry-After", String(reservation.retryAfterSec));
    }
    return new Response(
      JSON.stringify({
        error: {
          code: reservation.code,
          message: reservation.message,
          retryAfterSec: reservation.retryAfterSec,
          remainingGuestTurns: reservation.remainingGuestTurns,
          guestMaxTurns: reservation.guestMaxTurns,
        },
      }),
      { status: reservation.status, headers }
    );
  }

  const requestId = `req-${crypto.randomUUID().slice(0, 12)}`;
  const resolvedModel = resolveRequestModelName(
    userApiKey ? { userApiKey, userProvider } : undefined
  );
  const clientRequestId =
    typeof body.clientRequestId === "string" && body.clientRequestId.trim().length > 0
      ? body.clientRequestId.trim().slice(0, 80)
      : requestId;
  const userMessageId = `msg-${crypto.randomUUID().slice(0, 12)}`;
  const noProgressCount =
    typeof body.noProgressCount === "number" && Number.isFinite(body.noProgressCount)
      ? Math.max(0, Math.min(20, Math.floor(body.noProgressCount)))
      : 0;
  const tier3Confirmed = body.tier3Confirmed === true;
  const history = parseHistory(body.history);
  const codeContext = parseCodeContext(body.codeContext);

  const sseHeaders = new Headers({
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  if (isNewSid) {
    sseHeaders.append(
      "Set-Cookie",
      buildCookieHeader(
        GUEST_SID_COOKIE_NAME,
        guestSid,
        60 * 60 * 24 * 30,
        new URL(request.url).protocol === "https:" ||
          request.headers.get("x-forwarded-proto") === "https"
      )
    );
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const safeEnqueue = (event: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(formatSseEvent(event, data));
        } catch {
          closed = true;
        }
      };
      const safeClose = () => {
        if (closed) return;
        closed = true;
        try {
          controller.close();
        } catch {
          // Stream already closed by client disconnect
        }
      };

      const abortController = new AbortController();
      const onRequestAbort = () => {
        abortController.abort(new Error("client_disconnected"));
      };
      if (request.signal.aborted) {
        onRequestAbort();
      } else {
        request.signal.addEventListener("abort", onRequestAbort, { once: true });
      }

      try {
        safeEnqueue("request", {
          requestId,
          clientRequestId,
          userMessageId,
          nodeCode: teachingCtx.nodeCode,
          questionId: teachingCtx.questionId,
          mode: teachingCtx.mode,
          remainingGuestTurns: reservation.remainingGuestTurns,
          guestMaxTurns: reservation.guestMaxTurns,
          usingUserApiKey: Boolean(userApiKey),
          model: resolvedModel,
        });

        const turnResult = await runSocraticTurn({
          ctx: teachingCtx,
          userMessageId,
          userMessage: message,
          history,
          noProgressCount,
          tier3Confirmed,
          locale,
          codeContext,
          llmOverride: userApiKey ? { userApiKey, userProvider } : undefined,
          signal: abortController.signal,
          onFragment: (delta) => {
            safeEnqueue("fragment", { requestId, delta });
          },
        });

        limiter.settle(reservation.lease, turnResult.usage);

        const guestQuotaToken = userApiKey
          ? undefined
          : signGuestQuotaToken(
              reservation.usedGuestTurnsAfter,
              limiter.config.signingSecret
            );

        safeEnqueue("completed", {
          requestId,
          clientRequestId,
          userMessageId,
          assessment: turnResult.assessment,
          effectiveHintTier: turnResult.effectiveHintTier,
          misconceptions: turnResult.misconceptions,
          reply: turnResult.reply,
          usage: turnResult.usage,
          model: turnResult.model,
          remainingGuestTurns: reservation.remainingGuestTurns,
          guestMaxTurns: reservation.guestMaxTurns,
          guestQuotaToken,
        });
      } catch (err) {
        limiter.release(reservation.lease);

        let code = "INTERNAL_ERROR";
        let safeMessage = "导师响应中断，本次额度已自动释放，请稍后重试。";

        if (err instanceof SocraticEngineError) {
          code = err.code;
          safeMessage = err.safeMessage;
        } else if (err instanceof LlmClientError) {
          code = err.code;
          safeMessage = err.safeMessage;
        }

        const restoredRemaining = userApiKey
          ? reservation.remainingGuestTurns
          : Math.min(reservation.guestMaxTurns, reservation.remainingGuestTurns + 1);

        if (!abortController.signal.aborted) {
          safeEnqueue("failed", {
            requestId,
            clientRequestId,
            code,
            message: safeMessage,
            quotaReleased: true,
            remainingGuestTurns: restoredRemaining,
            guestMaxTurns: reservation.guestMaxTurns,
          });
        }
      } finally {
        request.signal.removeEventListener("abort", onRequestAbort);
        safeClose();
      }
    },
    cancel() {
      limiter.release(reservation.lease);
    },
  });

  return new Response(stream, { status: 200, headers: sseHeaders });
}
