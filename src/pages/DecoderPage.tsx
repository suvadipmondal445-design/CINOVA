import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Download,
  Eraser,
  FileDown,
  FileText,
  Filter,
  Info,
  Search,
  ShieldCheck,
  Sparkles,
  Wand2,
} from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  ComicBadge,
  ComicPanel,
  Empty,
  Input,
  Progress,
  Spinner,
  Textarea,
  useToast,
} from "@devbrock/comic-ui";
import { PageHeader } from "../components/PageHeader";
import { useDecoder } from "../features/decoder/useDecoder";
import { ResultCard } from "../features/decoder/components/ResultCard";
import { RegistryManager } from "../features/decoder/components/RegistryManager";
import { SummaryCards } from "../features/decoder/components/SummaryCards";
import {
  FORMAT_DISCLAIMER,
  MAX_BATCH_IDENTIFIERS,
  batchToCsv,
  formatDateTime,
  isoDateStamp,
  sanitizeFilename,
} from "../lib/validation";
import { downloadTextFile } from "../lib/pdf/download";
import { downloadBulkDecoderPdf } from "../lib/pdf/bulk-decoder-pdf";
import type { DecodeFilter } from "../types/corporate";

const PAGE_SIZE = 40;

const FILTERS: Array<{ id: DecodeFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "valid", label: "Valid" },
  { id: "invalid", label: "Invalid" },
  { id: "CIN", label: "CIN" },
  { id: "LLPIN", label: "LLPIN" },
];

const CIN_SKELETON = [
  { value: "L", label: "Listing", tone: "bg-hero-blue text-white" },
  { value: "85110", label: "Industry", tone: "bg-hero-yellow text-[#0d0d0d]" },
  { value: "KA", label: "State", tone: "bg-gamma-green text-white" },
  { value: "1981", label: "Year", tone: "bg-cosmic-orange text-[#0d0d0d]" },
  { value: "PLC", label: "Category", tone: "bg-mutant-purple text-white" },
  { value: "013115", label: "Reg. no.", tone: "bg-hero-red text-white" },
];

