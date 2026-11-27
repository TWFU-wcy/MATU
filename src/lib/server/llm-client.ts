export type LlmRole = "system" | "user" | "assistant";

export interface LlmMessage {
  role: LlmRole;
  content: string;
}

export interface LlmUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  cacheHitTokens: number;
}

export type SupportedUserProvider = "dashscope" | "deepseek";

export interface ResolvedLlmConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
  timeoutMs: number;
  isUserKey: boolean;
}

export interface LlmConfigOverride {
  userApiKey?: string;
  userProvider?: SupportedUserProvider;
  model?: string;
  timeoutMs?: number;
}

export type LlmErrorCode =
  | "MISSING_API_KEY"
  | "UPSTREAM_AUTH_ERROR"
  | "UPSTREAM_RATE_LIMITED"
  | "UPSTREAM_BAD_REQUEST"
  | "UPSTREAM_SERVER_ERROR"
  | "UPSTREAM_TIMEOUT"
  | "REQUEST_ABORTED"
  | "NETWORK_ERROR"
  | "INVALID_RESPONSE";

const PROVIDER_PRESETS: Record<
  SupportedUserProvider,
  { baseUrl: string; defaultModel: string }
> = {
  dashscope: {
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    defaultModel: "qwen-plus",
  },
  deepseek: {
    baseUrl: "https://api.deepseek.com",
    defaultModel: "deepseek-chat",
  },
};

export function sanitizeSecretText(input: string): string {
  return input
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED]")
    .replace(/sk-[A-Za-z0-9_-]{8,}/g, "sk-[REDACTED]")
    .replace(/(api[_-]?key|authorization)\s*[:=]\s*[^\s,;]+/gi, "$1=[REDACTED]");
}

export class LlmClientError extends Error {
  readonly code: LlmErrorCode;
  readonly httpStatus: number;
  readonly safeMessage: string;
  readonly retryable: boolean;

  constructor(params: {
    code: LlmErrorCode;
    httpStatus: number;
    safeMessage: string;
    detail?: string;
    retryable?: boolean;
  }) {
    super(sanitizeSecretText(params.detail ?? params.safeMessage));
    this.name = "LlmClientError";
    this.code = params.code;
    this.httpStatus = params.httpStatus;
    this.safeMessage = params.safeMessage;
    this.retryable = params.retryable ?? false;
  }
}

export function resolveLlmConfig(
  override: LlmConfigOverride = {},
  env: Record<string, string | undefined> = process.env
): ResolvedLlmConfig {
  const userApiKey = override.userApiKey?.trim() ?? "";
  const isUserKey = userApiKey.length > 0;

  const envModelKey = env.MODEL_API_KEY?.trim() ?? "";
  const envDeepseekKey = env.DEEPSEEK_API_KEY?.trim() ?? "";
  const apiKey = isUserKey ? userApiKey : envModelKey || envDeepseekKey;

  if (!apiKey) {
    throw new LlmClientError({
      code: "MISSING_API_KEY",
      httpStatus: 503,
      safeMessage: "服务端模型密钥未配置，请联系管理员或稍后重试。",
      retryable: false,
    });
  }

  let baseUrl = env.MODEL_PROVIDER_BASE_URL?.trim() ?? "";
  let defaultModel = env.MODEL_NAME_BASIC?.trim() ?? "";

  if (isUserKey && override.userProvider) {
    const preset = PROVIDER_PRESETS[override.userProvider];
    baseUrl = preset.baseUrl;
    defaultModel = preset.defaultModel;
  } else {
    if (!baseUrl) {
      baseUrl =
        !isUserKey && !envModelKey && envDeepseekKey
          ? PROVIDER_PRESETS.deepseek.baseUrl
          : PROVIDER_PRESETS.dashscope.baseUrl;
    }
    if (!defaultModel) {
      defaultModel = baseUrl.includes("deepseek.com")
        ? PROVIDER_PRESETS.deepseek.defaultModel
        : PROVIDER_PRESETS.dashscope.defaultModel;
    }
  }

  const parsedTimeout = Number(env.CHAT_REQUEST_TIMEOUT_MS);
  const envTimeout =
    Number.isFinite(parsedTimeout) && parsedTimeout >= 5_000
      ? Math.min(parsedTimeout, 180_000)
      : 60_000;
  const timeoutMs = override.timeoutMs
    ? Math.max(2_000, Math.min(override.timeoutMs, 180_000))
    : envTimeout;

  return {
    apiKey,
    baseUrl: baseUrl.replace(/\/+$/, ""),
    model: override.model?.trim() || defaultModel,
    timeoutMs,
    isUserKey,
  };
}

