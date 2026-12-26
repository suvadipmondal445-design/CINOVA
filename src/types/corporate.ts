/**
 * Shared domain types for the CIN / LLPIN validation engine.
 * These types are used by both the browser and the serverless API routes.
 */

export type IdentifierType = "CIN" | "LLPIN" | "UNKNOWN";

export type CinSegmentKey =
  | "listingStatus"
  | "industryCode"
  | "stateCode"
  | "incorporationYear"
  | "ownershipCode"
  | "registrationNumber";

export type IssueSegment = CinSegmentKey | "identifier" | "format" | "prefix" | "separator" | "serial";

export interface ValidationIssue {
  /** Which CIN/LLPIN segment the problem belongs to. */
  segment: IssueSegment;
  /** Machine-readable reason, useful for tests and analytics. */
  code: string;
  /** Plain-English explanation shown to the user. */
  message: string;
}

export interface ListingStatusBreakdown {
  raw: string;
  code: string;
  label: string;
  description: string;
  valid: boolean;
}

export interface IndustryBreakdown {
  raw: string;
  code: string;
  divisionCode: string;
  divisionLabel: string | null;
  label: string | null;
  matchedCurated: boolean;
  valid: boolean;
  note: string;
}

export interface StateBreakdown {
  raw: string;
  code: string;
  state: string | null;
  canonicalCode: string | null;
  alias: boolean;
  valid: boolean;
  note?: string;
}

export interface YearBreakdown {
  raw: string;
  year: number | null;
  valid: boolean;
  description: string;
}

export interface OwnershipBreakdown {
  raw: string;
  code: string;
  label: string | null;
  valid: boolean;
  note?: string;
}

export interface RegistrationBreakdown {
  raw: string;
  number: string;
  valid: boolean;
}

export interface CinSegmentBreakdown {
  listingStatus: ListingStatusBreakdown;
  industryCode: IndustryBreakdown;
  stateCode: StateBreakdown;
  incorporationYear: YearBreakdown;
  ownershipCode: OwnershipBreakdown;
  registrationNumber: RegistrationBreakdown;
}

export interface LlpinBreakdown {
  prefix: string;
  serial: string;
  formatted: string;
  /** True when the value matches the researched structural pattern. */
  patternValid: boolean;
  note: string;
}

export interface DuplicateInfo {
  /** How many times this identifier appears in the batch (including the first). */
  count: number;
  /** 1-based row number of the first occurrence. */
  firstRow: number;
  /** Every 1-based row where the identifier appears. */
  rows: number[];
}

export interface DecodedIdentifier {
  /** 1-based position among non-empty input entries. */
  row: number;
  /** The line as typed by the user (trimmed). */
  input: string;
  /** Trimmed and upper-cased value used for validation. */
  normalized: string;
  type: IdentifierType;
  /** True when the format is structurally valid (not an MCA verification). */
  valid: boolean;
  issues: ValidationIssue[];
  cin?: CinSegmentBreakdown;
  llpin?: LlpinBreakdown;
  duplicate?: DuplicateInfo;
  /** Short one-line human summary. */
  summary: string;
}

export interface DecodeSummary {
  total: number;
  valid: number;
  invalid: number;
  cinCount: number;
  llpinCount: number;
  unknownCount: number;
  /** Number of additional rows that repeat an earlier identifier. */
  duplicates: number;
  unique: number;
}

export interface DecodeBatchResult {
  results: DecodedIdentifier[];
  summary: DecodeSummary;
  generatedAt: string;
}

export type DecodeFilter = "all" | "valid" | "invalid" | "CIN" | "LLPIN";
