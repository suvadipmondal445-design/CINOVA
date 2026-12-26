import { useCallback, useMemo, useRef, useState } from "react";
import {
  countInputIdentifiers,
  decodeBatch,
  MAX_BATCH_IDENTIFIERS,
  splitInputLines,
} from "../../lib/validation";
import type { DecodeBatchResult } from "../../types/corporate";

/**
 * Example batch for the "Example input" button.
 * - L85110KA1981PLC013115 is the publicly documented CIN of Infosys Limited.
 * - All other values are synthetic illustrations of format rules.
 */
export const EXAMPLE_INPUT = [
  "L85110KA1981PLC013115",
  "U62011KA2025PTC123456",
  "AAA-1234",
  "  u70200mh2023ptc045678  ",
  "U62011MH2024PTC12345",
  "U62011ZZ2025PTC123456",
  "U62A11KA2025PTC123456",
  "AAB-9032",
  "AAA1234",
  "not-an-identifier",
  "AAA-1234",
].join("\n");

export type DecodeStatus = "idle" | "decoding" | "done" | "error";

export function useDecoder(initialInput = "") {
  const [input, setInput] = useState(initialInput);
  const [batch, setBatch] = useState<DecodeBatchResult | null>(null);
  const [status, setStatus] = useState<DecodeStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const inputStats = useMemo(() => {
    const lines = splitInputLines(input);
    const unique = new Set(lines.map((line) => line.normalized)).size;
    return {
      total: lines.length,
      unique,
      duplicates: lines.length - unique,
      tooLarge: lines.length > MAX_BATCH_IDENTIFIERS,
    };
  }, [input]);

  const lineCount = useMemo(() => countInputIdentifiers(input), [input]);

  const run = useCallback(async () => {
    const text = input;
    const total = countInputIdentifiers(text);
    if (total === 0) {
      setError("Paste at least one CIN or LLPIN (one per line) before decoding.");
      setStatus("error");
      return;
    }
    if (total > MAX_BATCH_IDENTIFIERS) {
      setError(
        `Input has ${total} identifiers. The limit is ${MAX_BATCH_IDENTIFIERS} per batch. Split it into smaller batches.`,
      );
      setStatus("error");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStatus("decoding");
    setError(null);
    setProgress(0);

    try {
      const result = await decodeBatch(text, {
        chunkSize: 100,
        signal: controller.signal,
        onProgress: (processed, count) => setProgress(count > 0 ? processed / count : 0),
      });
      if (controller.signal.aborted) return;
      setBatch(result);
      setStatus("done");
      setProgress(1);
    } catch (caught) {
      if (caught instanceof Error && caught.name === "AbortError") return;
      setError(caught instanceof Error ? caught.message : "Decoding failed. Please try again.");
      setStatus("error");
    }
  }, [input]);

  const clearAll = useCallback(() => {
    abortRef.current?.abort();
    setInput("");
    setBatch(null);
    setStatus("idle");
    setProgress(0);
    setError(null);
  }, []);

  const loadExample = useCallback(() => {
    abortRef.current?.abort();
    setInput(EXAMPLE_INPUT);
    setBatch(null);
    setStatus("idle");
    setProgress(0);
    setError(null);
  }, []);

  return {
    input,
    setInput,
    batch,
    status,
    progress,
    error,
    lineCount,
    inputStats,
    run,
    clearAll,
    loadExample,
  };
}