export interface ChatCompletionOptions {
  messages: LlmMessage[];
  temperature?: number;
  maxTokens?: number;
  responseFormat?: "json_object" | "text";
  config?: ResolvedLlmConfig;
  override?: LlmConfigOverride;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}

export interface ChatCompletionResult {
  content: string;
  usage: LlmUsage;
  model: string;
  elapsedMs: number;
}

export interface StreamCompletionResult extends ChatCompletionResult {
  ttftMs: number;
}

function normalizeUsage(raw: unknown): LlmUsage {
  if (!raw || typeof raw !== "object") {
    return { promptTokens: 0, completionTokens: 0, totalTokens: 0, cacheHitTokens: 0 };
  }
  const u = raw as Record<string, unknown>;
  const promptTokens = typeof u.prompt_tokens === "number" ? u.prompt_tokens : 0;
  const completionTokens = typeof u.completion_tokens === "number" ? u.completion_tokens : 0;
  const totalTokens =
    typeof u.total_tokens === "number" ? u.total_tokens : promptTokens + completionTokens;
  const cacheHitTokens =
    typeof u.prompt_cache_hit_tokens === "number"
      ? u.prompt_cache_hit_tokens
      : typeof (u.prompt_tokens_details as Record<string, unknown> | undefined)?.cached_tokens ===
          "number"
        ? ((u.prompt_tokens_details as Record<string, unknown>).cached_tokens as number)
        : 0;
  return { promptTokens, completionTokens, totalTokens, cacheHitTokens };
}

function mapUpstreamHttpError(status: number, isUserKey: boolean): LlmClientError {
  if (status === 401 || status === 403) {
    return new LlmClientError({
      code: "UPSTREAM_AUTH_ERROR",
      httpStatus: isUserKey ? 401 : 502,
      safeMessage: isUserKey
        ? "自备 API Key 鉴权失败，请检查密钥与服务商是否匹配。"
        : "模型服务鉴权异常，请稍后重试。",
      detail: `Upstream auth error (${status})`,
      retryable: false,
    });
  }
  if (status === 429) {
    return new LlmClientError({
      code: "UPSTREAM_RATE_LIMITED",
      httpStatus: 429,
      safeMessage: "当前模型通道繁忙，请稍候几秒再试。",
      detail: "Upstream 429 rate limited",
      retryable: true,
    });
  }
  if (status >= 400 && status < 500) {
    return new LlmClientError({
      code: "UPSTREAM_BAD_REQUEST",
      httpStatus: 502,
      safeMessage: "模型请求参数异常，请简化输入后重试。",
      detail: `Upstream 4xx (${status})`,
      retryable: false,
    });
  }
  return new LlmClientError({
    code: "UPSTREAM_SERVER_ERROR",
    httpStatus: 502,
    safeMessage: "上游模型服务暂时不可用，请稍后重试。",
    detail: `Upstream 5xx (${status})`,
    retryable: true,
  });
}

function createLinkedAbortController(
  timeoutMs: number,
  externalSignal?: AbortSignal
): {
  controller: AbortController;
  didTimeout: () => boolean;
  cleanup: () => void;
} {
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => {
    controller.abort(externalSignal?.reason ?? new Error("aborted"));
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      onExternalAbort();
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort(new Error("timeout"));
  }, timeoutMs);

  return {
    controller,
    didTimeout: () => timedOut,
    cleanup: () => {
      clearTimeout(timer);
      if (externalSignal) {
        externalSignal.removeEventListener("abort", onExternalAbort);
      }
    },
  };
}

