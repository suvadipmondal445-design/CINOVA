import type { ApiErrorBody, ApiErrorCode } from "../src/types/research";

export interface ApiRequest {
  method: string;
  headers: Record<string, string | string[] | undefined>;
  body: unknown;
  ip: string;
}

export interface ApiResponse {
  status: number;
  body: unknown;
  headers?: Record<string, string>;
}

export type ApiHandler = (req: ApiRequest) => Promise<ApiResponse>;

export function jsonResponse(status: number, body: unknown, headers?: Record<string, string>): ApiResponse {
  return { status, body, headers };
}

export function errorBody(code: ApiErrorCode, message: string): ApiErrorBody {
  return { ok: false, error: { code, message } };
}

export function errorResponse(status: number, code: ApiErrorCode, message: string, headers?: Record<string, string>): ApiResponse {
  return { status, body: errorBody(code, message), headers };
}

export function methodNotAllowed(method: string): ApiResponse {
  return errorResponse(405, "method_not_allowed", `Method ${method} is not supported. Use POST.`, { Allow: "POST, OPTIONS" });
}

export function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) return value as Record<string, unknown>;
  return {};
}

export function readString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** Remove control characters (except newlines/tabs) and trim. */
export function cleanText(value: unknown, maxLength: number): string {
  const text = readString(value)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, " ")
    .trim();
  return text.length > maxLength ? text.slice(0, maxLength) : text;
}

// ---------------------------------------------------------------------------
// Best-effort in-memory rate limiting per serverless instance.
// Serverless instances are ephemeral, so this is a soft protection against
// accidental loops and abuse, not a hard quota.
// ---------------------------------------------------------------------------

interface RateBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateBucket>();
let lastSweep = 0;

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

export function checkRateLimit(key: string, limit = 20, windowMs = 60_000): RateLimitResult {
  const now = Date.now();
  if (now - lastSweep > windowMs) {
    lastSweep = now;
    for (const [bucketKey, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(bucketKey);
    }
  }
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (existing.count >= limit) {
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)) };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export function rateLimitResponse(retryAfterSeconds: number): ApiResponse {
  return errorResponse(
    429,
    "rate_limited",
    `Too many requests. Please wait ${retryAfterSeconds} second${retryAfterSeconds === 1 ? "" : "s"} and try again.`,
    { "Retry-After": String(retryAfterSeconds) },
  );
}
