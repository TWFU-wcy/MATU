import {
  createChatCompletion,
  extractJsonFromText,
  LlmClientError,
  type SupportedUserProvider,
} from "@/lib/server/llm-client";
import {
  buildGenerateQuizPrompts,
  buildGenerateRoadmapPrompts,
  validateAndNormalizeRoadmap,
  validateGeneratedQuiz,
  type OnboardingQuizAnswer,
  type SandboxMode,
} from "@/lib/server/onboarding-schemas";
import { extractClientIp, getServerRateLimiter } from "@/lib/server/rate-limit";
import type { CheckType } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface OnboardingRequestPayload {
  action?: unknown;
  domainInput?: unknown;
  domainId?: unknown;
  domainTitle?: unknown;
  sandboxMode?: unknown;
  language?: unknown;
  quizAnswers?: unknown;
  learnerGoal?: unknown;
  userApiKey?: unknown;
  userProvider?: unknown;
}

function parseUserProvider(raw: unknown): SupportedUserProvider | undefined {
  if (raw === "dashscope" || raw === "deepseek") return raw;
  return undefined;
}

function parseSandboxMode(raw: unknown): SandboxMode | undefined {
  if (raw === "sql" || raw === "js" || raw === "python" || raw === "ai-dry-run") return raw;
  return undefined;
}

function parseQuizAnswers(raw: unknown): OnboardingQuizAnswer[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 5) return null;
  const result: OnboardingQuizAnswer[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    const rec = item as Record<string, unknown>;
    const checkType: CheckType =
      rec.checkType === "concept" ||
      rec.checkType === "boundary" ||
      rec.checkType === "application"
        ? rec.checkType
        : i === 0
          ? "concept"
          : i === 1
            ? "boundary"
            : "application";
    const prompt = typeof rec.prompt === "string" ? rec.prompt.trim() : "";
    const userAnswer = typeof rec.userAnswer === "string" ? rec.userAnswer.trim() : "";
    if (!prompt || !userAnswer) return null;
    result.push({
      questionId:
        typeof rec.questionId === "string" && rec.questionId.trim()
          ? rec.questionId.trim().slice(0, 64)
          : `quiz-${i + 1}`,
      checkType,
      prompt: prompt.slice(0, 600),
      userAnswer: userAnswer.slice(0, 800),
      isCorrectHint: typeof rec.isCorrectHint === "boolean" ? rec.isCorrectHint : undefined,
    });
  }
  return result;
}