function classifyFetchFailure(
  err: unknown,
  didTimeout: boolean,
  externalAborted: boolean
): LlmClientError {
  if (err instanceof LlmClientError) return err;
  if (didTimeout) {
    return new LlmClientError({
      code: "UPSTREAM_TIMEOUT",
      httpStatus: 504,
      safeMessage: "导师思考超时，本次额度已释放，请稍后重试。",
      retryable: true,
    });
  }
  if (externalAborted || (err instanceof Error && err.name === "AbortError")) {
    return new LlmClientError({
      code: "REQUEST_ABORTED",
      httpStatus: 499,
      safeMessage: "已取消本次请求。",
      retryable: false,
    });
  }
  return new LlmClientError({
    code: "NETWORK_ERROR",
    httpStatus: 502,
    safeMessage: "连接模型服务失败，请检查网络或稍后重试。",
    detail: err instanceof Error ? err.message : "Unknown network error",
    retryable: true,
  });
}

export function extractJsonFromText(raw: string): unknown {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("Empty JSON content");
  }
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced?.[1]) {
      return JSON.parse(fenced[1].trim());
    }
    const firstBrace = trimmed.indexOf("{");
    const lastBrace = trimmed.lastIndexOf("}");
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    }
    throw new Error("Unable to parse JSON object from response");
  }
}

const ALIYUN_MAAS_HOST_PATTERN = /(dashscope|qianwenaiapi\.com|qwencloudapi\.com|maas\.aliyuncs\.com)/i;
const HYBRID_THINKING_MODEL_PATTERN = /^(deepseek-v4|qwen3(\.5)?)/i;

/**
 * 为混合思考模型（如 deepseek-v4.1-flash-1017）注入思考开关控制：
 * - 在百炼 / 千问 MaaS 兼容端点默认关闭思考（enable_thinking: false），避免思维链吞掉 max_tokens 预算与拖慢首字延迟；
 * - 可通过环境变量 MODEL_ENABLE_THINKING / MODEL_REASONING_EFFORT 显式覆盖。
 */
export function buildThinkingControlFields(
  cfg: Pick<ResolvedLlmConfig, "baseUrl" | "model">,
  env: Record<string, string | undefined> = process.env
): Record<string, unknown> {
  const isAliyunMaas = ALIYUN_MAAS_HOST_PATTERN.test(cfg.baseUrl);
  const isHybridModel = HYBRID_THINKING_MODEL_PATTERN.test(cfg.model);
  const envThinking = env.MODEL_ENABLE_THINKING?.trim().toLowerCase();
  const envEffort = env.MODEL_REASONING_EFFORT?.trim().toLowerCase();

  if (envThinking === "true") {
    const fields: Record<string, unknown> = isAliyunMaas ? { enable_thinking: true } : {};
    if (envEffort) fields.reasoning_effort = envEffort;
    return fields;
  }

  if (envThinking === "false" || isHybridModel) {
    if (isAliyunMaas) {
      return { enable_thinking: false };
    }
    if (envEffort || isHybridModel) {
      return { reasoning_effort: envEffort || "none" };
    }
  }

  if (envEffort) {
    return { reasoning_effort: envEffort };
  }

  return {};
}

export async function createChatCompletion(
  options: ChatCompletionOptions
): Promise<ChatCompletionResult> {
  const cfg = options.config ?? resolveLlmConfig(options.override);
  const fetchFn = options.fetchImpl ?? fetch;
  const startedAt = Date.now();
  const { controller, didTimeout, cleanup } = createLinkedAbortController(
    cfg.timeoutMs,
    options.signal
  );

  const payload: Record<string, unknown> = {
    model: cfg.model,
    messages: options.messages,
    temperature: options.temperature ?? 0,
    max_tokens: options.maxTokens ?? 400,
    stream: false,
    ...buildThinkingControlFields(cfg),
  };
  if (options.responseFormat === "json_object") {
    payload.response_format = { type: "json_object" };
  }

  try {
    const resp = await fetchFn(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!resp.ok) {
      throw mapUpstreamHttpError(resp.status, cfg.isUserKey);
    }

    const body = (await resp.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
      usage?: unknown;
      model?: string;
    };

    const content = body.choices?.[0]?.message?.content;
    if (typeof content !== "string") {
      throw new LlmClientError({
        code: "INVALID_RESPONSE",
        httpStatus: 502,
        safeMessage: "模型返回格式异常，本次额度已释放，请重试。",
        detail: "Missing choices[0].message.content",
        retryable: true,
      });
    }

    return {
      content,
      usage: normalizeUsage(body.usage),
      model: body.model ?? cfg.model,
      elapsedMs: Date.now() - startedAt,
    };
  } catch (err) {
    throw classifyFetchFailure(err, didTimeout(), Boolean(options.signal?.aborted));
  } finally {
    cleanup();
  }
}

