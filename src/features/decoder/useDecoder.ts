import { useCallback, useMemo, useRef, useState } from "react";
import {
  countInputIdentifiers,
  decodeBatch,
  decodeIdentifier,
  MAX_BATCH_IDENTIFIERS,
  normalizeIdentifier,
  splitInputLines,
} from "../../lib/validation";
import type { DecodeBatchResult } from "../../types/corporate";
import type { CompanyResponse } from "../../types/research";
import { fetchCompanyLookupCached } from "./lookup-cache";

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

export const VERIFY_PROGRESS_STEPS = [
  "Checking identifier format…",
  "Searching company registry information…",
  "Retrieving company records…",
  "Matching identifier with company name…",
  "Preparing verification result…",
] as const;

const MAX_AUTO_PARALLEL_LOOKUPS = 10;

export function useDecoder(initialInput = "") {
  const [input, setInput] = useState(initialInput);
  const [batch, setBatch] = useState<DecodeBatchResult | null>(null);
  const [status, setStatus] = useState<DecodeStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [progressStage, setProgressStage] = useState<string>("");
  const [liveResults, setLiveResults] = useState<Record<string, CompanyResponse>>({});
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);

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
    const reqId = ++requestIdRef.current;

    setStatus("decoding");
    setError(null);
    setProgress(0.1);
    setProgressStage(VERIFY_PROGRESS_STEPS[0]);
    setLiveResults({});

    // STRICT VALIDATION GATE: ONLY launch Process B (live discovery) for identifiers
    // that pass FULL structural & semantic validation (never invalid CINs/LLPINs!).
    const uniqueCandidates = Array.from(
      new Set(
        splitInputLines(text)
          .map((line) => normalizeIdentifier(line.raw))
          .filter((norm) => {
            const decoded = decodeIdentifier(norm, 1);
            return decoded.valid && (decoded.type === "CIN" || decoded.type === "LLPIN");
          }),
      ),
    ).slice(0, MAX_AUTO_PARALLEL_LOOKUPS);

    let stageTimer: ReturnType<typeof setInterval> | null = null;
    if (uniqueCandidates.length > 0) {
      let stepIdx = 1;
      setProgressStage(VERIFY_PROGRESS_STEPS[1]);
      stageTimer = setInterval(() => {
        stepIdx = Math.min(VERIFY_PROGRESS_STEPS.length - 1, stepIdx + 1);
        setProgressStage(VERIFY_PROGRESS_STEPS[stepIdx]);
        setProgress((prev) => Math.max(prev, Math.min(0.92, 0.2 + stepIdx * 0.18)));
      }, 1_400);
    }

    try {
      // PROCESS A (Format Validation) + PROCESS B (Live Company Discovery) IN PARALLEL!
      const processA = decodeBatch(text, {
        chunkSize: 100,
        signal: controller.signal,
        onProgress: (processed, count) => {
          const frac = count > 0 ? processed / count : 0;
          setProgress((prev) => Math.max(prev, uniqueCandidates.length > 0 ? Math.min(0.25, frac * 0.25) : frac));
        },
      });

      const processB =
        uniqueCandidates.length > 0
          ? Promise.allSettled(
              uniqueCandidates.map((id) =>
                fetchCompanyLookupCached(id).then((res) => ({ id, res })),
              ),
            )
          : Promise.resolve([] as PromiseSettledResult<{ id: string; res: CompanyResponse }>[]);

      const [decodedBatch, lookupOutcomes] = await Promise.all([processA, processB]);
      if (controller.signal.aborted || requestIdRef.current !== reqId) return;

      const validNormalizedSet = new Set(
        decodedBatch.results
          .filter((r) => r.valid && (r.type === "CIN" || r.type === "LLPIN"))
          .map((r) => r.normalized),
      );

      const resolvedMap: Record<string, CompanyResponse> = {};
      for (const outcome of lookupOutcomes) {
        if (outcome.status === "fulfilled") {
          const { id, res } = outcome.value;
          if (!validNormalizedSet.has(id)) continue;
          const expectedNoSep = id.toUpperCase().replace(/[\s\-]+/g, "");
          if (
            res.liveVerification &&
            res.liveVerification.normalizedIdentifier.toUpperCase().replace(/[\s\-]+/g, "") !== expectedNoSep
          ) {
            continue;
          }
          if (res.liveVerification?.verificationStatus === "INVALID_FORMAT") continue;
          resolvedMap[id] = res;
        }
      }

      setProgressStage(VERIFY_PROGRESS_STEPS[4]);
      setLiveResults(resolvedMap);
      setBatch(decodedBatch);
      setStatus("done");
      setProgress(1);
    } catch (caught) {
      if (caught instanceof Error && caught.name === "AbortError") return;
      if (requestIdRef.current !== reqId) return;
      setError(caught instanceof Error ? caught.message : "Decoding failed. Please try again.");
      setStatus("error");
    } finally {
      if (stageTimer) clearInterval(stageTimer);
    }
  }, [input]);

  const clearAll = useCallback(() => {
    requestIdRef.current += 1;
    abortRef.current?.abort();
    setInput("");
    setBatch(null);
    setLiveResults({});
    setStatus("idle");
    setProgress(0);
    setProgressStage("");
    setError(null);
  }, []);

  const loadExample = useCallback(() => {
    requestIdRef.current += 1;
    abortRef.current?.abort();
    setInput(EXAMPLE_INPUT);
    setBatch(null);
    setLiveResults({});
    setStatus("idle");
    setProgress(0);
    setProgressStage("");
    setError(null);
  }, []);

  return {
    input,
    setInput,
    batch,
    liveResults,
    status,
    progress,
    progressStage,
    error,
    lineCount,
    inputStats,
    run,
    clearAll,
    loadExample,
  };
}
