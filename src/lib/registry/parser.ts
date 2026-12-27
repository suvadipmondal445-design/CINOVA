import { unzipSync, strFromU8 } from "fflate";
import { decodeIdentifier } from "../validation/decode.js";
import { canonicalDisplayIdentifier, normalizeStrictIdentifier, toValidatorLlpinInput } from "../verification/normalize.js";
import {
  RegistryRecordSchema,
  type RegistryRecord,
} from "../verification/schemas.js";

/**
 * Pure client-side parser for authorized MCA-derived registry files (CSV, JSON, ZIP).
 *
 * Strictly rejects malformed rows — they are counted and reported, never silently
 * inserted into the verified registry index. Contains zero hardcoded company records.
 */

export interface RegistryImportOptions {
  datasetName: string;
  datasetVersion: string;
  sourceName: string;
  sourceUpdatedAt: string | null;
  isComplete: boolean;
}

export interface ImportErrorSample {
  row: number;
  file: string;
  rawIdentifier: string;
  reason: string;
}

export interface ParsedRegistryResult {
  records: RegistryRecord[];
  rejectedCount: number;
  errors: ImportErrorSample[];
  format: "csv" | "json" | "zip";
  processedFiles: string[];
}

const MAX_ERROR_SAMPLES = 50;

function normalizeHeaderKey(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

const ID_KEYS = [
  "identifier",
  "cin",
  "llpin",
  "corporate_identification_number",
  "llp_identification_number",
  "cin_llpin",
  "company_cin",
  "llp_id",
  "registration_id",
];

const NAME_KEYS = [
  "registered_name",
  "entity_name",
  "company_name",
  "companyname",
  "llp_name",
  "llpname",
  "legal_name",
  "name",
];

const TYPE_KEYS = ["entity_type", "type", "company_type"];
const STATUS_KEYS = ["legal_status", "company_status", "companystatus", "current_status", "llp_status", "status"];
const DATE_KEYS = ["incorporation_date", "date_of_registration", "registration_date", "date_of_incorporation", "inc_date"];
const STATE_KEYS = ["registration_state", "registered_state", "company_state_code", "state", "state_code"];
const ROC_KEYS = ["roc", "registrar_of_companies", "company_roc_code", "roc_code"];
const SOURCE_KEYS = ["source", "registry_source"];
const RECORD_ID_KEYS = ["source_record_id", "record_id", "sr_no", "id"];
const UPDATED_KEYS = ["source_updated_at", "updated_at", "last_updated", "snapshot_date"];

function pickField(row: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const val = row[key];
    if (typeof val === "string" && val.trim()) return val.trim();
    if (typeof val === "number" && Number.isFinite(val)) return String(val);
  }
  return null;
}

/** RFC-4180 aware single CSV line parser (supports quoted commas & escaped quotes). */
export function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      fields.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

