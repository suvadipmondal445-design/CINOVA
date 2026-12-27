/**
 * Server-side Groq API client (OpenAI-compatible Chat Completions).
 *
 * The API key is read from process.env on the server only. This module is
 * imported exclusively by API route handlers (never by browser code).
 *
 * Docs: https://console.groq.com/docs/api-reference
 * - Chat:            POST https://api.groq.com/openai/v1/chat/completions
 * - Structured output: response_format json_schema (strict mode on gpt-oss models)
 * - Web research:    built-in browser_search tool (gpt-oss models, not compatible
 *                    with structured output, so research uses two calls)
 */

export type GroqErrorCode =
  | "ai_disabled"
  | "missing_key"
  | "rate_limited"
  | "timeout"
  | "upstream_error"
  | "invalid_response"
  | "model_not_found";

export class GroqError extends Error {
  readonly code: GroqErrorCode;
  readonly status: number;
  readonly retryAfterSeconds?: number;

  constructor(code: GroqErrorCode, message: string, options: { status?: number; retryAfterSeconds?: number; cause?: unknown } = {}) {
    super(message, { cause: options.cause });
    this.name = "GroqError";
    this.code = code;
    this.status = options.status ?? 502;
    this.retryAfterSeconds = options.retryAfterSeconds;
  }
}

export interface AiConfig {
  available: boolean;
  reason: string | null;
  apiKey: string;
  models: string[];
  defaultModel: string;
}

// Production models on Groq that support strict Structured Outputs and the
// built-in browser_search tool (checked against Groq docs, December 2026).
const FALLBACK_MODELS = ["openai/gpt-oss-20b"];
const API_URL = "https://api.groq.com/openai/v1/chat/completions";

export function getAiConfig(): AiConfig {
  const features = (process.env.AI_FEATURES ?? "on").trim().toLowerCase();
  if (features === "off" || features === "false" || features === "0") {
    return {
      available: false,
      reason: "AI features are turned off in the server settings.",
      apiKey: "",
      models: [],
      defaultModel: "",
    };
  }
  const apiKey = (process.env.GROQ_API_KEY ?? "").trim();
  const explicitModel = (process.env.GROQ_MODEL ?? "").trim();
  const models = explicitModel ? [explicitModel] : [...FALLBACK_MODELS];
  if (!apiKey) {
    return {
      available: false,
      reason: "The AI service key is not configured on the server.",
      apiKey: "",
      models,
      defaultModel: models[0],
    };
  }
  return { available: true, reason: null, apiKey, models, defaultModel: models[0] };
}

export interface GroqHistoryTurn {
  role: "user" | "assistant";
  text: string;
}

export interface GroqCallOptions {
  prompt: string;
  systemInstruction?: string;
  history?: GroqHistoryTurn[];
  /** Use Groq's built-in browser_search tool (do not combine with responseSchema). */
  useWebSearch?: boolean;
  /** Strict JSON Schema for structured output (all fields required, additionalProperties: false). */
  responseSchema?: Record<string, unknown>;
  /**
   * Use this model for the call instead of the default. Ignored when GROQ_MODEL
   * is set. Useful to move structured extraction to a second model: Groq rate
   * limits are per model, so the two research steps do not share one budget.
   */
  model?: string;
  schemaName?: string;
  temperature?: number;
  topP?: number;
  reasoningEffort?: "low" | "medium" | "high";
  maxOutputTokens?: number;
  timeoutMs?: number;
}

export interface GroqSourceRef {
  uri: string;
  title: string;
}

export interface GroqResult {
  text: string;
  sources: GroqSourceRef[];
  searchQueries: string[];
  model: string;
}

type GroqMessageContent = string | Array<{ type?: string; text?: string }> | null;

interface GroqSearchResult {
  title?: string;
  url?: string;
  content?: string;
}

interface GroqExecutedTool {
  type?: string;
  name?: string;
  arguments?: string;
  browser_results?: GroqSearchResult[];
  search_results?: { results?: GroqSearchResult[] } | GroqSearchResult[] | null;
}

interface GroqChoice {
  message?: {
    content?: GroqMessageContent;
    annotations?: Array<{ type?: string; url_citation?: { url?: string; title?: string } }>;
    executed_tools?: GroqExecutedTool[];
  };
  finish_reason?: string | null;
}

interface GroqApiResponse {
  choices?: GroqChoice[];
  error?: { message?: string; type?: string; code?: string };
}

const DEFAULT_TIMEOUT_MS = 28_000;

