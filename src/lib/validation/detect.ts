import type { IdentifierType } from "../../types/corporate";

/**
 * Decide which identifier type a normalised string should be validated as.
 *
 * The detector is deliberately tolerant so that malformed identifiers still
 * reach the correct validator and receive segment-specific error messages
 * (for example, a 20-character CIN gets a "must be exactly 21 characters"
 * error instead of a generic "unknown format" error).
 */
export function detectIdentifierType(normalized: string): IdentifierType {
  if (!normalized) return "UNKNOWN";

  // Canonical LLPIN form: AAA-1234
  if (/^[A-Z]{3}-\d{4}$/.test(normalized)) return "LLPIN";

  // Any 21-character value is validated as a CIN.
  if (normalized.length === 21) return "CIN";

  // LLPIN-like values: letters + optional hyphen + digits, roughly the right shape.
  if (/^[A-Z]{2,4}-?\d{2,5}$/.test(normalized)) return "LLPIN";
  if (/^[A-Z]{3}-?\d{3,5}$/.test(normalized)) return "LLPIN";

  // Hyphenated values shaped like AAA-1234 with a bad prefix or serial still
  // reach the LLPIN validator so the exact problem segment is reported.
  if (/^[A-Z0-9]{3}-[A-Z0-9]{3,5}$/.test(normalized)) return "LLPIN";

  // CIN-like values: starts like a CIN, or is near 21 characters with mixed letters/digits.
  if (/^[LU]\d{5}/.test(normalized)) return "CIN";
  if (
    normalized.length >= 16 &&
    normalized.length <= 26 &&
    /[A-Z]/.test(normalized) &&
    /\d/.test(normalized)
  ) {
    return "CIN";
  }

  return "UNKNOWN";
}

/** True when the text looks like a CIN or LLPIN (used for decoder hand-off). */
export function looksLikeIdentifier(raw: string): boolean {
  const normalized = raw.trim().toUpperCase();
  const type = detectIdentifierType(normalized);
  return type !== "UNKNOWN";
}
