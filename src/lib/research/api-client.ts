import type { CompanyResponse, ResearchResponse } from "../../types/research";
import type { ChatRequest, ChatResponse } from "../../types/chat";

/** Client-side error with a machine-readable code from /api responses. */
export class ApiClientError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
  }
}

function readErrorBody(value: unknown): { code: string; message: string } | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  if (record.ok !== false) return null;
  const error = record.error;
  if (typeof error !== "object" || error === null) return null;
  const errorRecord = error as Record<string, unknown>;
  return {
    code: typeof errorRecord.code === "string" ? errorRecord.code : "unknown_error",
    message: typeof errorRecord.message === "string" ? errorRecord.message : "The request failed.",
  };
}

async function postJson<T>(path: string, payload: unknown, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new ApiClientError(
      "Could not reach the CINOVA server. Check your internet connection and try again.",
      "network_error",
      0,
    );
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  const apiError = readErrorBody(body);
  if (apiError) {
    throw new ApiClientError(apiError.message, apiError.code, response.status);
  }

  if (!response.ok) {
    throw new ApiClientError(
      response.status === 404
        ? "The API route was not found. If you are running locally, use `npm run dev` or deploy to Vercel."
        : `The server returned an error (HTTP ${response.status}). Please try again.`,
      "http_error",
      response.status,
    );
  }

  if (body === null) {
    throw new ApiClientError("The server returned an unreadable response.", "invalid_response", response.status);
  }

  return body as T;
}

export function resolveCompanyIdentity(payload: { identifier?: string; query?: string }, signal?: AbortSignal): Promise<CompanyResponse> {
  return postJson<CompanyResponse>("/api/company", payload, signal);
}

export interface ResearchRequestPayload {
  query: string;
  mode: "web" | "supplied";
  suppliedText?: string;
  documents?: Array<{ name: string; text: string }>;
}

export function requestResearch(payload: ResearchRequestPayload, signal?: AbortSignal): Promise<ResearchResponse> {
  return postJson<ResearchResponse>("/api/research", payload, signal);
}

export function requestCopilotAnswer(payload: ChatRequest, signal?: AbortSignal): Promise<ChatResponse> {
  return postJson<ChatResponse>("/api/chat", payload, signal);
}
