import { decodeIdentifier } from "../validation/decode.js";
import { normalizeStrictIdentifier, toValidatorLlpinInput } from "./normalize.js";
import {
  AiIdentifierExtractionSchema,
  VerificationResultSchema,
  type RegistryMetadata,
  type RegistryRecord,
  type VerificationResult,
} from "./schemas.js";

/**
 * Deterministic, exact-match local verification engine.
 *
 * Core invariants:
 * 1. ZERO fuzzy matching, ZERO Levenshtein, ZERO embedding/LLM similarity.
 * 2. Groq and Tavily NEVER establish positive company registration.
 * 3. Missing/incomplete/stale datasets produce UNVERIFIED (never NOT_FOUND or VERIFIED).
 * 4. Conflicting exact-identifier records produce CONFLICT with registeredName: null.
 * 5. Every output object is validated by VerificationResultSchema (Zod).
 */

export const DEFAULT_MAX_DATASET_AGE_DAYS = 90;

export interface RegistryIndexEntry {
  identifier: string;
  record: RegistryRecord | null;
  statusCategory: "active" | "inactive" | "unknown";
  conflict: boolean;
  conflictDetails: string[];
}

export type RegistryIndex = Map<string, RegistryIndexEntry>;

const INACTIVE_STATUS_RE =
  /\b(strike\s*off|struck\s*off|under\s+process\s+of\s+striking\s+off|dissolved|liquidated|under\s+liquidation|amalgamated|inactive|dormant|converted\s+to\s+llp|converted\s+to\s+company|vanished|closed|defunct|not\s+available\s+for\s+efiling)\b/i;

const ACTIVE_STATUS_RE = /\b(active|active\s+compliant)\b/i;

/**
 * Classify an authentic MCA legal status string without losing the original wording.
 */
export function classifyLegalStatus(rawStatus: string | null | undefined): "active" | "inactive" | "unknown" {
  const status = (rawStatus ?? "").trim();
  if (!status) return "unknown";
  // Check inactive patterns FIRST so "Active (Under Liquidation)" or "Inactive for e-filing" isn't treated as active.
  if (INACTIVE_STATUS_RE.test(status)) return "inactive";
  if (ACTIVE_STATUS_RE.test(status)) return "active";
  return "unknown";
}

/**
 * Check whether an imported registry dataset is stale or lacks a trustworthy source date.
 */
export function isDatasetStale(
  metadata: RegistryMetadata | null,
  maxAgeDays = DEFAULT_MAX_DATASET_AGE_DAYS,
  nowMs = Date.now(),
): boolean {
  if (!metadata || !metadata.sourceUpdatedAt) return true;
  const parsed = Date.parse(metadata.sourceUpdatedAt);
  if (!Number.isFinite(parsed)) return true;
  const ageMs = nowMs - parsed;
  if (ageMs < -24 * 60 * 60 * 1000) return true; // future-dated anomaly treated as untrusted/stale
  return ageMs > maxAgeDays * 24 * 60 * 60 * 1000;
}

