import type { ApiHandler } from "../http.js";
import {
  asRecord,
  checkRateLimit,
  cleanText,
  errorResponse,
  jsonResponse,
  methodNotAllowed,
  rateLimitResponse,
  readString,
} from "../http.js";
import {
  MAX_DOCUMENT_TEXT,
  MAX_DOCUMENTS,
  MAX_QUERY_LENGTH,
  MAX_SUPPLIED_TEXT,
  MAX_TOTAL_DOCUMENT_TEXT,
  buildFallbackReport,
  decodeIfIdentifier,
  researchErrorStatus,
  runSuppliedResearch,
  runWebResearch,
  type InputDocument,
  type ResearchInputs,
} from "../research.js";
import { TtlCache, normalizeCacheKey } from "../cache.js";
import { GroqError, getAiConfig } from "../groq.js";
import type { ApiErrorCode, CompanyResearch } from "../../src/types/research";

const webReportCache = new TtlCache<CompanyResearch>({ maxEntries: 80, ttlMs: 60 * 60 * 1000 });

function mapGroqError(error: GroqError): { status: number; code: ApiErrorCode; message: string } {
  const status = researchErrorStatus(error);
  let code: ApiErrorCode = "upstream_error";
  if (error.code === "rate_limited") code = "rate_limited";
  else if (error.code === "timeout") code = "timeout";
  else if (error.code === "ai_disabled" || error.code === "missing_key") code = "ai_unavailable";
  else if (error.code === "invalid_response") code = "invalid_response";
  return { status, code, message: error.message };
}

interface DocumentsResult {
  documents: InputDocument[];
  error: string | null;
}

function readDocuments(value: unknown): DocumentsResult {
  if (value === undefined || value === null) return { documents: [], error: null };
  if (!Array.isArray(value)) return { documents: [], error: "documents must be an array of { name, text } objects." };
  const documents: InputDocument[] = [];
  let total = 0;
  for (let index = 0; index < value.length; index += 1) {
    if (documents.length >= MAX_DOCUMENTS) {
      return { documents: [], error: `Too many documents. Provide at most ${MAX_DOCUMENTS} documents per request.` };
    }
    const item = value[index];
    if (typeof item !== "object" || item === null) continue;
    const record = item as Record<string, unknown>;
    const name = cleanText(record.name, 120) || `Document ${documents.length + 1}`;
    const text = cleanText(record.text, MAX_DOCUMENT_TEXT);
    if (!text) continue;
    total += text.length;
    if (total > MAX_TOTAL_DOCUMENT_TEXT) {
      return {
        documents: [],
        error: `Supplied documents are too large. Keep the combined text under ${Math.round(MAX_TOTAL_DOCUMENT_TEXT / 1000)} thousand characters.`,
      };
    }
    documents.push({ name, text });
  }
  return { documents, error: null };
}

/**
 * POST /api/research
 * Body: { query, mode?: "web" | "supplied", suppliedText?, documents?: [{ name, text }] }
 *
 * Never blocks the decoder: when Groq is not configured this endpoint still
 * returns a transparent fallback report built from the identifier and any
 * user-supplied information.
 */
export const researchHandler: ApiHandler = async (req) => {
  if (req.method === "OPTIONS") return jsonResponse(204, null);
  if (req.method !== "POST") return methodNotAllowed(req.method);

  const limit = checkRateLimit(`research:${req.ip}`, 12, 60_000);
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterSeconds);

  const body = asRecord(req.body);
  const query = cleanText(body.query, MAX_QUERY_LENGTH);
  const suppliedText = cleanText(body.suppliedText, MAX_SUPPLIED_TEXT);
  const modeRequested = readString(body.mode) === "supplied" ? "supplied" : "web";
  const { documents, error: documentsError } = readDocuments(body.documents);
  if (documentsError) return errorResponse(400, "bad_request", documentsError);

  const hasDocuments = suppliedText.length > 0 || documents.length > 0;
  if (!query && !hasDocuments) {
    return errorResponse(
      400,
      "bad_request",
      "Enter a company name, CIN or LLPIN — or paste company information / upload a document to analyse.",
    );
  }

  const decoded = query ? decodeIfIdentifier(query) : null;
  const config = getAiConfig();
  const effectiveQuery = query || documents[0]?.name || "Supplied company information";

  const inputs: ResearchInputs = {
    query: effectiveQuery,
    decoded,
    suppliedText,
    documents,
    aiAvailable: config.available,
    aiModel: config.available ? config.defaultModel : null,
  };

  // Transparent fallback when Groq is not configured.
  if (!config.available) {
    const report = buildFallbackReport({
      query: effectiveQuery,
      decoded,
      suppliedText,
      documents,
      aiAvailable: false,
      aiModel: null,
      reason: config.reason,
    });
    return jsonResponse(200, { ok: true, report, notice: report.notices[0] ?? null });
  }

  if (modeRequested === "supplied" && !hasDocuments) {
    return errorResponse(400, "bad_request", "You selected document-only analysis, but no documents or text were provided.");
  }

  const forceRefresh = body.forceRefresh === true;
  const cacheable = modeRequested === "web" && !hasDocuments;
  const cacheKey = normalizeCacheKey(decoded?.valid ? decoded.normalized : effectiveQuery);

  if (cacheable && !forceRefresh) {
    const cached = webReportCache.get(cacheKey);
    if (cached) {
      return jsonResponse(200, {
        ok: true,
        report: cached,
        notice: cached.notices[0] ?? "Loaded recent research result from cache.",
      });
    }
  }

  try {
    const report =
      modeRequested === "supplied"
        ? await runSuppliedResearch(inputs)
        : await runWebResearch(inputs);
    if (cacheable && report.sources.length > 0 && report.identity.name) {
      webReportCache.set(cacheKey, report);
    }
    return jsonResponse(200, { ok: true, report, notice: report.notices[0] ?? null });
  } catch (error) {
    if (error instanceof GroqError) {
      const mapped = mapGroqError(error);
      return errorResponse(mapped.status, mapped.code, mapped.message, error.retryAfterSeconds ? { "Retry-After": String(error.retryAfterSeconds) } : undefined);
    }
    console.error("[research] Unexpected error:", error instanceof Error ? error.message : String(error));
    return errorResponse(500, "internal_error", "Research failed because of an unexpected server error. Please try again.");
  }
};
