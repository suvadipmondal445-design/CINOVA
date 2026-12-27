import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  Hash,
  Layers,
  Loader2,
  RotateCcw,
  Search,
  ShieldAlert,
  Telescope,
  XCircle,
} from "lucide-react";
import { Button, ComicBadge, CopyButton } from "@devbrock/comic-ui";
import type { CinSegmentBreakdown, DecodedIdentifier } from "../../../types/corporate";
import type { CompanyResponse } from "../../../types/research";
import { useRegistry } from "../../../lib/registry/RegistryContext";
import { verifyIdentifier } from "../../../lib/verification/engine";
import type { EvidenceAuthority, LiveVerificationResult, VerificationStatus } from "../../../lib/verification/schemas";
import { ApiClientError } from "../../../lib/research/api-client";
import { resultToText } from "../../../lib/validation";
import { fetchCompanyLookupCached, getCachedCompanyLookup } from "../lookup-cache";

const STATUS_BADGE_STYLE: Record<VerificationStatus, { label: string; className: string }> = {
  VERIFIED: { label: "VERIFIED", className: "bg-gamma-green text-white border-ink" },
  CORROBORATED: { label: "CORROBORATED", className: "bg-hero-blue text-white border-ink" },
  SECONDARY_SOURCE: { label: "SECONDARY SOURCE", className: "bg-card text-foreground border-ink" },
  INVALID_FORMAT: { label: "INVALID FORMAT", className: "bg-hero-red text-white border-ink" },
  NOT_FOUND: { label: "NOT FOUND", className: "bg-destructive/90 text-white border-ink" },
  INACTIVE: { label: "INACTIVE", className: "bg-muted text-foreground border-ink" },
  UNVERIFIED: { label: "UNVERIFIED", className: "bg-hero-yellow text-[#0d0d0d] border-ink" },
  CONFLICT: { label: "CONFLICT", className: "bg-cosmic-orange text-[#0d0d0d] border-ink" },
};

const AUTHORITY_LABELS: Record<EvidenceAuthority, { label: string; className: string }> = {
  authoritative: { label: "Authoritative MCA / Gov", className: "bg-gamma-green text-white border-ink" },
  "secondary-registry": { label: "Secondary registry", className: "bg-hero-blue text-white border-ink" },
  other: { label: "Web source", className: "bg-muted text-foreground border-ink" },
};

interface ResultCardProps {
  result: DecodedIdentifier;
  /** Automatically call live verification on mount if not already provided. */
  autoLookup?: boolean;
  /** Pre-fetched parallel verification result from useDecoder's Promise.all run. */
  initialLookup?: CompanyResponse;
}

const MCA_MASTER_DATA_URL = "https://www.mca.gov.in/content/mca/global/en/mca/master-data.html";

type LookupState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; data: CompanyResponse }
  | { status: "error"; message: string };

interface SegmentTile {
  label: string;
  raw: string;
  decoded: string;
  valid: boolean;
  tone: string;
  note?: string;
}

const SEGMENT_TONES: Record<keyof CinSegmentBreakdown, string> = {
  listingStatus: "bg-hero-blue text-white",
  industryCode: "bg-hero-yellow text-[#0d0d0d]",
  stateCode: "bg-gamma-green text-white",
  incorporationYear: "bg-cosmic-orange text-[#0d0d0d]",
  ownershipCode: "bg-mutant-purple text-white",
  registrationNumber: "bg-hero-red text-white",
};

function buildCinTiles(cin: CinSegmentBreakdown): SegmentTile[] {
  const industryDecoded = cin.industryCode.valid
    ? cin.industryCode.label ??
      (cin.industryCode.divisionLabel
        ? `${cin.industryCode.divisionLabel} (division level)`
        : "Recognised NIC division")
    : "Invalid industry code";
  return [
    {
      label: "Listing status",
      raw: cin.listingStatus.raw || "—",
      decoded: cin.listingStatus.valid ? cin.listingStatus.label : "Must be L or U",
      valid: cin.listingStatus.valid,
      tone: SEGMENT_TONES.listingStatus,
      note: cin.listingStatus.valid ? cin.listingStatus.description : undefined,
    },
    {
      label: "Industry code (NIC)",
      raw: cin.industryCode.raw || "—",
      decoded: industryDecoded,
      valid: cin.industryCode.valid,
      tone: SEGMENT_TONES.industryCode,
      note: cin.industryCode.valid ? cin.industryCode.note : undefined,
    },
    {
      label: "State / jurisdiction",
      raw: cin.stateCode.raw || "—",
      decoded: cin.stateCode.valid
        ? `${cin.stateCode.state}${cin.stateCode.alias && cin.stateCode.canonicalCode ? ` (alias of ${cin.stateCode.canonicalCode})` : ""}`
        : "Unrecognised state code",
      valid: cin.stateCode.valid,
      tone: SEGMENT_TONES.stateCode,
      note: cin.stateCode.note,
    },
    {
      label: "Incorporation year",
      raw: cin.incorporationYear.raw || "—",
      decoded: cin.incorporationYear.valid
        ? cin.incorporationYear.description
        : cin.incorporationYear.description,
      valid: cin.incorporationYear.valid,
      tone: SEGMENT_TONES.incorporationYear,
    },
    {
      label: "Company category",
      raw: cin.ownershipCode.raw || "—",
      decoded: cin.ownershipCode.valid
        ? cin.ownershipCode.label ?? "Recognised category code"
        : "Unrecognised category code",
      valid: cin.ownershipCode.valid,
      tone: SEGMENT_TONES.ownershipCode,
      note: cin.ownershipCode.note,
    },
    {
      label: "ROC registration no.",
      raw: cin.registrationNumber.raw || "—",
      decoded: cin.registrationNumber.valid ? "Six-digit Registrar number" : "Must be six digits",
      valid: cin.registrationNumber.valid,
      tone: SEGMENT_TONES.registrationNumber,
    },
  ];
}

