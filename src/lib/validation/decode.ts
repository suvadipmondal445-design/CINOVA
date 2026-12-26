import type {
  DecodeBatchResult,
  DecodeSummary,
  DecodedIdentifier,
  IdentifierType,
  ValidationIssue,
} from "../../types/corporate";
import { normalizeIdentifier, splitInputLines } from "./normalize.js";
import { detectIdentifierType } from "./detect.js";
import { validateCin } from "./cin.js";
import { validateLlpin } from "./llpin.js";

export const MAX_BATCH_IDENTIFIERS = 5000;
export const DEFAULT_CHUNK_SIZE = 100;

function unknownIssues(): ValidationIssue[] {
  return [
    {
      segment: "identifier",
      code: "unrecognised_identifier",
      message:
        "Not a recognised CIN or LLPIN format. A CIN has 21 characters (for example L85110KA1981PLC013115). An LLPIN has the form AAA-1234.",
    },
  ];
}

function buildSummaryIdentifier(result: Omit<DecodedIdentifier, "summary">): string {
  if (result.type === "CIN") {
    if (result.valid && result.cin) {
      const { listingStatus, stateCode, incorporationYear, ownershipCode } = result.cin;
      const state = stateCode.state ?? stateCode.code;
      const category = ownershipCode.label ?? ownershipCode.code;
      return `${category} · ${state} · Incorporated ${incorporationYear.year} · ${listingStatus.label}`;
    }
    const count = result.issues.length;
    return `Invalid CIN format (${count} issue${count === 1 ? "" : "s"}).`;
  }
  if (result.type === "LLPIN") {
    if (result.valid && result.llpin) {
      return `LLPIN ${result.llpin.formatted} — structural format valid`;
    }
    const count = result.issues.length;
    return `Invalid LLPIN format (${count} issue${count === 1 ? "" : "s"}).`;
  }
  return "Unrecognised identifier";
}

/**
 * Decode and validate one identifier. Pure and synchronous.
 */
export function decodeIdentifier(raw: string, row = 1): DecodedIdentifier {
  const input = raw.trim();
  const normalized = normalizeIdentifier(raw);
  const type: IdentifierType = detectIdentifierType(normalized);

  let valid = false;
  let issues: ValidationIssue[] = [];
  let cin: DecodedIdentifier["cin"];
  let llpin: DecodedIdentifier["llpin"];

  if (type === "CIN") {
    const result = validateCin(normalized);
    valid = result.valid;
    issues = result.issues;
    cin = result.cin;
  } else if (type === "LLPIN") {
    const result = validateLlpin(normalized);
    valid = result.valid;
    issues = result.issues;
    llpin = result.llpin;
  } else {
    valid = false;
    issues = unknownIssues();
  }

  const base: Omit<DecodedIdentifier, "summary"> = {
    row,
    input,
    normalized,
    type,
    valid,
    issues,
    ...(cin ? { cin } : {}),
    ...(llpin ? { llpin } : {}),
  };

  return { ...base, summary: buildSummaryIdentifier(base) };
}

export function summarizeResults(results: DecodedIdentifier[]): DecodeSummary {
  let valid = 0;
  let invalid = 0;
  let cinCount = 0;
  let llpinCount = 0;
  let unknownCount = 0;
  const seen = new Set<string>();

  for (const result of results) {
    if (result.valid) valid += 1;
    else invalid += 1;
    if (result.type === "CIN") cinCount += 1;
    else if (result.type === "LLPIN") llpinCount += 1;
    else unknownCount += 1;
    seen.add(result.normalized);
  }

  const unique = seen.size;
  const duplicates = results.length - unique;

  return {
    total: results.length,
    valid,
    invalid,
    cinCount,
    llpinCount,
    unknownCount,
    duplicates,
    unique,
  };
}

export interface DecodeBatchOptions {
  /** Number of identifiers processed between yields to the event loop. */
  chunkSize?: number;
  /** Called after each chunk with the number processed and the total. */
  onProgress?: (processed: number, total: number) => void;
  signal?: AbortSignal;
}

function yieldToEventLoop(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof setTimeout === "function") setTimeout(resolve, 0);
    else resolve();
  });
}

/**
 * Decode a multiline batch of identifiers without blocking the browser.
 *
 * Processing happens in chunks and yields to the event loop between chunks, so
 * hundreds (or thousands) of identifiers keep the UI responsive.
 */
export async function decodeBatch(
  input: string,
  options: DecodeBatchOptions = {},
): Promise<DecodeBatchResult> {
  const { chunkSize = DEFAULT_CHUNK_SIZE, onProgress, signal } = options;
  const lines = splitInputLines(input);

  if (lines.length > MAX_BATCH_IDENTIFIERS) {
    throw new RangeError(
      `Input has ${lines.length} identifiers. The limit is ${MAX_BATCH_IDENTIFIERS} per batch. Split it into smaller batches.`,
    );
  }

  // Duplicate detection based on the normalised value.
  const rowsByNormalized = new Map<string, number[]>();
  for (const line of lines) {
    const rows = rowsByNormalized.get(line.normalized);
    if (rows) rows.push(line.row);
    else rowsByNormalized.set(line.normalized, [line.row]);
  }

  const results: DecodedIdentifier[] = [];
  const safeChunk = Math.max(1, Math.floor(chunkSize));
  onProgress?.(0, lines.length);

  for (let start = 0; start < lines.length; start += safeChunk) {
    if (signal?.aborted) {
      const error = new Error("Decoding was cancelled.");
      error.name = "AbortError";
      throw error;
    }
    const end = Math.min(start + safeChunk, lines.length);
    for (let i = start; i < end; i += 1) {
      const line = lines[i];
      const decoded = decodeIdentifier(line.raw, line.row);
      decoded.normalized = line.normalized;
      const rows = rowsByNormalized.get(line.normalized);
      if (rows && rows.length > 1) {
        decoded.duplicate = { count: rows.length, firstRow: rows[0], rows: [...rows] };
      }
      results.push(decoded);
    }
    onProgress?.(end, lines.length);
    if (end < lines.length) await yieldToEventLoop();
  }

  return {
    results,
    summary: summarizeResults(results),
    generatedAt: new Date().toISOString(),
  };
}
