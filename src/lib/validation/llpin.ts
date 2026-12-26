import type { LlpinBreakdown, ValidationIssue } from "../../types/corporate";

/**
 * LLPIN rules researched for this project:
 *  - An LLPIN (Limited Liability Partnership Identification Number) is a
 *    7-character alphanumeric identifier written as AAA-1234: three letters,
 *    a hyphen and four digits (8 characters including the hyphen).
 *  - It is a serial identifier only. It does not encode state, year of
 *    incorporation, listing status or ownership type.
 *  - Foreign LLPs receive an FLLPIN, which is outside this validator.
 *
 * The LLPIN is different from a CIN and is never parsed as one.
 */
export const LLPIN_PATTERN = /^[A-Z]{3}-\d{4}$/;
export const LLPIN_LENGTH = 8;

export interface LlpinValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
  llpin?: LlpinBreakdown;
}

/**
 * Validate a normalised LLPIN value.
 * Structural validation only: it does not confirm that the LLP is registered.
 */
export function validateLlpin(normalized: string): LlpinValidationResult {
  const issues: ValidationIssue[] = [];
  const prefix = normalized.slice(0, 3);
  const separator = normalized.slice(3, 4);
  const serial = normalized.slice(4);

  if (normalized.length !== LLPIN_LENGTH) {
    issues.push({
      segment: "format",
      code: "invalid_llpin_length",
      message: `LLPIN must be 8 characters in the format AAA-1234 (3 letters, hyphen, 4 digits); found ${normalized.length} character${normalized.length === 1 ? "" : "s"}.`,
    });
  }

  if (!/^[A-Z]{3}$/.test(prefix)) {
    issues.push({
      segment: "prefix",
      code: "invalid_llpin_prefix",
      message: `LLPIN prefix must contain three letters (positions 1–3); found "${prefix || "nothing"}".`,
    });
  }

  if (separator !== "-") {
    issues.push({
      segment: "separator",
      code: "missing_llpin_separator",
      message: "LLPIN must have a hyphen after the three-letter prefix (for example AAA-1234).",
    });
  }

  if (!/^\d{4}$/.test(serial)) {
    issues.push({
      segment: "serial",
      code: "invalid_llpin_serial",
      message: `LLPIN serial must contain four digits after the hyphen; found "${serial || "nothing"}".`,
    });
  }

  const valid = LLPIN_PATTERN.test(normalized);
  const llpin: LlpinBreakdown = {
    prefix,
    serial,
    formatted: valid ? `${prefix}-${serial}` : normalized,
    patternValid: valid,
    note: "An LLPIN is only a serial identifier. It does not encode state, incorporation year, listing status or ownership type. State, incorporation date, designated partners and status must be checked in official MCA records.",
  };

  return { valid, issues, llpin };
}