function CinSegments({ cin }: { cin: CinSegmentBreakdown }) {
  const tiles = buildCinTiles(cin);
  return (
    <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
      {tiles.map((tile, index) => (
        <div
          key={tile.label}
          className={`cinova-enter flex flex-col border-2 bg-background ${tile.valid ? "border-ink" : "border-destructive ring-2 ring-destructive/30"}`}
          style={{ animationDelay: `${index * 45}ms` }}
        >
          <div
            className={`flex items-center justify-between gap-2 border-b-2 border-ink px-2.5 py-1 font-body text-[10px] font-extrabold uppercase tracking-wider ${tile.tone}`}
          >
            <span>{tile.label}</span>
            {tile.valid ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-label="Segment valid" />
            ) : (
              <XCircle className="h-3.5 w-3.5 shrink-0" aria-label="Segment invalid" />
            )}
          </div>
          <div className="flex flex-1 flex-col gap-1 px-2.5 py-2">
            <div className="cinova-mono text-lg font-extrabold leading-none">{tile.raw}</div>
            <div className="font-body text-xs font-semibold leading-snug">{tile.decoded}</div>
            {tile.note && (
              <div className="mt-0.5 font-body text-[11px] leading-snug text-muted-foreground">{tile.note}</div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function LlpinBreakdownView({ result }: { result: DecodedIdentifier }) {
  if (!result.llpin) return null;
  const llpin = result.llpin;
  const parts = [
    { label: "Letter prefix", value: llpin.prefix || "—", detail: "Positions 1–3 · three letters" },
    { label: "Separator", value: "-", detail: "Position 4 · hyphen" },
    { label: "Serial", value: llpin.serial || "—", detail: "Positions 5–8 · four digits" },
  ];
  return (
    <div className="space-y-3">
      <div className="grid gap-2.5 sm:grid-cols-3">
        {parts.map((part, index) => (
          <div
            key={part.label}
            className={`cinova-enter border-2 bg-background ${llpin.patternValid ? "border-ink" : "border-destructive ring-2 ring-destructive/30"}`}
            style={{ animationDelay: `${index * 60}ms` }}
          >
            <div className="border-b-2 border-ink bg-muted px-2.5 py-1 font-body text-[10px] font-extrabold uppercase tracking-wider">
              {part.label}
            </div>
            <div className="px-2.5 py-2">
              <div className="cinova-mono text-lg font-extrabold leading-none">{part.value}</div>
              <div className="mt-1 font-body text-[11px] text-muted-foreground">{part.detail}</div>
            </div>
          </div>
        ))}
      </div>
      <div className="flex gap-2 border-2 border-ink bg-accent/30 p-2.5 font-body text-xs">
        <Layers className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>
          <strong>Structural check only.</strong> {llpin.note} State, incorporation date, designated partners
          and status must be checked in official MCA records.
        </p>
      </div>
    </div>
  );
}

function lookupMatchesIdentifier(data: CompanyResponse | undefined, normalized: string): data is CompanyResponse {
  if (!data) return false;
  if (data.liveVerification?.verificationStatus === "INVALID_FORMAT") return false;
  const expectedNoSep = normalized.toUpperCase().replace(/[\s\-]+/g, "");
  if (data.liveVerification) {
    return data.liveVerification.normalizedIdentifier.toUpperCase().replace(/[\s\-]+/g, "") === expectedNoSep;
  }
  const idCin = data.identity.cin?.toUpperCase().replace(/[\s\-]+/g, "");
  const idLlpin = data.identity.llpin?.toUpperCase().replace(/[\s\-]+/g, "");
  if (idCin && idCin !== expectedNoSep) return false;
  if (idLlpin && idLlpin !== expectedNoSep) return false;
  return true;
}

export function ResultCard({ result, autoLookup = false, initialLookup }: ResultCardProps) {
  const { index: registryIndex, metadata: registryMeta } = useRegistry();
  const verification = useMemo(
    () => verifyIdentifier(result.input, registryIndex, registryMeta),
    [result.input, registryIndex, registryMeta],
  );
  const typeLabel = verification.identifierType === "UNKNOWN" ? "UNRECOGNISED" : verification.identifierType;
  const canLookup = result.valid && verification.structurallyValid && (result.type === "CIN" || result.type === "LLPIN");

  const [lookup, setLookup] = useState<LookupState>(() => {
    if (!canLookup) return { status: "idle" };
    if (lookupMatchesIdentifier(initialLookup, result.normalized)) {
      return { status: "done", data: initialLookup };
    }
    const cached = getCachedCompanyLookup(result.normalized);
    return lookupMatchesIdentifier(cached, result.normalized)
      ? { status: "done", data: cached }
      : { status: "idle" };
  });
  const abortRef = useRef(false);
  const autoTriggeredRef = useRef(false);
  const reqIdRef = useRef(0);

  useEffect(() => {
    reqIdRef.current += 1;
    autoTriggeredRef.current = false;
    if (!canLookup) {
      setLookup({ status: "idle" });
      return;
    }
    if (lookupMatchesIdentifier(initialLookup, result.normalized)) {
      setLookup({ status: "done", data: initialLookup });
      return;
    }
    const cached = getCachedCompanyLookup(result.normalized);
    if (lookupMatchesIdentifier(cached, result.normalized)) {
      setLookup({ status: "done", data: cached });
    } else {
      setLookup({ status: "idle" });
    }
  }, [canLookup, initialLookup, result.normalized]);

  const runLookup = useCallback(async (force = false) => {
    if (!canLookup) return;
    if (!force) {
      const cached = getCachedCompanyLookup(result.normalized);
      if (lookupMatchesIdentifier(cached, result.normalized)) {
        setLookup({ status: "done", data: cached });
        return;
      }
    }
    const reqId = ++reqIdRef.current;
    setLookup({ status: "loading" });

    try {
      const data = await fetchCompanyLookupCached(result.normalized, force);
      if (abortRef.current || reqIdRef.current !== reqId) return;
      if (!lookupMatchesIdentifier(data, result.normalized)) {
        setLookup({ status: "idle" });
        return;
      }
      setLookup({ status: "done", data });
    } catch (caught) {
      if (abortRef.current || reqIdRef.current !== reqId) return;
      const message =
        caught instanceof ApiClientError
          ? caught.message
          : "Could not look up the company name right now. Please try again.";
      setLookup({ status: "error", message });
    }
  }, [canLookup, result.normalized]);

  useEffect(() => {
    abortRef.current = false;
    return () => {
      abortRef.current = true;
    };
  }, []);

  useEffect(() => {
    if (
      autoLookup &&
      canLookup &&
      !initialLookup &&
      !autoTriggeredRef.current &&
      !getCachedCompanyLookup(result.normalized)
    ) {
      autoTriggeredRef.current = true;
      void runLookup(false);
    }
  }, [autoLookup, canLookup, initialLookup, result.normalized, runLookup]);

  const resolvedIdentity = canLookup && lookup.status === "done" ? lookup.data.identity : null;
  const liveVerification: LiveVerificationResult | null =
    canLookup && lookup.status === "done" ? (lookup.data.liveVerification ?? null) : null;
  const resolvedName =
    canLookup && liveVerification?.verificationStatus !== "CONFLICT"
      ? (liveVerification?.entityName ?? resolvedIdentity?.name ?? null)
      : null;
  const resolvedSources = canLookup && lookup.status === "done" ? lookup.data.sources : [];

  // Local authoritative dataset takes precedence when VERIFIED/INACTIVE/CONFLICT;
  // otherwise surface the strict evidence-driven live web verification status.
  const effectiveStatus: VerificationStatus =
    verification.verificationStatus === "VERIFIED" ||
    verification.verificationStatus === "INACTIVE" ||
    verification.verificationStatus === "CONFLICT" ||
    verification.verificationStatus === "INVALID_FORMAT"
      ? verification.verificationStatus
      : liveVerification
        ? liveVerification.verificationStatus
        : verification.verificationStatus;
  const badgeStyle = STATUS_BADGE_STYLE[effectiveStatus];

  return (
    <article
      id={`result-row-${result.row}`}
      className={`cinova-pop border-3 bg-card shadow-panel ${
        result.valid ? "border-ink" : "border-destructive"
      }`}
      aria-label={`Result for row ${result.row}: ${result.normalized || "empty"}`}
    >
      <header className="flex flex-col gap-3 border-b-3 border-ink bg-muted/40 p-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 border-2 border-ink bg-card px-2 py-0.5 font-body text-[11px] font-extrabold uppercase tracking-wide shadow-panel">
              <Hash className="h-3 w-3" aria-hidden="true" />
              {result.row}
            </span>
            {result.valid && (
              <span className="inline-flex items-center gap-1 border-2 border-ink bg-gamma-green px-2 py-0.5 font-body text-[11px] font-extrabold uppercase tracking-wide text-white shadow-panel">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                FORMAT VALID
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1 border-2 px-2 py-0.5 font-body text-[11px] font-extrabold uppercase tracking-wide shadow-panel ${badgeStyle.className}`}
            >
              {effectiveStatus === "VERIFIED" ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : effectiveStatus === "INVALID_FORMAT" || effectiveStatus === "NOT_FOUND" ? (
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {badgeStyle.label}
            </span>
            <ComicBadge variant="default" color={result.type === "LLPIN" ? "mutant" : result.type === "CIN" ? "secondary" : "accent"}>
              {typeLabel}
            </ComicBadge>
            {result.duplicate && (
              <ComicBadge variant="default" color="accent">
                <Copy aria-hidden="true" />
                Duplicate ×{result.duplicate.count}
              </ComicBadge>
            )}
          </div>
          <p className="cinova-mono mt-2 break-all text-base font-extrabold sm:text-lg">
            {result.normalized || "(empty)"}
          </p>
          {canLookup && effectiveStatus !== "INVALID_FORMAT" && (
            ((verification.verificationStatus === "VERIFIED" || verification.verificationStatus === "INACTIVE") && verification.registeredName) || resolvedName ? (
              <p className="mt-1 break-words font-display text-2xl leading-tight tracking-wide text-foreground">
                {((verification.verificationStatus === "VERIFIED" || verification.verificationStatus === "INACTIVE") && verification.registeredName) || resolvedName}
              </p>
            ) : null
          )}
          {!canLookup && result.type !== "UNKNOWN" && (
            <p className="mt-1 font-body text-xs font-semibold text-destructive">
              Invalid identifier — company research skipped.
            </p>
          )}
          <p className="mt-1 font-body text-xs text-muted-foreground">{result.summary}</p>
        </div>

        <div className="flex flex-wrap gap-2 sm:shrink-0 sm:justify-end">
          <CopyButton
            text={result.normalized}
            variant="outline"
            size="sm"
            successMessage="Identifier copied"
            aria-label={`Copy identifier from row ${result.row}`}
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" /> Copy ID
          </CopyButton>
          <CopyButton
            text={resultToText(result)}
            variant="outline"
            size="sm"
            successMessage="Result copied"
            aria-label={`Copy full result from row ${result.row}`}
          >
            Copy result
          </CopyButton>
          {canLookup && (
            <>
              <Button
                type="button"
                variant="impact"
                size="sm"
                onClick={() => void runLookup(lookup.status === "done" || lookup.status === "error")}
                disabled={lookup.status === "loading"}
              >
                {lookup.status === "loading" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : lookup.status === "done" ? (
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Search className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {lookup.status === "loading"
                  ? "Verifying…"
                  : lookup.status === "done"
                    ? "Re-verify online"
                    : "Verify online"}
              </Button>
              <Button asChild variant="heroBlue" size="sm">
                <Link to={`/intelligence?q=${encodeURIComponent(result.normalized)}`}>
                  <Telescope className="h-3.5 w-3.5" aria-hidden="true" />
                  Research company
                </Link>
              </Button>
            </>
          )}
        </div>
      </header>

      <div className="space-y-4 p-4">
        {/* LOCAL REGISTRY STATUS (KEPT SEPARATE FROM LIVE WEB VERIFICATION) */}
        {!registryMeta && result.valid ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-2 border-dashed border-ink/50 bg-background px-3 py-2 font-body text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <strong>Local registry dataset:</strong> Not loaded.
            </span>
            <span className="text-[11px]">Live web verification runs independently below.</span>
          </div>
        ) : (
        <div className="border-2 border-ink bg-background p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-ink/40 pb-2">
            <span className="flex items-center gap-1.5 font-body text-[11px] font-extrabold uppercase tracking-wider">
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              Deterministic Registry Verification
            </span>
            <span className="font-body text-[10px] font-semibold text-muted-foreground">
              Exact key: <span className="cinova-mono font-bold text-foreground">{verification.normalizedIdentifier || "—"}</span>
            </span>
          </div>

          <dl className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <div className="border border-ink/30 bg-card px-2.5 py-1.5">
              <dt className="font-body text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Original input</dt>
              <dd className="cinova-mono break-all text-xs font-semibold">{verification.input || "—"}</dd>
            </div>
            <div className="border border-ink/30 bg-card px-2.5 py-1.5">
              <dt className="font-body text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Structural validity</dt>
              <dd className="font-body text-xs font-semibold">{verification.structurallyValid ? "Valid format" : "Invalid format"}</dd>
            </div>
            <div className="border border-ink/30 bg-card px-2.5 py-1.5">
              <dt className="font-body text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Registered name (local registry)</dt>
              <dd className="font-body text-xs font-bold">
                {!canLookup ? (
                  <span className="font-normal italic text-muted-foreground">Not searched — identifier failed validation</span>
                ) : (verification.verificationStatus === "VERIFIED" || verification.verificationStatus === "INACTIVE") && verification.registeredName ? (
                  verification.registeredName
                ) : (
                  <span className="font-normal italic text-muted-foreground">Not found in local registry</span>
                )}
              </dd>
            </div>
            <div className="border border-ink/30 bg-card px-2.5 py-1.5">
              <dt className="font-body text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Legal status</dt>
              <dd className="font-body text-xs font-semibold">
                {!canLookup ? (
                  <span className="font-normal italic text-muted-foreground">Not searched</span>
                ) : (
                  verification.legalStatus ?? <span className="font-normal italic text-muted-foreground">Not found in retrieved evidence</span>
                )}
              </dd>
            </div>
          </dl>

          <p className="mt-2 font-body text-xs text-foreground">{verification.message}</p>

          {(verification.source || verification.datasetVersion || verification.datasetUpdatedAt) && (
            <p className="mt-1 font-body text-[11px] text-muted-foreground">
              Source: {verification.source ?? "—"}
              {verification.datasetVersion ? ` · Dataset v${verification.datasetVersion}` : ""}
              {verification.datasetUpdatedAt ? ` · Snapshot: ${verification.datasetUpdatedAt}` : ""}
            </p>
          )}

          {verification.conflictDetails && verification.conflictDetails.length > 0 && (
            <div className="mt-2 border-2 border-ink bg-cosmic-orange/25 p-2 font-body text-xs">
              <p className="font-extrabold">Conflicting registry records (manual MCA check required):</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {verification.conflictDetails.map((detail, idx) => (
                  <li key={`${detail}-${idx}`}>{detail}</li>
                ))}
              </ul>
            </div>
          )}

          {verification.ambiguousCharacters.length > 0 && (
            <div className="mt-2 flex items-start gap-1.5 border border-ink bg-hero-yellow/30 p-2 font-body text-[11px]">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                <strong>Ambiguous OCR characters detected (not auto-corrected):</strong>{" "}
                {verification.ambiguousCharacters.join(" · ")}
              </span>
            </div>
          )}
        </div>
        )}

        {canLookup && lookup.status === "loading" && (
          <div
            className="flex items-center gap-2.5 border-2 border-ink bg-hero-yellow/25 p-3 font-body text-sm"
            role="status"
            aria-live="polite"
          >
            <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
            <span>Looking up the registered company name and details from public sources…</span>
          </div>
        )}

        {canLookup && lookup.status === "done" && liveVerification && (
          <div className="cinova-pop border-3 border-ink bg-card p-3.5 shadow-panel">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b-2 border-dashed border-ink/50 pb-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <Building2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    {liveVerification.entityName ? "Primary registered name" : "Live web verification"} ({liveVerification.queriesRun.length} exact queries · {liveVerification.independentSourceCount} independent source{liveVerification.independentSourceCount === 1 ? "" : "s"})
                  </p>
                  <p className="break-words font-display text-2xl leading-tight tracking-wide">
                    {liveVerification.entityName ??
                      (liveVerification.verificationStatus === "CONFLICT"
                        ? "Conflicting entity names tied — manual MCA verification required."
                        : "Format valid — registered entity not established by available research.")}
                  </p>
                  {liveVerification.nameRanking && liveVerification.nameRanking.primaryRegisteredName && (
                    <p className="mt-0.5 font-body text-xs font-semibold text-muted-foreground">
                      {liveVerification.nameRanking.independentSupportingSourceCount} independent source
                      {liveVerification.nameRanking.independentSupportingSourceCount === 1 ? "" : "s"} support this name
                      {liveVerification.nameRanking.rawMatchingResultCount > liveVerification.nameRanking.independentSupportingSourceCount
                        ? ` (${liveVerification.nameRanking.rawMatchingResultCount} raw matches deduplicated)`
                        : ""}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {liveVerification.nameRanking && liveVerification.nameRanking.confidenceScore > 0 && (
                  <span className="inline-flex items-center gap-1 border-2 border-ink bg-hero-yellow px-2 py-0.5 font-body text-[11px] font-extrabold uppercase tracking-wide text-[#0d0d0d]">
                    Confidence: {liveVerification.nameRanking.confidenceLabel} ({liveVerification.nameRanking.confidenceScore}%)
                  </span>
                )}
                <span className={`inline-flex items-center gap-1 border-2 px-2 py-0.5 font-body text-[11px] font-extrabold uppercase tracking-wide ${STATUS_BADGE_STYLE[liveVerification.verificationStatus].className}`}>
                  {STATUS_BADGE_STYLE[liveVerification.verificationStatus].label}
                </span>
              </div>
            </div>

            <dl className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <div className="border-2 border-ink bg-background px-2.5 py-1.5">
                <dt className="font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Identifier</dt>
                <dd className="cinova-mono text-xs font-bold">{liveVerification.identifier}</dd>
              </div>
              <div className="border-2 border-ink bg-background px-2.5 py-1.5">
                <dt className="font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Entity type</dt>
                <dd className="font-body text-xs font-semibold">{liveVerification.entityType ?? "—"}</dd>
              </div>
              <div className="border-2 border-ink bg-background px-2.5 py-1.5">
                <dt className="font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Incorporation date</dt>
                <dd className="font-body text-xs font-semibold">{liveVerification.incorporationDate ?? <span className="italic text-muted-foreground">Not found in retrieved evidence</span>}</dd>
              </div>
              <div className="border-2 border-ink bg-background px-2.5 py-1.5">
                <dt className="font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Legal status</dt>
                <dd className="font-body text-xs font-semibold">{liveVerification.legalStatus ?? <span className="italic text-muted-foreground">Not found in retrieved evidence</span>}</dd>
              </div>
              {liveVerification.registeredLocation && (
                <div className="border-2 border-ink bg-background px-2.5 py-1.5 sm:col-span-2 lg:col-span-4">
                  <dt className="font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Registered location</dt>
                  <dd className="font-body text-xs font-semibold">{liveVerification.registeredLocation}</dd>
                </div>
              )}
            </dl>

            <p className="mt-2.5 font-body text-xs">{liveVerification.message}</p>

            {liveVerification.summary && (
              <p className="mt-1.5 font-body text-xs text-muted-foreground">
                <strong>Evidence summary:</strong> {liveVerification.summary}
              </p>
            )}

            {liveVerification.discrepancyNote && (
              <div className="mt-2 border-2 border-ink bg-cosmic-orange/25 p-2 font-body text-xs">
                <strong>Discrepancy:</strong> {liveVerification.discrepancyNote}
              </div>
            )}

            {liveVerification.nameRanking &&
              (liveVerification.nameRanking.candidateRanking.length > 0 ||
                liveVerification.nameRanking.otherNamesFound.length > 0) && (
                <details className="mt-2.5 border-2 border-ink bg-background p-2.5">
                  <summary className="cursor-pointer font-body text-xs font-extrabold uppercase tracking-wide">
                    View name-ranking research ({liveVerification.nameRanking.candidateRanking.length} candidate
                    {liveVerification.nameRanking.candidateRanking.length === 1 ? "" : "s"} ·{" "}
                    {liveVerification.nameRanking.rawMatchingResultCount} raw /{" "}
                    {liveVerification.nameRanking.independentSupportingSourceCount} independent)
                  </summary>
                  <div className="mt-2.5 space-y-2.5 border-t border-dashed border-ink/40 pt-2.5 font-body text-xs">
                    <p className="text-muted-foreground">{liveVerification.nameRanking.selectionExplanation}</p>

                    {liveVerification.nameRanking.candidateRanking.length > 0 && (
                      <div className="space-y-2">
                        {liveVerification.nameRanking.candidateRanking.map((cand, idx) => (
                          <div
                            key={`${cand.normalizedName}-${idx}`}
                            className={`border-2 p-2 ${idx === 0 && liveVerification.nameRanking?.primaryRegisteredName ? "border-ink bg-hero-yellow/15" : "border-ink/40 bg-card"}`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold">
                                {idx === 0 && liveVerification.nameRanking?.primaryRegisteredName ? "#1 · " : `#${idx + 1} · `}
                                {cand.name}
                              </span>
                              <span className="text-[11px] font-bold">
                                {cand.weightedEvidenceScore} pts · {cand.confidenceShare}% share
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              {cand.independentSourceCount} independent source
                              {cand.independentSourceCount === 1 ? "" : "s"} · {cand.rawResultCount} raw match
                              {cand.rawResultCount === 1 ? "" : "es"}
                              {cand.authoritativeSourceCount > 0 ? ` · ${cand.authoritativeSourceCount} authoritative` : ""}
                            </p>
                            <div className="mt-1 flex flex-wrap gap-x-2.5 gap-y-1">
                              {cand.supportingSources.map((src) => (
                                <a
                                  key={src.url}
                                  href={src.url}
                                  target="_blank"
                                  rel="noreferrer noopener"
                                  className="inline-flex items-center gap-0.5 text-[11px] font-semibold underline underline-offset-2"
                                >
                                  {src.sourceName} (+{src.weight})
                                  <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                                </a>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {liveVerification.nameRanking.otherNamesFound.length > 0 && (
                      <div className="space-y-1 border-t border-dashed border-ink/30 pt-2">
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                          Other names found in web research
                        </p>
                        <ul className="space-y-1">
                          {liveVerification.nameRanking.otherNamesFound.map((alt, idx) => (
                            <li key={`${alt.name}-${idx}`} className="text-[11px]">
                              <span className="font-semibold">{alt.name}</span>{" "}
                              <span className="text-muted-foreground">— {alt.explanation}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </details>
              )}

            {liveVerification.analysis && (
              <div className="mt-3 space-y-3 border-t-2 border-dashed border-ink/40 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Structured Company Analysis ({liveVerification.analysis.identifierType})
                  </p>
                  <span className="border border-ink bg-background px-2 py-0.5 font-body text-[10px] font-extrabold uppercase tracking-wide">
                    {liveVerification.analysis.evidenceStatus}
                  </span>
                </div>

                {(() => {
                  const d = liveVerification.analysis!.companyDetails;
                  const isCin = liveVerification.analysis!.identifierType === "CIN";
                  const entries: Array<[string, string | null]> = isCin
                    ? [
                        ["Category", d.category],
                        ["Subcategory", d.subcategory],
                        ["Class", d.class],
                        ["ROC", d.roc],
                        ["Registration no.", d.registrationNumber],
                        ["Authorized capital", d.authorizedCapital],
                        ["Paid-up capital", d.paidUpCapital],
                        ["Listing status", d.listingStatus],
                        ["State", d.state],
                        ["PIN code", d.pinCode],
                        ["Last filing", d.lastFilingInfo],
                      ]
                    : [
                        ["ROC", d.roc],
                        ["Registration no.", d.registrationNumber],
                        ["State", d.state],
                        ["PIN code", d.pinCode],
                      ];
                  const populated = entries.filter(([, val]) => Boolean(val));
                  if (populated.length === 0) return null;
                  return (
                    <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                      {populated.map(([label, val]) => (
                        <div key={label} className="border border-ink/40 bg-background px-2.5 py-1.5">
                          <dt className="font-body text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</dt>
                          <dd className="break-words font-body text-xs font-semibold">{val}</dd>
                        </div>
                      ))}
                    </dl>
                  );
                })()}

                {liveVerification.analysis.companyDetails.directors.length > 0 && (
                  <div className="border border-ink/40 bg-background px-2.5 py-2 font-body text-xs">
                    <span className="font-bold uppercase tracking-wide text-muted-foreground">Directors / Key Management: </span>
                    <span className="font-semibold">{liveVerification.analysis.companyDetails.directors.join(", ")}</span>
                  </div>
                )}

                {liveVerification.analysis.companyDetails.designatedPartners.length > 0 && (
                  <div className="border border-ink/40 bg-background px-2.5 py-2 font-body text-xs">
                    <span className="font-bold uppercase tracking-wide text-muted-foreground">Designated Partners: </span>
                    <span className="font-semibold">{liveVerification.analysis.companyDetails.designatedPartners.join(", ")}</span>
                  </div>
                )}

                {liveVerification.analysis.conflicts.length > 0 && (
                  <div className="border-2 border-ink bg-cosmic-orange/25 p-2 font-body text-xs">
                    <p className="font-extrabold">Source conflicts detected:</p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4">
                      {liveVerification.analysis.conflicts.map((conflict, idx) => (
                        <li key={`${conflict}-${idx}`}>{conflict}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {liveVerification.analysis.fieldEvidence.length > 0 && (
                  <div className="space-y-1">
                    <p className="font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                      Per-field source citations ({liveVerification.analysis.fieldEvidence.length})
                    </p>
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {liveVerification.analysis.fieldEvidence.map((fe, idx) => (
                        <div key={`${fe.field}-${idx}`} className="border border-ink/30 bg-background px-2 py-1.5 font-body text-[11px]">
                          <span className="font-bold">{fe.field}:</span> {fe.value}{" "}
                          <a
                            href={fe.sourceUrl}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="inline-flex items-center gap-0.5 font-semibold underline underline-offset-2"
                          >
                            [{fe.sourceTitle || fe.sourceType}]
                            <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {liveVerification.analysis.missingFields.length > 0 && (
                  <p className="font-body text-[11px] text-muted-foreground">
                    <strong>Missing from retrieved sources:</strong> {liveVerification.analysis.missingFields.join(", ")}
                  </p>
                )}
              </div>
            )}

            {liveVerification.evidence.length > 0 && (
              <div className="mt-3 space-y-2">
                <p className="font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  Retrieved exact-match evidence ({liveVerification.evidence.length})
                </p>
                {liveVerification.evidence.map((item) => {
                  const auth = AUTHORITY_LABELS[item.authority];
                  return (
                    <div key={item.sourceUrl} className="border-2 border-ink bg-background p-2.5 font-body text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <a
                          href={item.sourceUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="inline-flex items-center gap-1 font-bold underline underline-offset-2"
                        >
                          {item.sourceName}
                          <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                        </a>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`border px-1.5 py-0.5 text-[10px] font-extrabold uppercase ${auth.className}`}>
                            {auth.label}
                          </span>
                          {item.ambiguousBulkData && (
                            <span className="border border-ink bg-hero-yellow px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-[#0d0d0d]">
                              Ambiguous bulk record
                            </span>
                          )}
                          {item.sourceDate && (
                            <span className="text-[10px] text-muted-foreground">{item.sourceDate}</span>
                          )}
                        </div>
                      </div>
                      <p className="mt-1.5 border-l-2 border-ink/40 pl-2 italic text-muted-foreground">
                        “{item.exactMatchingText}”
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 font-body text-[11px] text-muted-foreground">
              <span>Checked {new Date(liveVerification.checkedAt).toLocaleString("en-IN")}</span>
              <a
                href={MCA_MASTER_DATA_URL}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-0.5 font-semibold underline underline-offset-2 hover:text-foreground"
              >
                Verify on MCA master data
                <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}

        {canLookup && lookup.status === "done" && !liveVerification && resolvedName && (
          <div className="cinova-pop border-2 border-dashed border-ink bg-hero-yellow/15 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <Building2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Supplementary web discovery (UNVERIFIED — not proof of registration)
                  </p>
                  <p className="break-words font-display text-xl leading-tight tracking-wide">{resolvedName}</p>
                </div>
              </div>
              <ComicBadge variant="default" color="accent">
                Unverified hint
              </ComicBadge>
            </div>

            {(resolvedIdentity?.incorporationDate || resolvedIdentity?.roc || resolvedIdentity?.industry || resolvedIdentity?.website) && (
              <dl className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {resolvedIdentity.incorporationDate && (
                  <div className="border-2 border-ink bg-background px-2.5 py-1.5">
                    <dt className="font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Incorporation</dt>
                    <dd className="font-body text-xs font-semibold">{resolvedIdentity.incorporationDate}</dd>
                  </div>
                )}
                {resolvedIdentity.roc && (
                  <div className="border-2 border-ink bg-background px-2.5 py-1.5">
                    <dt className="font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">ROC</dt>
                    <dd className="font-body text-xs font-semibold">{resolvedIdentity.roc}</dd>
                  </div>
                )}
                {resolvedIdentity.industry && (
                  <div className="border-2 border-ink bg-background px-2.5 py-1.5">
                    <dt className="font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Industry</dt>
                    <dd className="font-body text-xs font-semibold">{resolvedIdentity.industry}</dd>
                  </div>
                )}
                {resolvedIdentity.website && (
                  <div className="border-2 border-ink bg-background px-2.5 py-1.5">
                    <dt className="font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Website</dt>
                    <dd className="break-all font-body text-xs font-semibold">
                      <a
                        href={resolvedIdentity.website}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1 underline underline-offset-2"
                      >
                        {resolvedIdentity.website.replace(/^https?:\/\//i, "").replace(/\/$/, "")}
                        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    </dd>
                  </div>
                )}
              </dl>
            )}

            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-body text-[11px] text-muted-foreground">
              <span>{lookup.data.notice ?? "Verify details on official MCA master data."}</span>
              {resolvedSources.slice(0, 3).map((source, idx) =>
                source.url ? (
                  <a
                    key={source.id}
                    href={source.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-0.5 font-semibold underline underline-offset-2 hover:text-foreground"
                  >
                    Source {idx + 1}
                    <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                  </a>
                ) : null,
              )}
              <a
                href={MCA_MASTER_DATA_URL}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-0.5 font-semibold underline underline-offset-2 hover:text-foreground"
              >
                MCA master data
                <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}

        {canLookup && lookup.status === "done" && !liveVerification && !resolvedName && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-2 border-dashed border-ink bg-background p-3 font-body text-xs">
            <p className="text-muted-foreground">
              {result.valid ? "Format valid. Registered entity name could not be verified. " : ""}
              {lookup.data.notice ?? "No matching company name was found in public sources."}{" "}
              <a
                href={MCA_MASTER_DATA_URL}
                target="_blank"
                rel="noreferrer noopener"
                className="font-semibold underline underline-offset-2"
              >
                Check MCA master data
              </a>
              .
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => void runLookup(true)}>
              <RotateCcw className="h-3 w-3" aria-hidden="true" /> Retry lookup
            </Button>
          </div>
        )}

        {canLookup && lookup.status === "error" && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-2 border-dashed border-destructive bg-destructive/10 p-3 font-body text-xs">
            <p className="text-destructive">
              <strong>Identity lookup unavailable:</strong> {lookup.message}{" "}
              <a
                href={MCA_MASTER_DATA_URL}
                target="_blank"
                rel="noreferrer noopener"
                className="font-semibold underline underline-offset-2"
              >
                Check MCA master data
              </a>
              .
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => void runLookup(true)}>
              <RotateCcw className="h-3 w-3" aria-hidden="true" /> Retry
            </Button>
          </div>
        )}

        {result.cin && <CinSegments cin={result.cin} />}

        {result.llpin && <LlpinBreakdownView result={result} />}

        {result.type === "UNKNOWN" && (
          <div className="flex gap-2 border-2 border-dashed border-ink bg-background p-3 font-body text-sm">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-hero-red" aria-hidden="true" />
            <div>
              <p className="font-semibold">This value is not a CIN or an LLPIN.</p>
              <p className="mt-1 text-muted-foreground">
                A CIN has 21 characters. An LLPIN looks like <span className="cinova-mono font-semibold">AAA-1234</span>.
                Check for extra characters, missing digits or a different identifier type (for example PAN or GSTIN).
              </p>
            </div>
          </div>
        )}

        {result.issues.length > 0 && (
          <div className="border-2 border-destructive bg-destructive/10 p-3">
            <div className="flex items-center gap-2 font-display text-lg uppercase tracking-wide text-destructive">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              Validation {result.issues.length === 1 ? "error" : "errors"}
            </div>
            <ul className="mt-2 space-y-1.5">
              {result.issues.map((issue, index) => (
                <li
                  key={`${issue.code}-${index}`}
                  className="cinova-pop flex items-start gap-2 font-body text-sm"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <span className="mt-0.5 shrink-0 border border-destructive bg-background px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-destructive">
                    {issue.segment}
                  </span>
                  <span>{issue.message}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {result.duplicate && (
          <p className="flex items-start gap-2 border-2 border-ink bg-accent/30 p-2.5 font-body text-xs">
            <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              <strong>Duplicate entry:</strong> appears {result.duplicate.count} times (rows{" "}
              {result.duplicate.rows.join(", ")}). First occurrence: row {result.duplicate.firstRow}. Every row is
              kept in the report.
            </span>
          </p>
        )}
      </div>
    </article>
  );
}