/** Collect source URLs from Groq built-in tool results and URL annotations. */
function collectSources(choice: GroqChoice | undefined): GroqSourceRef[] {
  const sources: GroqSourceRef[] = [];
  const seen = new Set<string>();
  const add = (rawUrl: string | undefined, rawTitle: string | undefined) => {
    const url = (rawUrl ?? "").trim();
    if (!/^https?:\/\//i.test(url) || seen.has(url)) return;
    seen.add(url);
    sources.push({ uri: url, title: (rawTitle ?? "").trim() });
  };

  const message = choice?.message;
  for (const tool of message?.executed_tools ?? []) {
    for (const result of tool.browser_results ?? []) add(result.url, result.title);
    const searchResults = tool.search_results;
    if (Array.isArray(searchResults)) {
      for (const result of searchResults) add(result.url, result.title);
    } else if (searchResults && typeof searchResults === "object" && Array.isArray(searchResults.results)) {
      for (const result of searchResults.results) add(result.url, result.title);
    }
  }
  for (const annotation of message?.annotations ?? []) {
    add(annotation.url_citation?.url, annotation.url_citation?.title);
  }
  return sources.slice(0, 40);
}

/**
 * Groq browser search adds citation markers such as 【S1】 or 【1†L8-L10】.
 * Convert source markers to [S1] and drop the rest so they never leak into
 * company names, report fields or Copilot answers.
 */
function normalizeCitations(text: string): string {
  return text
    .replace(/【([^】]*)】/g, (_match, inner: string) => (/^[SE]\d+$/.test(inner.trim()) ? `[${inner.trim()}]` : ""))
    .trim();
}

function messageText(content: GroqMessageContent): string {
  if (typeof content === "string") return normalizeCitations(content);
  if (Array.isArray(content)) {
    return normalizeCitations(
      content
        .filter((part) => typeof part.text === "string")
        .map((part) => part.text ?? "")
        .join("")
        .trim(),
    );
  }
  return "";
}

async function callModelOnce(model: string, apiKey: string, options: GroqCallOptions, externalSignal?: AbortSignal): Promise<GroqResult> {
  const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [];
  if (options.systemInstruction) messages.push({ role: "system", content: options.systemInstruction });
  for (const turn of options.history ?? []) {
    if (turn.text.trim()) messages.push({ role: turn.role, content: turn.text });
  }
  messages.push({ role: "user", content: options.prompt });

  const body: Record<string, unknown> = {
    model,
    messages,
    temperature: options.temperature ?? 1,
    top_p: options.topP ?? 1,
    max_completion_tokens: options.maxOutputTokens ?? 2048,
  };

  // GPT-OSS reasoning models: medium effort balances answer quality and speed.
  if (/^openai\/gpt-oss/i.test(model)) body.reasoning_effort = options.reasoningEffort ?? "medium";

  if (options.useWebSearch) {
    body.tools = [{ type: "browser_search" }];
    body.tool_choice = "required";
  }

  if (options.responseSchema) {
    body.response_format = {
      type: "json_schema",
      json_schema: {
        name: options.schemaName ?? "cinova_response",
        strict: true,
        schema: options.responseSchema,
      },
    };
  }

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onExternalAbort = () => controller.abort();
  externalSignal?.addEventListener("abort", onExternalAbort);

  let response: Response;
  try {
    response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    clearTimeout(timer);
    externalSignal?.removeEventListener("abort", onExternalAbort);
    if (error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError")) {
      throw new GroqError("timeout", "The AI service took too long to respond. Please try again.", { status: 504, cause: error });
    }
    throw new GroqError("upstream_error", "Could not reach the AI service. Check the server's network connection and try again.", {
      status: 502,
      cause: error,
    });
  }
  clearTimeout(timer);
  externalSignal?.removeEventListener("abort", onExternalAbort);

  let payload: GroqApiResponse | null = null;
  try {
    payload = (await response.json()) as GroqApiResponse;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const apiMessage = payload?.error?.message ?? "";
    console.error(`[groq] ${response.status} ${model}: ${apiMessage || "(no error message)"}`);
    if (response.status === 429 || /rate.?limit|RESOURCE_EXHAUSTED/i.test(apiMessage)) {
      const retryAfterHeader = response.headers.get("retry-after");
      const retryAfter = retryAfterHeader ? Number(retryAfterHeader) : undefined;
      const waitSeconds = Number.isFinite(retryAfter) ? Math.max(1, Math.ceil(retryAfter as number)) : undefined;
      const waitText =
        waitSeconds === undefined
          ? "Wait a minute"
          : waitSeconds >= 90
            ? `Try again in about ${Math.ceil(waitSeconds / 60)} minutes`
            : `Try again in about ${waitSeconds} seconds`;
      throw new GroqError(
        "rate_limited",
        `${waitText}. The AI service limit is reached. The decoder still works without AI.`,
        { status: 429, retryAfterSeconds: waitSeconds },
      );
    }
    if (response.status === 404 || /model_not_found|does not exist|decommissioned|model .*not available/i.test(apiMessage)) {
      throw new GroqError("model_not_found", "The configured AI model is not available. Check the server settings.", {
        status: 502,
      });
    }
    if (response.status === 401 || response.status === 403 || /invalid api key|api key/i.test(apiMessage)) {
      throw new GroqError("upstream_error", "The AI service rejected the server key. Check the server settings.", {
        status: 502,
      });
    }
    if (response.status === 413 || /context length|too large|too many tokens/i.test(apiMessage)) {
      throw new GroqError(
        "upstream_error",
        "The research input is too large for the AI service. Reduce the supplied text or use fewer documents, then try again.",
        { status: 502 },
      );
    }
    if (response.status >= 500) {
      throw new GroqError("upstream_error", "The AI service is temporarily unavailable. Please try again.", { status: 502 });
    }
    const detail = apiMessage ? `: ${apiMessage.slice(0, 300)}` : "";
    throw new GroqError("upstream_error", `The AI service returned an error${detail}. Please try again.`, { status: 502 });
  }

  if (!payload) {
    throw new GroqError("invalid_response", "The AI service returned an unreadable response.", { status: 502 });
  }

  const choice = payload.choices?.[0];
  if (!choice) {
    throw new GroqError("invalid_response", "The AI service returned an empty response. Please try again.", { status: 502 });
  }

  const text = messageText(choice.message?.content ?? null);
  if (!text) {
    throw new GroqError(
      "invalid_response",
      choice.finish_reason === "content_filter"
        ? "The AI service blocked the response for safety reasons. Try rephrasing the request."
        : "The AI service returned an empty response. Please try again.",
      { status: 502 },
    );
  }

  return {
    text,
    sources: collectSources(choice),
    searchQueries: [],
    model,
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientGroqError(error: unknown): boolean {
  if (!(error instanceof GroqError)) return false;
  if (error.code === "upstream_error" && /temporarily unavailable|could not reach|502|503|504/i.test(error.message)) {
    return true;
  }
  if (error.code === "rate_limited" && error.retryAfterSeconds !== undefined && error.retryAfterSeconds <= 3) {
    return true;
  }
  return false;
}

/**
 * Call Groq chat completions. Retries once on transient server/network errors
 * (or very short 429 windows) and tries fallback models when configured.
 */
export async function callGroq(options: GroqCallOptions, signal?: AbortSignal): Promise<GroqResult> {
  const config = getAiConfig();
  if (!config.available) {
    throw config.reason?.includes("AI_FEATURES") || config.reason?.includes("turned off")
      ? new GroqError("ai_disabled", config.reason ?? "AI features are turned off.", { status: 503 })
      : new GroqError("missing_key", config.reason ?? "The AI service key is not configured on the server.", { status: 503 });
  }

  const envModel = (process.env.GROQ_MODEL ?? "").trim();
  const models = envModel ? config.models : options.model ? [options.model] : config.models;

  let lastError: unknown;
  for (let i = 0; i < models.length; i += 1) {
    const model = models[i];
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        return await callModelOnce(model, config.apiKey, options, signal);
      } catch (error) {
        lastError = error;
        if (signal?.aborted) throw error;
        if (attempt === 0 && isTransientGroqError(error)) {
          const waitMs =
            error instanceof GroqError && error.code === "rate_limited" && error.retryAfterSeconds
              ? Math.min(error.retryAfterSeconds * 1000, 3_000)
              : 450;
          await sleep(waitMs);
          continue;
        }
        const isLastModel = i === models.length - 1;
        if (error instanceof GroqError && error.code === "model_not_found" && !isLastModel) break;
        throw error;
      }
    }
  }
  throw lastError instanceof Error ? lastError : new GroqError("upstream_error", "The AI service request failed.", { status: 502 });
}

/** Parse JSON from a model response, tolerating markdown code fences. */
export function parseJsonFromModel<T>(text: string): T {
  let cleaned = text.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const first = cleaned.indexOf("{");
    const last = cleaned.lastIndexOf("}");
    if (first >= 0 && last > first) {
      try {
        return JSON.parse(cleaned.slice(first, last + 1)) as T;
      } catch {
        // fall through
      }
    }
    throw new GroqError("invalid_response", "The AI service returned a response that is not valid JSON.", { status: 502 });
  }
}
