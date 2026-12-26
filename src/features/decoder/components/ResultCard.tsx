import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Copy,
  Hash,
  Layers,
  Telescope,
  XCircle,
} from "lucide-react";
import { Button, ComicBadge, CopyButton } from "@devbrock/comic-ui";
import type { CinSegmentBreakdown, DecodedIdentifier } from "../../../types/corporate";
import { resultToText } from "../../../lib/validation";

interface ResultCardProps {
  result: DecodedIdentifier;
}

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

export function ResultCard({ result }: ResultCardProps) {
  const statusLabel = result.valid ? "VALID FORMAT" : "INVALID FORMAT";
  const typeLabel = result.type === "UNKNOWN" ? "UNRECOGNISED" : result.type;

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
            <ComicBadge variant="default" color={result.valid ? "gamma" : "destructive"}>
              {result.valid ? <CheckCircle2 aria-hidden="true" /> : <XCircle aria-hidden="true" />}
              {statusLabel}
            </ComicBadge>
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
          {result.valid && (result.type === "CIN" || result.type === "LLPIN") && (
            <Button asChild variant="heroBlue" size="sm">
              <Link to={`/intelligence?q=${encodeURIComponent(result.normalized)}`}>
                <Telescope className="h-3.5 w-3.5" aria-hidden="true" />
                Research company
              </Link>
            </Button>
          )}
        </div>
      </header>

      <div className="space-y-4 p-4">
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
