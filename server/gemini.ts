/**
 * Server-side Gemini API client.
 *
 * The API key is read from process.env on the server only. This module is
 * imported exclusively by API route handlers (never by browser code).
 */

export type GeminiErrorCode =
  | "ai_disabled"
  | "missing_key"
  | "rate_limited"
  | "timeout"
  | "upstream_error"
  | "invalid_response"
  | "model_not_found";

export class GeminiError extends Error {
  readonly code: GeminiErrorCode;
  readonly status: number;
  readonly retryAfterSeconds?: number;

  constructor(code: GeminiErrorCode, message: string, options: { status?: number; retryAfterSeconds?: number; cause?: unknown } = {}) {
    super(message, { cause: options.cause });
    this.name = "GeminiError";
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

const FALLBACK_MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite"];
const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

export function getAiConfig(): AiConfig {
  const features = (process.env.AI_FEATURES ?? "on").trim().toLowerCase();
  if (features === "off" || features === "false" || features === "0") {
    return {
      available: false,
      reason: "AI features are turned off by the AI_FEATURES setting.",
      apiKey: "",
      models: [],
      defaultModel: "",
    };
  }
  const apiKey = (process.env.GEMINI_API_KEY ?? "").trim();
  const explicitModel = (process.env.GEMINI_MODEL ?? "").trim();
  const models = explicitModel ? [explicitModel] : [...FALLBACK_MODELS];
  if (!apiKey) {
    return {
      available: false,
      reason: "GEMINI_API_KEY is not configured on the server.",
      apiKey: "",
      models,
      defaultModel: models[0],
    };
  }
  return { available: true, reason: null, apiKey, models, defaultModel: models[0] };
}

export interface GeminiHistoryTurn {
  role: "user" | "model";
  text: string;
}

export interface GeminiCallOptions {
  prompt: string;
  systemInstruction?: string;
  history?: GeminiHistoryTurn[];
  /** Enable Google Search grounding (do not combine with responseSchema). */
  useSearch?: boolean;
  /** JSON schema for structured output. */
  responseSchema?: Record<string, unknown>;
  temperature?: number;
  maxOutputTokens?: number;
  timeoutMs?: number;
}

export interface GeminiGroundingSource {
  uri: string;
  title: string;
}

export interface GeminiResult {
  text: string;
  searchQueries: string[];
  groundingSources: GeminiGroundingSource[];
  model: string;
}

interface GeminiApiPart {
  text?: string;
  thought?: boolean;
}

interface GeminiApiResponse {
  candidates?: Array<{
    content?: { parts?: GeminiApiPart[] };
    finishReason?: string;
    groundingMetadata?: {
      webSearchQueries?: string[];
      groundingChunks?: Array<{ web?: { uri?: string; title?: string } }>;
    };
  }>;
  promptFeedback?: { blockReason?: string };
  error?: { message?: string; status?: string };
}

const DEFAULT_TIMEOUT_MS = 28_000;

async function callModelOnce(model: string, apiKey: string, options: GeminiCallOptions, externalSignal?: AbortSignal): Promise<GeminiResult> {
  const contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = [];
  for (const turn of options.history ?? []) {
    if (!turn.text.trim()) continue;
    contents.push({ role: turn.role, parts: [{ text: turn.text }] });
  }
  contents.push({ role: "user", parts: [{ text: options.prompt }] });

  const generationConfig: Record<string, unknown> = {
    temperature: options.temperature ?? 0.2,
  };
  if (options.maxOutputTokens) generationConfig.maxOutputTokens = options.maxOutputTokens;
  if (options.responseSchema) {
    generationConfig.responseMimeType = "application/json";
    generationConfig.responseSchema = options.responseSchema;
  }

  const body: Record<string, unknown> = { contents, generationConfig };
  if (options.systemInstruction) {
    body.systemInstruction = { parts: [{ text: options.systemInstruction }] };
  }
  if (options.useSearch) {
    body.tools = [{ google_search: {} }];
  }

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onExternalAbort = () => controller.abort();
  externalSignal?.addEventListener("abort", onExternalAbort);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    clearTimeout(timer);
    externalSignal?.removeEventListener("abort", onExternalAbort);
    if (error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError")) {
      throw new GeminiError("timeout", "The AI service took too long to respond. Please try again.", { status: 504, cause: error });
    }
    throw new GeminiError("upstream_error", "Could not reach the AI service. Check the server's network connection and try again.", { status: 502, cause: error });
  }
  clearTimeout(timer);
  externalSignal?.removeEventListener("abort", onExternalAbort);

  let payload: GeminiApiResponse | null = null;
  try {
    payload = (await response.json()) as GeminiApiResponse;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const apiMessage = payload?.error?.message ?? "";
    if (response.status === 429 || /RESOURCE_EXHAUSTED/i.test(apiMessage)) {
      const retryAfterHeader = response.headers.get("retry-after");
      const retryAfter = retryAfterHeader ? Number(retryAfterHeader) : undefined;
      throw new GeminiError(
        "rate_limited",
        "The AI service is receiving too many requests right now. Please wait a moment and try again.",
        { status: 429, retryAfterSeconds: Number.isFinite(retryAfter) ? retryAfter : undefined },
      );
    }
    if (response.status === 404 || /not found|is not supported/i.test(apiMessage)) {
      throw new GeminiError("model_not_found", `The configured Gemini model "${model}" is not available. Check GEMINI_MODEL.`, { status: 502 });
    }
    if (response.status === 401 || response.status === 403 || /API key/i.test(apiMessage)) {
      throw new GeminiError("upstream_error", "The AI service rejected the server's API key. Check GEMINI_API_KEY.", { status: 502 });
    }
    if (response.status === 400 && /API key/i.test(apiMessage)) {
      throw new GeminiError("upstream_error", "The AI service rejected the server's API key. Check GEMINI_API_KEY.", { status: 502 });
    }
    throw new GeminiError("upstream_error", "The AI service returned an error. Please try again.", { status: 502 });
  }

  if (!payload) {
    throw new GeminiError("invalid_response", "The AI service returned an unreadable response.", { status: 502 });
  }

  const candidate = payload.candidates?.[0];
  if (!candidate) {
    const blocked = payload.promptFeedback?.blockReason;
    throw new GeminiError(
      "invalid_response",
      blocked ? `The AI service blocked the request (${blocked}). Try rephrasing the question.` : "The AI service returned an empty response.",
      { status: 502 },
    );
  }

  const parts = candidate.content?.parts ?? [];
  const text = parts
    .filter((part) => part.thought !== true && typeof part.text === "string")
    .map((part) => part.text ?? "")
    .join("")
    .trim();

  const groundingSources: GeminiGroundingSource[] = [];
  for (const chunk of candidate.groundingMetadata?.groundingChunks ?? []) {
    const uri = chunk.web?.uri;
    const title = chunk.web?.title;
    if (uri) groundingSources.push({ uri, title: title ?? "" });
  }

  if (!text) {
    throw new GeminiError(
      "invalid_response",
      candidate.finishReason === "SAFETY"
        ? "The AI service blocked the response for safety reasons. Try rephrasing the request."
        : "The AI service returned an empty response. Please try again.",
      { status: 502 },
    );
  }

  return {
    text,
    searchQueries: candidate.groundingMetadata?.webSearchQueries ?? [],
    groundingSources,
    model,
  };
}

/**
 * Call Gemini generateContent. Tries fallback models only when a model is not
 * available and GEMINI_MODEL was not set explicitly.
 */
export async function callGemini(options: GeminiCallOptions, signal?: AbortSignal): Promise<GeminiResult> {
  const config = getAiConfig();
  if (!config.available) {
    throw config.reason?.includes("AI_FEATURES") || config.reason?.includes("turned off")
      ? new GeminiError("ai_disabled", config.reason ?? "AI features are turned off.", { status: 503 })
      : new GeminiError("missing_key", config.reason ?? "GEMINI_API_KEY is not configured on the server.", { status: 503 });
  }

  let lastError: unknown;
  for (let i = 0; i < config.models.length; i += 1) {
    const model = config.models[i];
    try {
      return await callModelOnce(model, config.apiKey, options, signal);
    } catch (error) {
      lastError = error;
      const isLast = i === config.models.length - 1;
      if (error instanceof GeminiError && error.code === "model_not_found" && !isLast) continue;
      throw error;
    }
  }
  throw lastError instanceof Error ? lastError : new GeminiError("upstream_error", "The AI service request failed.", { status: 502 });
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
    throw new GeminiError("invalid_response", "The AI service returned a response that is not valid JSON.", { status: 502 });
  }
}
