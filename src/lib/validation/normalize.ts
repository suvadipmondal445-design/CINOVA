/**
 * Input normalisation helpers for CIN / LLPIN batches.
 */

/**
 * Normalise one identifier: trim leading/trailing whitespace (including
 * non-breaking spaces) and convert to upper case. Internal characters are not
 * repaired, so structural errors are still reported.
 */
export function normalizeIdentifier(raw: string): string {
  return raw.replace(/^[\s\u00a0\u200b]+|[\s\u00a0\u200b]+$/g, "").toUpperCase();
}

export interface ParsedInputLine {
  /** 1-based row number among non-empty lines. */
  row: number;
  /** Trimmed line as typed. */
  raw: string;
  /** Normalised identifier. */
  normalized: string;
}

/**
 * Split a multiline input into non-empty entries.
 * Blank lines are ignored; each remaining line keeps its original text.
 */
export function splitInputLines(input: string): ParsedInputLine[] {
  const lines = input.split(/\r?\n/);
  const parsed: ParsedInputLine[] = [];
  for (const line of lines) {
    const raw = line.trim();
    if (!raw) continue;
    parsed.push({
      row: parsed.length + 1,
      raw,
      normalized: normalizeIdentifier(raw),
    });
  }
  return parsed;
}

/** Count identifiers in an input without building the full result list. */
export function countInputIdentifiers(input: string): number {
  return splitInputLines(input).length;
}

/** Trim and collapse internal whitespace in free text (research queries). */
export function cleanQueryText(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}