export async function POST(request: Request): Promise<Response> {
  let body: OnboardingRequestPayload;
  try {
    body = (await request.json()) as OnboardingRequestPayload;
  } catch {
    return Response.json(
      { error: { code: "INVALID_JSON", message: "请求体必须是合法 JSON。" } },
      { status: 400 }
    );
  }

  const action = body.action;
  if (action !== "generate_quiz" && action !== "generate_roadmap") {
    return Response.json(
      {
        error: {
          code: "INVALID_ACTION",
          message: "不支持的 onboarding 操作类型，仅支持 generate_quiz 或 generate_roadmap。",
        },
      },
      { status: 400 }
    );
  }

  // Optional BYOK fallback: pass-through ONLY, NEVER logged or persisted
  const userApiKey =
    typeof body.userApiKey === "string" && body.userApiKey.trim().length > 0
      ? body.userApiKey.trim()
      : undefined;
  const userProvider = parseUserProvider(body.userProvider);

  // Validate action-specific inputs before reserving rate-limit budget
  if (action === "generate_quiz") {
    const domainInput = typeof body.domainInput === "string" ? body.domainInput.trim() : "";
    if (!domainInput || domainInput.length > 80) {
      return Response.json(
        { error: { code: "INVALID_DOMAIN", message: "请输入 1~80 字的自定义学习领域。" } },
        { status: 400 }
      );
    }

    const limiter = getServerRateLimiter();
    const ip = extractClientIp(request.headers);
    const reservation = limiter.reserve({
      scope: "onboarding",
      ip,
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
          },
        }),
        { status: reservation.status, headers }
      );
    }

    try {
      const prompts = buildGenerateQuizPrompts(domainInput);
      const completion = await createChatCompletion({
        messages: [
          { role: "system", content: prompts.system },
          { role: "user", content: prompts.user },
        ],
        temperature: 0.3,
        maxTokens: 2000,
        responseFormat: "json_object",
        override: userApiKey ? { userApiKey, userProvider } : undefined,
        signal: request.signal,
      });

      let parsed: unknown;
      try {
        parsed = extractJsonFromText(completion.content);
      } catch (parseErr) {
        console.warn("[onboarding] generate_quiz JSON parse failed:", {
          len: completion.content.length,
          reason: parseErr instanceof Error ? parseErr.message : "parse_error",
        });
        limiter.release(reservation.lease);
        return Response.json(
          {
            error: {
              code: "INVALID_QUIZ_JSON",
              message: "AI 生成的摸底题格式未完整闭合，请重试一次。",
            },
          },
          { status: 502 }
        );
      }
      const validated = validateGeneratedQuiz(parsed, domainInput);
      if (!validated.ok) {
        console.warn("[onboarding] generate_quiz schema rejected:", validated.reason);
        limiter.release(reservation.lease);
        return Response.json(
          {
            error: {
              code: "INVALID_QUIZ_SCHEMA",
              message: "摸底题生成结果未通过结构校验，请点击重试。",
            },
          },
          { status: 502 }
        );
      }

      limiter.settle(reservation.lease, completion.usage);
      return Response.json({
        action: "generate_quiz",
        quiz: validated.value,
        usage: completion.usage,
      });
    } catch (err) {
      limiter.release(reservation.lease);
      if (err instanceof LlmClientError) {
        return Response.json(
          { error: { code: err.code, message: err.safeMessage } },
          { status: err.httpStatus }
        );
      }
      return Response.json(
        {
          error: {
            code: "ONBOARDING_FAILED",
            message: "生成摸底题失败，请稍后重试。",
          },
        },
        { status: 502 }
      );
    }
  }

  // action === "generate_roadmap"
  const domainTitle =
    typeof body.domainTitle === "string" && body.domainTitle.trim()
      ? body.domainTitle.trim().slice(0, 80)
      : typeof body.domainInput === "string"
        ? body.domainInput.trim().slice(0, 80)
        : "";
  const quizAnswers = parseQuizAnswers(body.quizAnswers);

  if (!domainTitle || !quizAnswers) {
    return Response.json(
      {
        error: {
          code: "INVALID_ROADMAP_INPUT",
          message: "请提供有效的学习领域与摸底作答记录后再生成路线。",
        },
      },
      { status: 400 }
    );
  }

  const domainId = typeof body.domainId === "string" ? body.domainId.trim().slice(0, 48) : undefined;
  const sandboxMode = parseSandboxMode(body.sandboxMode);
  const language =
    typeof body.language === "string" ? body.language.trim().slice(0, 32) : undefined;
  const learnerGoal =
    typeof body.learnerGoal === "string" ? body.learnerGoal.trim().slice(0, 200) : undefined;

  const limiter = getServerRateLimiter();
  const ip = extractClientIp(request.headers);
  const reservation = limiter.reserve({
    scope: "onboarding",
    ip,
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
        },
      }),
      { status: reservation.status, headers }
    );
  }

  try {
    const prompts = buildGenerateRoadmapPrompts({
      domainId,
      domainTitle,
      sandboxMode,
      language,
      quizAnswers,
      learnerGoal,
    });

    const completion = await createChatCompletion({
      messages: [
        { role: "system", content: prompts.system },
        { role: "user", content: prompts.user },
      ],
      temperature: 0.25,
      maxTokens: 6500,
      responseFormat: "json_object",
      override: userApiKey ? { userApiKey, userProvider } : undefined,
      signal: request.signal,
    });

    let parsed: unknown;
    try {
      parsed = extractJsonFromText(completion.content);
    } catch (parseErr) {
      console.warn("[onboarding] generate_roadmap JSON parse failed:", {
        len: completion.content.length,
        completionTokens: completion.usage.completionTokens,
        reason: parseErr instanceof Error ? parseErr.message : "parse_error",
      });
      limiter.release(reservation.lease);
      return Response.json(
        {
          error: {
            code: "INVALID_ROADMAP_JSON",
            message: "AI 生成的路线内容过长或未闭合，本次已释放额度，请点击重试。",
          },
        },
        { status: 502 }
      );
    }

    const validated = validateAndNormalizeRoadmap(parsed, {
      domainTitle,
      sandboxMode,
      language,
    });

    if (!validated.ok) {
      console.warn("[onboarding] generate_roadmap schema rejected:", validated.reason);
      limiter.release(reservation.lease);
      return Response.json(
        {
          error: {
            code: "INVALID_ROADMAP_SCHEMA",
            message: "AI 生成的学习路线未通过拓扑与契约校验，请点击重新生成。",
          },
        },
        { status: 502 }
      );
    }

    limiter.settle(reservation.lease, completion.usage);
    return Response.json({
      action: "generate_roadmap",
      roadmap: validated.value,
      usage: completion.usage,
    });
  } catch (err) {
    limiter.release(reservation.lease);
    if (err instanceof LlmClientError) {
      return Response.json(
        { error: { code: err.code, message: err.safeMessage } },
        { status: err.httpStatus }
      );
    }
    return Response.json(
      {
        error: {
          code: "ONBOARDING_FAILED",
          message: "生成专属学习路线失败，请稍后重试。",
        },
      },
      { status: 502 }
    );
  }
}