function normalizeForComparison(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Build a fast exact-match Map index from validated RegistryRecord entries.
 * Duplicate exact rows that agree are collapsed idempotently; duplicate exact rows
 * that disagree on name, entity type, or legal status are flagged as CONFLICT.
 */
export function buildRegistryIndex(records: RegistryRecord[]): {
  index: RegistryIndex;
  activeCount: number;
  inactiveCount: number;
  conflictCount: number;
} {
  const index: RegistryIndex = new Map();

  for (const record of records) {
    const key = record.identifier.toUpperCase().replace(/[\s\-]+/g, "");
    const statusCategory = classifyLegalStatus(record.legalStatus);
    const existing = index.get(key);

    if (!existing) {
      index.set(key, {
        identifier: key,
        record,
        statusCategory,
        conflict: false,
        conflictDetails: [],
      });
      continue;
    }

    if (existing.conflict || !existing.record) {
      if (!existing.conflictDetails.includes(`${record.registeredName} (${record.legalStatus ?? "unknown"}) [${record.source}]`)) {
        existing.conflictDetails.push(`${record.registeredName} (${record.legalStatus ?? "unknown"}) [${record.source}]`);
      }
      continue;
    }

    const sameName = normalizeForComparison(existing.record.registeredName) === normalizeForComparison(record.registeredName);
    const sameType = existing.record.entityType === record.entityType;
    const sameStatus = normalizeForComparison(existing.record.legalStatus) === normalizeForComparison(record.legalStatus);

    if (sameName && sameType && sameStatus) {
      // Exact agreement across duplicate rows — idempotent, keep first record.
      continue;
    }

    const details: string[] = [
      `${existing.record.registeredName} · ${existing.record.entityType} · ${existing.record.legalStatus ?? "status unknown"} [${existing.record.source}]`,
      `${record.registeredName} · ${record.entityType} · ${record.legalStatus ?? "status unknown"} [${record.source}]`,
    ];
    existing.conflict = true;
    existing.record = null;
    existing.statusCategory = "unknown";
    existing.conflictDetails = details;
  }

  let activeCount = 0;
  let inactiveCount = 0;
  let conflictCount = 0;
  for (const entry of index.values()) {
    if (entry.conflict) conflictCount += 1;
    else if (entry.statusCategory === "inactive") inactiveCount += 1;
    else activeCount += 1;
  }

  return { index, activeCount, inactiveCount, conflictCount };
}

export interface VerifyOptions {
  maxDatasetAgeDays?: number;
  nowMs?: number;
  /** Optional explicit timestamp override for deterministic tests. */
  verifiedAtIso?: string;
}

/**
 * Deterministically verify a single CIN or LLPIN using strict exact matching
 * against a local browser-imported registry index.
 */
export function verifyIdentifier(
  rawInput: string,
  index: RegistryIndex | null,
  metadata: RegistryMetadata | null,
  options: VerifyOptions = {},
): VerificationResult {
  const nowMs = options.nowMs ?? Date.now();
  const verifiedAt = options.verifiedAtIso ?? new Date(nowMs).toISOString();
  const norm = normalizeStrictIdentifier(rawInput);

  // Detect & structurally validate using the existing deterministic decoder.
  const validatorCandidate = toValidatorLlpinInput(norm.validatorInput, norm.normalizedIdentifier);
  const decoded = decodeIdentifier(validatorCandidate, 1);
  const issues = decoded.issues.map((issue) => ({
    segment: issue.segment,
    code: issue.code,
    message: issue.message,
  }));

  const base = {
    input: norm.originalInput,
    normalizedIdentifier: norm.normalizedIdentifier,
    identifierType: decoded.type,
    structurallyValid: decoded.valid,
    registeredName: null as string | null,
    entityType: null as "Company" | "LLP" | null,
    legalStatus: null as string | null,
    incorporationDate: null as string | null,
    registrationState: null as string | null,
    roc: null as string | null,
    source: null as string | null,
    sourceRecordId: null as string | null,
    datasetVersion: metadata?.datasetVersion ?? null,
    datasetUpdatedAt: metadata?.sourceUpdatedAt ?? null,
    lastVerifiedAt: null as string | null,
    ambiguousCharacters: norm.ambiguousCharacters,
    issues,
  };

  // 1. Structural validation failure -> INVALID_FORMAT (never confused with NOT_FOUND).
  if (!decoded.valid) {
    const ambiguityNote =
      norm.ambiguousCharacters.length > 0
        ? ` Note: ${norm.ambiguousCharacters[0]}.`
        : "";
    return VerificationResultSchema.parse({
      ...base,
      verificationStatus: "INVALID_FORMAT",
      message: `${decoded.issues[0]?.message ?? "Identifier failed structural validation."}${ambiguityNote}`,
    });
  }

  // 2. No local registry dataset loaded -> UNVERIFIED (never invent names or call it nonexistent).
  if (!index || !metadata || index.size === 0) {
    return VerificationResultSchema.parse({
      ...base,
      datasetVersion: null,
      datasetUpdatedAt: null,
      verificationStatus: "UNVERIFIED",
      message:
        "Format is structurally valid, but no authorized local registry dataset is loaded. Import an MCA-derived CSV, JSON, or ZIP dataset to verify registration.",
    });
  }

  const stale = isDatasetStale(metadata, options.maxDatasetAgeDays ?? DEFAULT_MAX_DATASET_AGE_DAYS, nowMs);

  // 3. STRICT EXACT MATCH LOOKUP (Map.get — zero fuzzy matching, zero substitution).
  const entry = index.get(norm.normalizedIdentifier);

  if (!entry) {
    if (!metadata.isComplete || stale) {
      const reason = stale
        ? `the loaded dataset ("${metadata.datasetName}", updated ${metadata.sourceUpdatedAt ?? "unknown"}) is stale`
        : `the loaded dataset ("${metadata.datasetName}") is marked incomplete`;
      return VerificationResultSchema.parse({
        ...base,
        verificationStatus: "UNVERIFIED",
        message: `No exact match found, and ${reason}. This does not mean the identifier is nonexistent.`,
      });
    }
    return VerificationResultSchema.parse({
      ...base,
      lastVerifiedAt: verifiedAt,
      verificationStatus: "NOT_FOUND",
      message: `No exact record matched "${norm.normalizedIdentifier}" in the complete registry dataset "${metadata.datasetName}" (v${metadata.datasetVersion}, updated ${metadata.sourceUpdatedAt}).`,
    });
  }

  // 4. Conflicting duplicate records -> CONFLICT (never average or pick one arbitrarily).
  if (entry.conflict || !entry.record) {
    return VerificationResultSchema.parse({
      ...base,
      source: metadata.sourceName,
      lastVerifiedAt: verifiedAt,
      verificationStatus: "CONFLICT",
      conflictDetails: entry.conflictDetails,
      message: `Conflicting registry records found for "${norm.normalizedIdentifier}". Manual verification on official MCA records is required.`,
    });
  }

  const record = entry.record;

  // 5. Stale dataset -> never return VERIFIED from an outdated snapshot.
  if (stale) {
    return VerificationResultSchema.parse({
      ...base,
      source: record.source,
      sourceRecordId: record.sourceRecordId,
      verificationStatus: "UNVERIFIED",
      message: `Exact identifier matched a record in a stale dataset ("${metadata.datasetName}", updated ${metadata.sourceUpdatedAt ?? "unknown"}). Re-import a current authorized dataset to verify current status.`,
    });
  }

  // 6. Inactive / struck-off / dissolved / dormant entity -> INACTIVE (NOT INVALID!).
  if (entry.statusCategory === "inactive") {
    return VerificationResultSchema.parse({
      ...base,
      registeredName: record.registeredName,
      entityType: record.entityType,
      legalStatus: record.legalStatus,
      incorporationDate: record.incorporationDate,
      registrationState: record.registrationState,
      roc: record.roc,
      source: record.source,
      sourceRecordId: record.sourceRecordId,
      datasetVersion: record.datasetVersion,
      datasetUpdatedAt: record.sourceUpdatedAt ?? metadata.sourceUpdatedAt,
      lastVerifiedAt: verifiedAt,
      verificationStatus: "INACTIVE",
      message: `Exact match found, but recorded legal status is "${record.legalStatus ?? "Inactive"}" (not active).`,
    });
  }

  // 7. Verified exact match in a fresh, traceable authoritative dataset!
  return VerificationResultSchema.parse({
    ...base,
    registeredName: record.registeredName,
    entityType: record.entityType,
    legalStatus: record.legalStatus,
    incorporationDate: record.incorporationDate,
    registrationState: record.registrationState,
    roc: record.roc,
    source: record.source,
    sourceRecordId: record.sourceRecordId,
    datasetVersion: record.datasetVersion,
    datasetUpdatedAt: record.sourceUpdatedAt ?? metadata.sourceUpdatedAt,
    lastVerifiedAt: verifiedAt,
    verificationStatus: "VERIFIED",
    message: `Exact match verified in "${record.source}" (dataset v${record.datasetVersion}${record.sourceUpdatedAt ? `, updated ${record.sourceUpdatedAt}` : ""}).`,
  });
}

/**
 * Validate an AI-extracted identifier candidate with Zod and run it through the
 * deterministic verifier. Extraction confidence is NEVER treated as registration confidence.
 */
export function verifyAiExtractedIdentifier(
  rawAiPayload: unknown,
  index: RegistryIndex | null,
  metadata: RegistryMetadata | null,
  options: VerifyOptions = {},
): {
  extractionValid: boolean;
  extractionConfidence: number | null;
  needsManualReview: boolean;
  result: VerificationResult | null;
  error: string | null;
} {
  const parsed = AiIdentifierExtractionSchema.safeParse(rawAiPayload);
  if (!parsed.success) {
    return {
      extractionValid: false,
      extractionConfidence: null,
      needsManualReview: true,
      result: null,
      error: "AI extraction output failed strict schema validation.",
    };
  }

  const verification = verifyIdentifier(parsed.data.extracted_identifier, index, metadata, options);
  const needsManualReview =
    parsed.data.needs_manual_review ||
    parsed.data.extraction_confidence < 0.9 ||
    verification.ambiguousCharacters.length > 0 ||
    verification.verificationStatus === "INVALID_FORMAT" ||
    verification.verificationStatus === "CONFLICT";

  return {
    extractionValid: true,
    extractionConfidence: parsed.data.extraction_confidence,
    needsManualReview,
    result: verification,
    error: null,
  };
}
