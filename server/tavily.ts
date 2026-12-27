/**
 * Server-side web search client for CINOVA.
 *
 * Provider details are internal. The browser only ever calls CINOVA API
 * routes; the search key is read from process.env on the server.
 */

import { GroqError } from "./groq.js";

const SEARCH_URL = "https://api.tavily.com/search";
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

export function isWebSearchConfigured(): boolean {
  return (process.env.TAVILY_API_KEY ?? "").trim().length > 0;
}

/**
 * Search the public web and return short, relevant page snippets.
 * Snippets are small on purpose: the report model should not read full pages.
 */
export async function searchWeb(
  query: string,
  options: { maxResults?: number; timeoutMs?: number } = {},
): Promise<WebSearchResult[]> {
  const apiKey = (process.env.TAVILY_API_KEY ?? "").trim();
  if (!apiKey) {
    throw new GroqError("missing_key", "Web search is not configured on the server.", { status: 503 });
  }

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(SEARCH_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        query,
        topic: "general",
        search_depth: "basic",
        max_results: Math.min(Math.max(options.maxResults ?? 6, 1), 10),
        chunks_per_source: 1,
        include_answer: false,
        include_raw_content: false,
      }),
      signal: controller.signal,
    });
  } catch (error) {
    clearTimeout(timer);
    if (error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError")) {
      throw new GroqError("timeout", "Web search took too long. Please try again.", { status: 504, cause: error });
    }
    throw new GroqError("upstream_error", "Could not reach the web search service. Please try again.", {
      status: 502,
      cause: error,
    });
  }
  clearTimeout(timer);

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
      content: content.slice(0, 800),
      publishedDate: (item.published_date ?? "").trim() || null,
    });
    if (results.length >= 6) break;
  }
  return results;
}
