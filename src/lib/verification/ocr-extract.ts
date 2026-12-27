import { normalizeStrictIdentifier, toValidatorLlpinInput } from "./normalize.js";
import { decodeIdentifier } from "../validation/decode.js";

/**
 * Client-side identifier candidate extractor for pasted documents and OCR text.
 *
 * Rules:
 * - Extracts exact raw candidate substrings without modifying characters.
 * - Flags visually ambiguous characters (O/0, I/1, S/5, B/8) for manual review.
 * - NEVER silently converts an ambiguous OCR token into a different identifier.
 */

export interface ExtractedIdentifierCandidate {
  rawMatch: string;
  normalizedIdentifier: string;
  identifierType: "CIN" | "LLPIN" | "UNKNOWN";
  structurallyValid: boolean;
  ambiguousCharacters: string[];
  needsManualReview: boolean;
}

const CIN_CANDIDATE_RE = /\b[LU][A-Z0-9]{20}\b/gi;
const LLPIN_CANDIDATE_RE = /\b[A-Z0-9]{3}-[A-Z0-9]{4}\b/gi;
const LLPIN_PREFIX_CONTEXT_RE = /\b(?:llpin|llp\s*(?:id|no|number|identification))\b/i;

export function extractIdentifierCandidates(text: string): ExtractedIdentifierCandidate[] {
  if (!text.trim()) return [];

  const seen = new Set<string>();
  const candidates: ExtractedIdentifierCandidate[] = [];

  const add = (rawMatch: string) => {
    const norm = normalizeStrictIdentifier(rawMatch);
    if (!norm.normalizedIdentifier || seen.has(norm.normalizedIdentifier)) return;
    seen.add(norm.normalizedIdentifier);

    const decoded = decodeIdentifier(toValidatorLlpinInput(norm.validatorInput, norm.normalizedIdentifier), 1);
    if (decoded.type === "UNKNOWN") return;

    candidates.push({
      rawMatch: rawMatch.trim(),
      normalizedIdentifier: norm.normalizedIdentifier,
      identifierType: decoded.type,
      structurallyValid: decoded.valid,
      ambiguousCharacters: norm.ambiguousCharacters,
      needsManualReview: !decoded.valid || norm.ambiguousCharacters.length > 0,
    });
  };

  let match: RegExpExecArray | null;
  CIN_CANDIDATE_RE.lastIndex = 0;
  while ((match = CIN_CANDIDATE_RE.exec(text)) !== null) {
    add(match[0]);
  }

  LLPIN_CANDIDATE_RE.lastIndex = 0;
  while ((match = LLPIN_CANDIDATE_RE.exec(text)) !== null) {
    const token = match[0];
    // Avoid obvious non-LLPIN hyphenated tokens like FY-2025 or ISO-9001 unless near LLP context.
    if (/^(?:FY|ISO|PIN|SEC|REF|DOC|STD|DIN|PAN|GST|ACT|MOD|VER)-/i.test(token)) continue;
    const around = text.slice(Math.max(0, match.index - 40), Math.min(text.length, match.index + token.length + 40));
    if (/^[A-Z]{3}-\d{4}$/i.test(token) || LLPIN_PREFIX_CONTEXT_RE.test(around)) {
      add(token);
    }
  }

  return candidates;
}
