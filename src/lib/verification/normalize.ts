import type { IdentifierType } from "../../types/corporate";

/**
 * Strict identifier normalization utilities.
 *
 * Rules:
 * - Uppercase letters.
 * - Trim leading/trailing whitespace and zero-width characters.
 * - Remove permitted separators (spaces and hyphens) for the exact lookup key.
 * - Preserve the original user input verbatim for display and audit logs.
 * - NEVER substitute visually similar characters (O <-> 0, I <-> 1, S <-> 5, B <-> 8).
 * - NEVER apply fuzzy repair.
 */

export interface StrictNormalizationResult {
  /** Exact input passed in by the user (only zero-width invisible control chars kept untouched for audit). */
  originalInput: string;
  /** Uppercase exact lookup key with permitted separators (spaces, hyphens) removed (e.g. "AAB1234"). */
  normalizedIdentifier: string;
  /** Uppercase trimmed string keeping internal structure for structural validator compatibility. */
  validatorInput: string;
  /** Visually ambiguous characters detected (flagged for human review, never mutated). */
  ambiguousCharacters: string[];
}

const ZERO_WIDTH_RE = /[\u00a0\u200b-\u200d\ufeff]/g;

/**
 * Normalize an identifier strictly without mutating alphanumeric characters.
 * Example: "aab-1234" -> normalizedIdentifier "AAB1234", validatorInput "AAB-1234".
 * Example: " aab 1234 " -> normalizedIdentifier "AAB1234", validatorInput "AAB1234".
 */
export function normalizeStrictIdentifier(raw: string): StrictNormalizationResult {
  const originalInput = raw;
  const trimmed = raw.replace(ZERO_WIDTH_RE, " ").trim().toUpperCase();
  const normalizedIdentifier = trimmed.replace(/[\s\-]+/g, "");
  const ambiguousCharacters = detectAmbiguousChars(normalizedIdentifier);

  return {
    originalInput,
    normalizedIdentifier,
    validatorInput: trimmed,
    ambiguousCharacters,
  };
}

/**
 * Canonical display form for a valid normalized identifier.
 * LLPINs display with a hyphen ("AAA-1234") while exact lookup keys omit it ("AAB1234").
 */
export function canonicalDisplayIdentifier(normalizedIdentifier: string, type: IdentifierType): string {
  if (type === "LLPIN" && /^[A-Z]{3}\d{4}$/.test(normalizedIdentifier)) {
    return `${normalizedIdentifier.slice(0, 3)}-${normalizedIdentifier.slice(3)}`;
  }
  return normalizedIdentifier;
}

/**
 * Detect OCR-confusable characters (O/0, I/1, S/5, B/8) ONLY where they are
 * actually suspicious (for example letters inside digit segments or vice versa).
 * Never modifies the identifier!
 */
export function detectAmbiguousChars(normalizedIdentifier: string): string[] {
  const warnings: string[] = [];

  if (/^[LU]/.test(normalizedIdentifier) && normalizedIdentifier.length === 21) {
    // Digit-only segments in CIN: industry (1..6), year (8..12), reg number (15..21)
    const digitSegments: Array<[string, string]> = [
      ["industry code", normalizedIdentifier.slice(1, 6)],
      ["incorporation year", normalizedIdentifier.slice(8, 12)],
      ["registration number", normalizedIdentifier.slice(15, 21)],
    ];
    for (const [label, segment] of digitSegments) {
      if (/[OISB]/.test(segment)) {
        const chars = Array.from(new Set(segment.match(/[OISB]/g) ?? []));
        warnings.push(`Letter(s) ${chars.join(", ")} in numeric ${label} (check O/0, I/1, S/5, B/8 manually)`);
      }
    }
    // Letter-only segments in CIN: state (6..8), category (12..15)
    const letterSegments: Array<[string, string]> = [
      ["state code", normalizedIdentifier.slice(6, 8)],
      ["category code", normalizedIdentifier.slice(12, 15)],
    ];
    for (const [label, segment] of letterSegments) {
      if (/[0158]/.test(segment)) {
        const chars = Array.from(new Set(segment.match(/[0158]/g) ?? []));
        warnings.push(`Digit(s) ${chars.join(", ")} in alphabetic ${label} (check 0/O, 1/I, 5/S, 8/B manually)`);
      }
    }
  } else if (normalizedIdentifier.length === 7) {
    const prefix = normalizedIdentifier.slice(0, 3);
    const serial = normalizedIdentifier.slice(3, 7);
    if (/[0158]/.test(prefix)) {
      const chars = Array.from(new Set(prefix.match(/[0158]/g) ?? []));
      warnings.push(`Digit(s) ${chars.join(", ")} in LLPIN letter prefix (check 0/O, 1/I, 5/S, 8/B manually)`);
    }
    if (/[OISB]/.test(serial)) {
      const chars = Array.from(new Set(serial.match(/[OISB]/g) ?? []));
      warnings.push(`Letter(s) ${chars.join(", ")} in LLPIN numeric serial (check O/0, I/1, S/5, B/8 manually)`);
    }
  }

  return warnings;
}

/**
 * Format a strict 7-char LLPIN key ("AAB1234") as "AAB-1234" only when passing
 * into the existing hyphen-expecting structural LLPIN validator, without
 * changing any alphanumeric character or repairing invalid shapes.
 */
export function toValidatorLlpinInput(validatorInput: string, normalizedIdentifier: string): string {
  if (/^[A-Z0-9]{3}-[A-Z0-9]{4}$/.test(validatorInput)) return validatorInput;
  if (/^[A-Z]{3}\d{4}$/.test(normalizedIdentifier) && !validatorInput.includes("-")) {
    return `${normalizedIdentifier.slice(0, 3)}-${normalizedIdentifier.slice(3)}`;
  }
  return validatorInput;
}