export function DecoderPage() {
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  const {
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
  } = useDecoder(initialQuery);
  const { toast } = useToast();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<DecodeFilter>("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [csvBusy, setCsvBusy] = useState(false);

  const decoding = status === "decoding";

  const filterCounts = useMemo(() => {
    if (!batch) return { all: 0, valid: 0, invalid: 0, CIN: 0, LLPIN: 0 };
    return {
      all: batch.results.length,
      valid: batch.summary.valid,
      invalid: batch.summary.invalid,
      CIN: batch.summary.cinCount,
      LLPIN: batch.summary.llpinCount,
    };
  }, [batch]);

  const filtered = useMemo(() => {
    if (!batch) return [];
    const search = query.trim().toLowerCase();
    return batch.results.filter((result) => {
      if (filter === "valid" && !result.valid) return false;
      if (filter === "invalid" && result.valid) return false;
      if (filter === "CIN" && result.type !== "CIN") return false;
      if (filter === "LLPIN" && result.type !== "LLPIN") return false;
      if (!search) return true;
      if (result.normalized.toLowerCase().includes(search) || result.input.toLowerCase().includes(search)) return true;
      if (result.summary.toLowerCase().includes(search)) return true;
      if (result.issues.some((issue) => issue.message.toLowerCase().includes(search))) return true;
      if (result.cin) {
        const c = result.cin;
        const hay = [
          c.stateCode.state,
          c.stateCode.code,
          c.ownershipCode.label,
          c.ownershipCode.code,
          c.industryCode.label,
          c.industryCode.divisionLabel,
          c.industryCode.code,
          c.incorporationYear.raw,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (hay.includes(search)) return true;
      }
      return false;
    });
  }, [batch, filter, query]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [batch, filter, query]);

  const validIdCount = useMemo(
    () => (batch ? batch.results.filter((r) => r.valid && (r.type === "CIN" || r.type === "LLPIN")).length : 0),
    [batch],
  );
  const autoVerifySmallBatch = validIdCount > 0 && validIdCount <= 5;

  const visible = filtered.slice(0, visibleCount);

  async function handleDecode() {
    setFilter("all");
    setQuery("");
    await run();
  }

  function handleCsvExport() {
    if (!batch) return;
    setCsvBusy(true);
    try {
      const csv = batchToCsv(batch);
      const filename = `CINOVA_Bulk_Decoder_Report_${sanitizeFilename(isoDateStamp())}.csv`;
      downloadTextFile(filename, csv, "text/csv;charset=utf-8");
      toast({
        title: "CSV exported",
        description: `${batch.summary.total} row${batch.summary.total === 1 ? "" : "s"} saved as ${filename}.`,
      });
    } catch (caught) {
      toast({
        title: "CSV export failed",
        description: caught instanceof Error ? caught.message : "Could not create the CSV file.",
        variant: "destructive",
      });
    } finally {
      setCsvBusy(false);
    }
  }

  async function handlePdfDownload() {
    if (!batch) return;
    setPdfBusy(true);
    // Let the loading state paint before generating a large PDF.
    await new Promise((resolve) => window.setTimeout(resolve, 30));
    try {
      const { filename, pages } = downloadBulkDecoderPdf(batch);
      toast({
        title: "PDF report downloaded",
        description: `${filename} · ${pages} page${pages === 1 ? "" : "s"} · ${batch.results.length} identifier${batch.results.length === 1 ? "" : "s"}.`,
      });
    } catch (caught) {
      toast({
        title: "PDF could not be generated",
        description: caught instanceof Error ? caught.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setPdfBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <PageHeader
        badge="Deterministic verification · frontend-only"
        title="CIN & LLPIN Decoder"
        subtitle="Paste one identifier per line. CINOVA validates format deterministically and verifies exact matches against your browser-imported authorized registry dataset. Zero fabricated company names, zero fuzzy matching."
        accent="yellow"
        icon={<Wand2 className="h-6 w-6 text-foreground" aria-hidden="true" />}
      />

      <div className="mt-6">
        <RegistryManager />
      </div>

      {/* INPUT WORKSPACE */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <ComicPanel variant="thick" className="cinova-enter bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="decoder-input" className="font-display text-2xl uppercase tracking-wide">
              Paste identifiers
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1 border-2 border-ink bg-card px-2 py-1 font-body text-xs font-extrabold shadow-panel"
                aria-live="polite"
              >
                {lineCount} identifier{lineCount === 1 ? "" : "s"}
              </span>
              {inputStats.duplicates > 0 && (
                <span className="inline-flex items-center gap-1 border-2 border-ink bg-accent px-2 py-1 font-body text-xs font-extrabold text-[#0d0d0d]">
                  {inputStats.duplicates} duplicate row{inputStats.duplicates === 1 ? "" : "s"}
                </span>
              )}
            </div>
          </div>

          <p id="decoder-input-help" className="mt-1 font-body text-sm text-muted-foreground">
            One CIN (21 characters) or LLPIN (AAA-1234) per line. Leading/trailing spaces, lowercase input and
            blank lines are handled automatically.
          </p>

          <Textarea
            id="decoder-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={"L85110KA1981PLC013115\nAAA-1234\nU62011KA2025PTC123456"}
            aria-describedby="decoder-input-help"
            aria-label="CIN and LLPIN identifiers, one per line"
            spellCheck={false}
            autoCapitalize="characters"
            autoCorrect="off"
            className="cinova-mono mt-3 min-h-[250px] resize-y rounded-none border-3 border-ink bg-background px-3 py-3 text-base leading-relaxed shadow-panel placeholder:text-muted-foreground/60 focus-visible:ring-ink sm:min-h-[280px]"
          />

          {inputStats.tooLarge && (
            <Alert variant="destructive" className="mt-3 rounded-none border-3 border-ink">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              <AlertTitle>Very large input</AlertTitle>
              <AlertDescription>
                You entered {lineCount} identifiers. The limit is {MAX_BATCH_IDENTIFIERS} per batch. Split the list
                into smaller batches and decode each one.
              </AlertDescription>
            </Alert>
          )}

          {error && (
            <Alert variant="destructive" className="mt-3 rounded-none border-3 border-ink" role="alert">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              <AlertTitle>Could not decode this input</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <Button
              type="button"
              variant="hero"
              size="lg"
              onClick={handleDecode}
              disabled={decoding || inputStats.tooLarge}
              className="font-display text-lg uppercase tracking-wider"
            >
              {decoding ? <Spinner size={18} /> : <Sparkles className="h-4 w-4" aria-hidden="true" />}
              {decoding ? "Verifying…" : "Verify & Decode"}
            </Button>
            <Button type="button" variant="outline" onClick={loadExample} disabled={decoding}>
              <FileText className="h-4 w-4" aria-hidden="true" /> Example input
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={clearAll}
              disabled={decoding || (!input && !batch)}
            >
              <Eraser className="h-4 w-4" aria-hidden="true" /> Clear all
            </Button>
            <span className="font-body text-xs font-semibold text-muted-foreground sm:ml-auto">
              Handles hundreds of identifiers in chunks
            </span>
          </div>

          {decoding && (
            <div className="cinova-pop mt-4 space-y-2" aria-live="polite">
              <div className="flex items-center justify-between font-body text-xs font-bold uppercase tracking-wide">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="cinova-twinkle h-3.5 w-3.5 text-hero-red" aria-hidden="true" />
                  {progressStage || "Checking identifier format and searching company registry…"}
                </span>
                <span>{Math.round(progress * 100)}%</span>
              </div>
              <div className="cinova-scan-bar" aria-hidden="true">
                <span />
              </div>
              <Progress value={Math.round(progress * 100)} aria-label="Decoding progress" />
            </div>
          )}
        </ComicPanel>

        {/* INSTRUCTIONS */}
        <ComicPanel variant="default" cornerLabel="Guide" className="cinova-enter h-fit bg-card [animation-delay:120ms]">
          <div className="pt-3">
            <h2 className="font-display text-2xl uppercase tracking-wide">Input cheat sheet</h2>

            <div className="mt-3 space-y-2">
              <div className="border-2 border-ink bg-background p-2.5">
                <div className="flex flex-wrap gap-1">
                  {CIN_SKELETON.map((part) => (
                    <span
                      key={part.label}
                      className={`cinova-mono border-2 border-ink px-1.5 py-0.5 text-sm font-extrabold ${part.tone}`}
                      title={part.label}
                    >
                      {part.value}
                    </span>
                  ))}
                </div>
                <p className="mt-2 font-body text-xs text-muted-foreground">
                  CIN: listing (L/U) · 5-digit industry · 2-letter state · 4-digit year · 3-letter category ·
                  6-digit ROC number. Example shown: Infosys Limited.
                </p>
              </div>
              <div className="border-2 border-ink bg-background p-2.5">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="cinova-mono border-2 border-ink bg-mutant-purple px-1.5 py-0.5 text-sm font-extrabold text-white">
                    AAA
                  </span>
                  <span className="cinova-mono border-2 border-ink bg-card px-1.5 py-0.5 text-sm font-extrabold">-</span>
                  <span className="cinova-mono border-2 border-ink bg-hero-yellow px-1.5 py-0.5 text-sm font-extrabold text-[#0d0d0d]">
                    1234
                  </span>
                </div>
                <p className="mt-2 font-body text-xs text-muted-foreground">
                  LLPIN: 3 letters, a hyphen and 4 digits. It is a serial identifier only — it does not encode
                  state, year, listing status or ownership.
                </p>
              </div>
            </div>

            <ul className="mt-4 space-y-2 font-body text-sm">
              {[
                "One identifier per line; blank lines are ignored.",
                "Lowercase and extra spaces are normalised automatically.",
                "Duplicates are flagged with every row number, not silently removed.",
                `Up to ${MAX_BATCH_IDENTIFIERS.toLocaleString("en-IN")} identifiers per batch, processed in chunks so the page stays responsive.`,
              ].map((tip) => (
                <li key={tip} className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gamma-green" aria-hidden="true" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <Link to="/about#cin-anatomy">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" /> Full format guide
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to="/intelligence">
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /> Research a company
                </Link>
              </Button>
            </div>

            <div className="mt-4 flex gap-2 border-2 border-ink bg-hero-yellow/25 p-2.5 font-body text-xs">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>
                <strong>Format check ≠ MCA verification.</strong> A valid result only means the structure is
                correct. It does not confirm registration or current status.
              </p>
            </div>
          </div>
        </ComicPanel>
      </div>

      {/* RESULTS */}
      {!batch && !decoding && (
        <div className="mt-8">
          <ComicPanel variant="default" className="bg-card">
            <Empty
              icon={<Wand2 className="cinova-float-soft h-8 w-8" aria-hidden="true" />}
              title="No identifiers decoded yet"
              description="Paste CINs or LLPINs above and press “Decode identifiers”. Or load the example batch to see valid, invalid, duplicate and mixed results."
              action={
                <Button type="button" variant="impact" onClick={loadExample}>
                  <FileText className="h-4 w-4" aria-hidden="true" /> Load example input
                </Button>
              }
            />
          </ComicPanel>
        </div>
      )}

      {batch && (
        <section className="cinova-enter mt-8 space-y-5" aria-labelledby="results-heading">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <ComicBadge variant="ribbon" color="primary">
                Decode complete
              </ComicBadge>
              <h2 id="results-heading" className="mt-2 font-display text-4xl uppercase tracking-wide sm:text-5xl">
                Results ({batch.summary.total})
              </h2>
              <p className="mt-1 font-body text-xs font-semibold text-muted-foreground">
                Generated {formatDateTime(batch.generatedAt)} · {batch.summary.unique} unique identifier
                {batch.summary.unique === 1 ? "" : "s"} · {batch.summary.duplicates} duplicate row
                {batch.summary.duplicates === 1 ? "" : "s"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={handleCsvExport} disabled={csvBusy}>
                {csvBusy ? <Spinner size={16} /> : <Download className="h-4 w-4" aria-hidden="true" />}
                Export CSV
              </Button>
              <Button type="button" variant="hero" onClick={handlePdfDownload} disabled={pdfBusy}>
                {pdfBusy ? <Spinner size={16} /> : <FileDown className="h-4 w-4" aria-hidden="true" />}
                {pdfBusy ? "Building PDF…" : "Download All Results as PDF"}
              </Button>
            </div>
          </div>

          <SummaryCards summary={batch.summary} />

          <div className="flex items-start gap-2 border-3 border-ink bg-card p-3 shadow-panel">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-hero-blue" aria-hidden="true" />
            <p className="font-body text-xs sm:text-sm">
              <strong>Format validation only.</strong> {FORMAT_DISCLAIMER} For official status, directors and
              filings, check{" "}
              <a
                href="https://www.mca.gov.in/content/mca/global/en/mca/master-data.html"
                target="_blank"
                rel="noreferrer noopener"
                className="font-semibold underline underline-offset-2"
              >
                MCA master data
              </a>
              .
            </p>
          </div>

          {/* Toolbar */}
          <ComicPanel variant="default" className="bg-card">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter results">
                <Filter className="mr-1 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                {FILTERS.map((item) => {
                  const active = filter === item.id;
                  return (
                    <Button
                      key={item.id}
                      type="button"
                      size="sm"
                      variant={active ? "impact" : "outline"}
                      aria-pressed={active}
                      onClick={() => setFilter(item.id)}
                      className="font-body text-xs font-extrabold uppercase tracking-wide"
                    >
                      {item.label} ({filterCounts[item.id]})
                    </Button>
                  );
                })}
              </div>
              <div className="relative w-full xl:max-w-xs">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search identifier, state, error…"
                  aria-label="Search decoded results"
                  className="rounded-none border-2 border-ink bg-background pl-9 focus-visible:ring-ink"
                />
              </div>
            </div>
          </ComicPanel>

          {filtered.length === 0 ? (
            <Empty
              icon={<Search className="h-7 w-7" aria-hidden="true" />}
              title="No results match this filter"
              description={
                query.trim()
                  ? `No decoded identifier matches “${query.trim()}”. Try a different search or clear the filter.`
                  : "No identifiers in this batch match the selected filter."
              }
              action={
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setFilter("all");
                    setQuery("");
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <>
              <p className="font-body text-xs font-semibold text-muted-foreground">
                Showing {visible.length} of {filtered.length} result{filtered.length === 1 ? "" : "s"}
                {filtered.length !== batch.summary.total ? ` (filtered from ${batch.summary.total})` : ""}
              </p>
              <div className="space-y-4">
                {visible.map((result) => (
                  <ResultCard
                    key={`${result.row}-${result.normalized}`}
                    result={result}
                    autoLookup={autoVerifySmallBatch}
                    initialLookup={liveResults[result.normalized]}
                  />
                ))}
              </div>
              {visible.length < filtered.length && (
                <div className="flex flex-wrap justify-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                  >
                    Show {Math.min(PAGE_SIZE, filtered.length - visible.length)} more
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setVisibleCount(filtered.length)}>
                    Show all {filtered.length}
                  </Button>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