export async function streamChatCompletion(
  options: ChatCompletionOptions,
  onDelta: (delta: string) => void
): Promise<StreamCompletionResult> {
  const cfg = options.config ?? resolveLlmConfig(options.override);
  const fetchFn = options.fetchImpl ?? fetch;
  const startedAt = Date.now();
  const { controller, didTimeout, cleanup } = createLinkedAbortController(
    cfg.timeoutMs,
    options.signal
  );

  const payload: Record<string, unknown> = {
    model: cfg.model,
    messages: options.messages,
    temperature: options.temperature ?? 0.35,
    max_tokens: options.maxTokens ?? 450,
    stream: true,
    stream_options: { include_usage: true },
    ...buildThinkingControlFields(cfg),
  };

  try {
    const resp = await fetchFn(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!resp.ok) {
      throw mapUpstreamHttpError(resp.status, cfg.isUserKey);
    }
    if (!resp.body) {
      throw new LlmClientError({
        code: "INVALID_RESPONSE",
        httpStatus: 502,
        safeMessage: "模型流式通道未返回数据流，请重试。",
        detail: "Response body is null",
        retryable: true,
      });
    }

    const reader = resp.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    let fullContent = "";
    let ttftMs: number | null = null;
    let modelName = cfg.model;
    let usage: LlmUsage = {
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      cacheHitTokens: 0,
    };

    const processLine = (rawLine: string): boolean => {
      const line = rawLine.trim();
      if (!line || line.startsWith(":")) return false;
      if (!line.startsWith("data:")) return false;
      const dataStr = line.slice(5).trim();
      if (!dataStr) return false;
      if (dataStr === "[DONE]") return true;

      let parsed: {
        model?: string;
        usage?: unknown;
        choices?: Array<{ delta?: { content?: string | null } }>;
      };
      try {
        parsed = JSON.parse(dataStr);
      } catch {
        return false;
      }

      if (parsed.model) modelName = parsed.model;
      if (parsed.usage) usage = normalizeUsage(parsed.usage);

      const delta = parsed.choices?.[0]?.delta?.content;
      if (typeof delta === "string" && delta.length > 0) {
        if (ttftMs === null) {
          ttftMs = Date.now() - startedAt;
        }
        fullContent += delta;
        onDelta(delta);
      }
      return false;
    };

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let nlIdx = buffer.indexOf("\n");
        while (nlIdx >= 0) {
          const line = buffer.slice(0, nlIdx);
          buffer = buffer.slice(nlIdx + 1);
          if (processLine(line)) {
            await reader.cancel().catch(() => {});
            const elapsedMs = Date.now() - startedAt;
            return {
              content: fullContent,
              usage,
              model: modelName,
              ttftMs: ttftMs ?? elapsedMs,
              elapsedMs,
            };
          }
          nlIdx = buffer.indexOf("\n");
        }
      }

      const trailing = decoder.decode();
      if (trailing) buffer += trailing;
      if (buffer.trim()) {
        for (const line of buffer.split("\n")) {
          processLine(line);
        }
      }
    } finally {
      reader.releaseLock();
    }

    const elapsedMs = Date.now() - startedAt;
    if (!fullContent.trim()) {
      throw new LlmClientError({
        code: "INVALID_RESPONSE",
        httpStatus: 502,
        safeMessage: "导师回复为空，本次额度已释放，请重试。",
        detail: "Empty stream content",
        retryable: true,
      });
    }

    return {
      content: fullContent,
      usage,
      model: modelName,
      ttftMs: ttftMs ?? elapsedMs,
      elapsedMs,
    };
  } catch (err) {
    throw classifyFetchFailure(err, didTimeout(), Boolean(options.signal?.aborted));
  } finally {
    cleanup();
  }
}
