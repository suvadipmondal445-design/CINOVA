/**
 * Server-side web search client for CINOVA.
 *
 * Provider details are internal. The browser only ever calls CINOVA API
 * routes; the search key is read from process.env on the server.
 */

import { GroqError } from "./groq.js";

const SEARCH_URL = "https://api.tavily.com/search";
const EXTRACT_URL = "https://api.tavily.com/extract";
const DEFAULT_TIMEOUT_MS = 20_000;

export interface WebSearchResult {
  title: string;
  url: string;
  content: string;
  publishedDate: string | null;
}

interface TavilyResponse {
  results?: Array<{
    title?: string;
    url?: string;
    content?: string;
    published_date?: string;
    raw_content?: string | null;
  }>;
}

interface TavilyExtractResponse {
  results?: Array<{
    url?: string;
    raw_content?: string | null;
  }>;
}

export function isWebSearchConfigured(): boolean {
  return (process.env.TAVILY_API_KEY ?? "").trim().length > 0;
}

export interface SearchWebOptions {
  maxResults?: number;
  timeoutMs?: number;
  searchDepth?: "basic" | "advanced";
  chunksPerSource?: number;
  maxContentChars?: number;
  includeDomains?: string[];
  excludeDomains?: string[];
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchTavilyWithRetry(
  url: string,
  apiKey: string,
  payload: Record<string, unknown>,
  timeoutMs: number,
): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (attempt === 0 && response.status >= 500) {
        await sleep(350);
        continue;
      }
      return response;
    } catch (error) {
      clearTimeout(timer);
      lastError = error;
      const isAbort = error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError");
      if (isAbort || attempt === 1) throw error;
      await sleep(350);
    }
  }
  throw lastError ?? new Error("Web search request failed.");
}

/**
 * Search the public web and return short, relevant page snippets.
 * Snippets are bounded on purpose so the report model stays within token limits.
 */
export async function searchWeb(
  query: string,
  options: SearchWebOptions = {},
): Promise<WebSearchResult[]> {
  const apiKey = (process.env.TAVILY_API_KEY ?? "").trim();
  if (!apiKey) {
    throw new GroqError("missing_key", "Web search is not configured on the server.", { status: 503 });
  }

  const maxResults = Math.min(Math.max(Math.round(options.maxResults ?? 6), 1), 10);
  const chunksPerSource = Math.min(Math.max(Math.round(options.chunksPerSource ?? 1), 1), 3);
  const maxContentChars = Math.min(Math.max(Math.round(options.maxContentChars ?? 800), 200), 2000);
  const searchDepth = options.searchDepth === "advanced" ? "advanced" : "basic";
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const requestBody: Record<string, unknown> = {
    query,
    topic: "general",
    search_depth: searchDepth,
    max_results: maxResults,
    chunks_per_source: chunksPerSource,
    include_answer: false,
    include_raw_content: false,
  };
  if (options.includeDomains && options.includeDomains.length > 0) {
    requestBody.include_domains = options.includeDomains;
  }
  if (options.excludeDomains && options.excludeDomains.length > 0) {
    requestBody.exclude_domains = options.excludeDomains;
  }

  let response: Response;
  try {
    response = await fetchTavilyWithRetry(SEARCH_URL, apiKey, requestBody, timeoutMs);
  } catch (error) {
    if (error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError")) {
      throw new GroqError("timeout", "Web search took too long. Please try again.", { status: 504, cause: error });
    }
    throw new GroqError("upstream_error", "Could not reach the web search service. Please try again.", {
      status: 502,
      cause: error,
    });
  }

  let payload: TavilyResponse | null = null;
  try {
    payload = (await response.json()) as TavilyResponse;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    console.error(`[search] ${response.status} ${payload ? JSON.stringify(payload).slice(0, 300) : ""}`);
    if (response.status === 429) {
      throw new GroqError("rate_limited", "The web search service is busy. Please wait and try again.", {
        status: 429,
        retryAfterSeconds: 30,
      });
    }
    if (response.status === 401 || response.status === 403) {
      throw new GroqError("upstream_error", "The web search service rejected the server key. Check the search API key.", {
        status: 502,
      });
    }
    throw new GroqError("upstream_error", "The web search service returned an error. Please try again.", { status: 502 });
  }

  const results: WebSearchResult[] = [];
  const seen = new Set<string>();
  for (const item of payload?.results ?? []) {
    const url = (item.url ?? "").trim();
    const content = (item.content ?? "").replace(/\s+/g, " ").trim();
    if (!/^https?:\/\//i.test(url) || !content || seen.has(url)) continue;
    seen.add(url);
    results.push({
      title: (item.title ?? "").trim(),
      url,
      content: content.slice(0, maxContentChars),
      publishedDate: (item.published_date ?? "").trim() || null,
    });
    if (results.length >= maxResults) break;
  }
  return results;
}

/**
 * Best-effort page content extraction for 1–2 high-value authoritative URLs
 * (e.g. a matched registry or screener page) when search snippets are thin.
 * Never throws: returns an empty array if extraction fails or times out.
 */
export async function extractWebPages(
  urls: string[],
  options: { timeoutMs?: number; maxCharsPerPage?: number } = {},
): Promise<Array<{ url: string; content: string }>> {
  const apiKey = (process.env.TAVILY_API_KEY ?? "").trim();
  const cleanUrls = urls.filter((url) => /^https?:\/\//i.test(url)).slice(0, 2);
  if (!apiKey || cleanUrls.length === 0) return [];

  const maxChars = Math.min(Math.max(Math.round(options.maxCharsPerPage ?? 1_800), 400), 3_500);
  const timeoutMs = options.timeoutMs ?? 8_000;

  try {
    const response = await fetchTavilyWithRetry(
      EXTRACT_URL,
      apiKey,
      { urls: cleanUrls, format: "text" },
      timeoutMs,
    );
    if (!response.ok) return [];
    const payload = (await response.json()) as TavilyExtractResponse;
    const output: Array<{ url: string; content: string }> = [];
    for (const item of payload?.results ?? []) {
      const url = (item.url ?? "").trim();
      const content = (item.raw_content ?? "").replace(/\s+/g, " ").trim();
      if (!url || content.length < 80) continue;
      output.push({ url, content: content.slice(0, maxChars) });
    }
    return output;
  } catch {
    return [];
  }
}