function validateRow(
  rawRow: Record<string, unknown>,
  rowNumber: number,
  fileName: string,
  options: RegistryImportOptions,
  errors: ImportErrorSample[],
): RegistryRecord | null {
  const recordError = (rawIdentifier: string, reason: string) => {
    if (errors.length < MAX_ERROR_SAMPLES) {
      errors.push({ row: rowNumber, file: fileName, rawIdentifier: rawIdentifier.slice(0, 60), reason });
    }
  };

  const normalizedRow: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rawRow)) {
    normalizedRow[normalizeHeaderKey(key)] = value;
  }

  const rawId = pickField(normalizedRow, ID_KEYS);
  if (!rawId) {
    recordError("(empty)", "Missing CIN/LLPIN identifier field.");
    return null;
  }

  const norm = normalizeStrictIdentifier(rawId);
  const decoded = decodeIdentifier(toValidatorLlpinInput(norm.validatorInput, norm.normalizedIdentifier), rowNumber);
  if (!decoded.valid || (decoded.type !== "CIN" && decoded.type !== "LLPIN")) {
    recordError(rawId, decoded.issues[0]?.message ?? "Invalid CIN/LLPIN format.");
    return null;
  }

  const registeredName = pickField(normalizedRow, NAME_KEYS);
  if (!registeredName) {
    recordError(rawId, "Missing registered company/LLP name.");
    return null;
  }

  const rawEntityType = pickField(normalizedRow, TYPE_KEYS)?.toLowerCase() ?? "";
  const entityType: "Company" | "LLP" =
    rawEntityType.includes("llp") || decoded.type === "LLPIN" ? "LLP" : "Company";

  const candidate = {
    identifier: norm.normalizedIdentifier,
    displayIdentifier: canonicalDisplayIdentifier(norm.normalizedIdentifier, decoded.type),
    registeredName,
    entityType,
    legalStatus: pickField(normalizedRow, STATUS_KEYS) ?? null,
    incorporationDate: pickField(normalizedRow, DATE_KEYS) ?? null,
    registrationState: pickField(normalizedRow, STATE_KEYS) ?? (decoded.cin?.stateCode.state ?? null),
    roc: pickField(normalizedRow, ROC_KEYS) ?? null,
    source: pickField(normalizedRow, SOURCE_KEYS) ?? options.sourceName,
    sourceRecordId: pickField(normalizedRow, RECORD_ID_KEYS) ?? null,
    sourceUpdatedAt: pickField(normalizedRow, UPDATED_KEYS) ?? options.sourceUpdatedAt,
    datasetVersion: options.datasetVersion,
  };

  const parsed = RegistryRecordSchema.safeParse(candidate);
  if (!parsed.success) {
    recordError(rawId, parsed.error.issues[0]?.message ?? "Record failed schema validation.");
    return null;
  }
  return parsed.data;
}

/** Parse CSV text in chunks, reporting progress periodically for large files. */
export function parseRegistryCsvText(
  text: string,
  fileName: string,
  options: RegistryImportOptions,
  onProgress?: (fraction: number) => void,
): { records: RegistryRecord[]; rejectedCount: number; errors: ImportErrorSample[] } {
  const cleanText = text.replace(/^\uFEFF/, "");
  const lines = cleanText.split(/\r?\n/);
  const records: RegistryRecord[] = [];
  const errors: ImportErrorSample[] = [];
  let rejectedCount = 0;

  let headerIndex = -1;
  let headers: string[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line) continue;
    headerIndex = i;
    headers = parseCsvLine(line).map(normalizeHeaderKey);
    break;
  }
  if (headerIndex < 0 || headers.length === 0) {
    return {
      records: [],
      rejectedCount: 1,
      errors: [{ row: 1, file: fileName, rawIdentifier: "(file)", reason: "CSV file has no header row." }],
    };
  }

  const totalLines = Math.max(1, lines.length - headerIndex - 1);
  for (let i = headerIndex + 1; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line) continue;
    const values = parseCsvLine(line);
    const rowObj: Record<string, unknown> = {};
    for (let col = 0; col < headers.length; col += 1) {
      if (!headers[col]) continue;
      rowObj[headers[col]] = (values[col] ?? "").trim();
    }
    const valid = validateRow(rowObj, i + 1, fileName, options, errors);
    if (valid) records.push(valid);
    else rejectedCount += 1;

    if (onProgress && (i - headerIndex) % 2000 === 0) {
      onProgress(Math.min(0.99, (i - headerIndex) / totalLines));
    }
  }
  onProgress?.(1);
  return { records, rejectedCount, errors };
}

/** Parse JSON text containing an array of objects or `{ records | data: [...] }`. */
export function parseRegistryJsonText(
  text: string,
  fileName: string,
  options: RegistryImportOptions,
  onProgress?: (fraction: number) => void,
): { records: RegistryRecord[]; rejectedCount: number; errors: ImportErrorSample[] } {
  const cleanText = text.replace(/^\uFEFF/, "").trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleanText) as unknown;
  } catch {
    return {
      records: [],
      rejectedCount: 1,
      errors: [{ row: 1, file: fileName, rawIdentifier: "(file)", reason: "Invalid JSON syntax." }],
    };
  }

  let rows: unknown[] | null = null;
  if (Array.isArray(parsed)) {
    rows = parsed;
  } else if (parsed && typeof parsed === "object") {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.records)) rows = obj.records;
    else if (Array.isArray(obj.data)) rows = obj.data;
    else if (Array.isArray(obj.entities)) rows = obj.entities;
  }

  if (!rows) {
    return {
      records: [],
      rejectedCount: 1,
      errors: [
        {
          row: 1,
          file: fileName,
          rawIdentifier: "(file)",
          reason: "JSON must be an array of records or an object with a records/data/entities array.",
        },
      ],
    };
  }

  const records: RegistryRecord[] = [];
  const errors: ImportErrorSample[] = [];
  let rejectedCount = 0;
  const total = Math.max(1, rows.length);

  for (let i = 0; i < rows.length; i += 1) {
    const item = rows[i];
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      rejectedCount += 1;
      if (errors.length < MAX_ERROR_SAMPLES) {
        errors.push({ row: i + 1, file: fileName, rawIdentifier: "(row)", reason: "JSON item is not an object." });
      }
      continue;
    }
    const valid = validateRow(item as Record<string, unknown>, i + 1, fileName, options, errors);
    if (valid) records.push(valid);
    else rejectedCount += 1;

    if (onProgress && i % 2000 === 0) {
      onProgress(Math.min(0.99, i / total));
    }
  }
  onProgress?.(1);
  return { records, rejectedCount, errors };
}

/**
 * Parse a CSV, JSON, or ZIP file (containing CSV/JSON files) from an ArrayBuffer.
 */
export function parseRegistryBuffer(
  buffer: ArrayBuffer,
  fileName: string,
  options: RegistryImportOptions,
  onProgress?: (fraction: number) => void,
): ParsedRegistryResult {
  const lower = fileName.toLowerCase();

  if (lower.endsWith(".zip")) {
    let entries: Record<string, Uint8Array>;
    try {
      entries = unzipSync(new Uint8Array(buffer));
    } catch {
      return {
        records: [],
        rejectedCount: 1,
        errors: [{ row: 1, file: fileName, rawIdentifier: "(zip)", reason: "Could not read ZIP archive." }],
        format: "zip",
        processedFiles: [],
      };
    }

    const supportedNames = Object.keys(entries).filter((name) => {
      const lowerEntry = name.toLowerCase();
      return !name.endsWith("/") && !lowerEntry.includes("__macosx/") && (lowerEntry.endsWith(".csv") || lowerEntry.endsWith(".json"));
    });
    if (supportedNames.length === 0) {
      return {
        records: [],
        rejectedCount: 1,
        errors: [{ row: 1, file: fileName, rawIdentifier: "(zip)", reason: "ZIP contains no .csv or .json files." }],
        format: "zip",
        processedFiles: [],
      };
    }

    const allRecords: RegistryRecord[] = [];
    const allErrors: ImportErrorSample[] = [];
    let totalRejected = 0;

    supportedNames.forEach((entryName, idx) => {
      const text = strFromU8(entries[entryName]);
      const baseProgress = idx / supportedNames.length;
      const span = 1 / supportedNames.length;
      const partial = entryName.toLowerCase().endsWith(".json")
        ? parseRegistryJsonText(text, entryName, options, (f) => onProgress?.(baseProgress + f * span))
        : parseRegistryCsvText(text, entryName, options, (f) => onProgress?.(baseProgress + f * span));
      allRecords.push(...partial.records);
      totalRejected += partial.rejectedCount;
      for (const err of partial.errors) {
        if (allErrors.length < MAX_ERROR_SAMPLES) allErrors.push(err);
      }
    });

    onProgress?.(1);
    return {
      records: allRecords,
      rejectedCount: totalRejected,
      errors: allErrors,
      format: "zip",
      processedFiles: supportedNames,
    };
  }

  const text = new TextDecoder("utf-8").decode(buffer);
  if (lower.endsWith(".json")) {
    const res = parseRegistryJsonText(text, fileName, options, onProgress);
    return { ...res, format: "json", processedFiles: [fileName] };
  }
  const res = parseRegistryCsvText(text, fileName, options, onProgress);
  return { ...res, format: "csv", processedFiles: [fileName] };
}
