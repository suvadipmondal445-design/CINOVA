import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Building2,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  FileDown,
  FileText,
  Landmark,
  Lightbulb,
  MessageSquareText,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  TrendingUp,
} from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  ComicBadge,
  ComicPanel,
  CopyButton,
  Empty,
  Spinner,
  useToast,
} from "@devbrock/comic-ui";
import type { CompanyResearch, FinancialPoint } from "../../../types/research";
import type { CopilotReportEntry } from "../../../types/chat";
import {
  companyKeyForReport,
  isEmptyResearch,
  modeLabel,
  reportDisplayName,
} from "../../../lib/research/company";
import { formatDateTime } from "../../../lib/validation";
import { formatIndianNumber as formatPdfNumber } from "../../../lib/pdf/pdf-kit";
import { downloadCompanyReportPdf } from "../../../lib/pdf/company-report-pdf";
import { useResearch } from "../ResearchContext";
import { FinancialCharts } from "./FinancialCharts";
import { Reveal } from "../../../components/Reveal";

interface CompanyReportProps {
  report: CompanyResearch;
  onNewSearch: () => void;
  /** CINOVA Copilot rendered in the sticky side column. */
  copilotSlot?: ReactNode;
}

const NOT_AVAILABLE = "Not publicly disclosed";
const NOT_IN_SOURCES = "Not publicly disclosed in retrieved web sources. Add an annual report or MCA extract above to analyse it.";

function isLlpReport(report: CompanyResearch): boolean {
  return Boolean(report.identity.llpin && !report.identity.cin) || report.decode?.type === "LLPIN";
}

function isUnlistedReport(report: CompanyResearch): boolean {
  return /unlisted/i.test(report.identity.listingStatus ?? "") || isLlpReport(report);
}

function identityFallback(label: string, report: CompanyResearch): string {
  const llp = isLlpReport(report);
  const company = Boolean(report.identity.cin) && !report.identity.llpin;
  switch (label) {
    case "CIN":
      return llp ? "Not applicable (LLP)" : "Check MCA master data";
    case "LLPIN":
      return company ? "Not applicable (Company)" : "Check MCA Find LLPIN";
    case "Listing status":
      return llp ? "Not listed (LLP)" : "Check exchange / MCA";
    case "ROC":
    case "Incorporation date":
    case "Company status":
    case "Registered address":
    case "Company category":
    case "Registered state":
      return "Check MCA master data";
    case "Website":
      return "No official site found";
    default:
      return "Not publicly disclosed";
  }
}

function sectionGapNote(section: "overview" | "whatItDoes" | "activities" | "products" | "history" | "financials" | "directors" | "filings" | "developments" | "risks" | "observations", report: CompanyResearch): string {
  const privateNote = isUnlistedReport(report)
    ? " Unlisted/private entities and LLPs rarely publish full details on the open web."
    : "";
  switch (section) {
    case "financials":
      return `No reported revenue or profit figures were published in the retrieved web sources.${privateNote} Check MCA filings or paste an annual report extract to analyse figures with AI.`;
    case "directors":
      return `No director or designated-partner names were returned in public search snippets.${privateNote} Verify current signatories directly on MCA master data.`;
    case "filings":
      return `No public BSE/NSE/MCA filing records appeared in the retrieved sources.${privateNote} Official e-filings are hosted on the MCA portal.`;
    case "developments":
      return `No recent news, expansions, or public announcements were found for this entity.${privateNote}`;
    case "history":
      return `No multi-year historical milestones were published in the retrieved web sources.${privateNote}`;
    case "risks":
      return "No publicly reported regulatory actions, penalties, or risk disclosures were found in retrieved sources.";
    case "observations":
      return "Insufficient narrative evidence from public sources to generate grounded analytical observations.";
    case "activities":
    case "products":
      return `Specific product/activity listings were not published in the retrieved web sources.${privateNote}`;
    default:
      return `No verified public description was returned after identity and section searches.${privateNote} Check MCA master data or upload company documents above.`;
  }
}

const SOURCE_KIND_LABELS: Record<string, string> = {
  mca: "MCA / registry",
  "annual-report": "Annual report",
  "company-website": "Company website",
  "stock-exchange": "Stock exchange",
  "financial-news": "Financial news",
  "company-database": "Company database",
  "user-document": "User document",
  other: "Public source",
};

function Unavailable({ children }: { children?: React.ReactNode }) {
  return (
    <p className="border-2 border-dashed border-ink bg-background p-3 font-body text-sm italic text-muted-foreground">
      {children ?? NOT_IN_SOURCES}
    </p>
  );
}

function SourceRefs({ ids, report }: { ids: string[]; report: CompanyResearch }) {
  if (ids.length === 0) return null;
  const map = new Map(report.sources.map((source) => [source.id, source]));
  return (
    <span className="inline-flex flex-wrap items-center gap-1 align-middle">
      {ids.map((id) => {
        const source = map.get(id);
        const label = `[${id}]`;
        if (source?.url) {
          return (
            <a
              key={id}
              href={source.url}
              target="_blank"
              rel="noreferrer noopener"
              title={`${source.title}${source.date ? ` · ${source.date}` : ""}`}
              className="cinova-mono inline-flex items-center gap-0.5 border border-ink bg-background px-1 py-0.5 text-[10px] font-bold underline-offset-2 hover:bg-hero-yellow hover:text-[#0d0d0d] hover:underline"
            >
              {label}
              <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
            </a>
          );
        }
        return (
          <span
            key={id}
            title={source?.title ?? "Source"}
            className="cinova-mono border border-ink bg-background px-1 py-0.5 text-[10px] font-bold"
          >
            {label}
          </span>
        );
      })}
    </span>
  );
}

function ReportSection({
  id,
  number,
  title,
  subtitle,
  children,
}: {
  id?: string;
  number: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <Reveal>
      <ComicPanel variant="default" className="bg-card" id={id}>
        <div className="mb-3 flex flex-wrap items-center gap-2 border-b-2 border-dashed border-ink pb-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-ink bg-hero-yellow font-display text-lg text-[#0d0d0d] shadow-panel">
            {number}
          </span>
          <h3 className="font-display text-2xl uppercase tracking-wide sm:text-3xl">{title}</h3>
          {subtitle && <span className="font-body text-[11px] font-semibold text-muted-foreground">{subtitle}</span>}
        </div>
        {children}
      </ComicPanel>
    </Reveal>
  );
}

function pickSeriesChart(report: CompanyResearch): { revenue: FinancialPoint[]; profit: FinancialPoint[] } {
  const series = report.financials.series;
  const pick = (metric: "revenue" | "profit") => series.filter((point) => point.metric === metric);
  return { revenue: pick("revenue"), profit: pick("profit") };
}

interface FinancialRow {
  period: string;
  revenue: string;
  profit: string;
  basis: string;
  sourceIds: string[];
}

function buildFinancialRows(report: CompanyResearch): FinancialRow[] {
  const { years, series } = report.financials;
  if (years.length > 0) {
    return years.map((year) => ({
      period: year.period,
      revenue: year.revenue ?? NOT_AVAILABLE,
      profit: year.profit ?? NOT_AVAILABLE,
      basis: year.basis ?? "Not stated",
      sourceIds: year.sourceIds,
    }));
  }
  if (series.length > 0) {
    const groups = new Map<
      string,
      { period: string; basis: string; revenue: string; profit: string; sourceIds: Set<string> }
    >();
    for (const point of series) {
      const key = `${point.period}|${point.basis}`;
      const existing =
        groups.get(key) ??
        { period: point.period, basis: point.basis, revenue: NOT_AVAILABLE, profit: NOT_AVAILABLE, sourceIds: new Set<string>() };
      const formatted = `${formatPdfNumber(point.value)} ${point.unit}`;
      if (point.metric === "revenue") existing.revenue = formatted;
      else existing.profit = formatted;
      for (const id of point.sourceIds) existing.sourceIds.add(id);
      groups.set(key, existing);
    }
    return Array.from(groups.values()).map((group) => ({
      period: group.period,
      revenue: group.revenue,
      profit: group.profit,
      basis: group.basis === "not specified" ? "Not stated" : group.basis,
      sourceIds: Array.from(group.sourceIds),
    }));
  }
  return [];
}

function IdentityField({
  label,
  value,
  href,
  fallback,
}: {
  label: string;
  value: string | null;
  href?: string | null;
  fallback?: string;
}) {
  return (
    <div className="border-2 border-ink bg-background px-3 py-2">
      <dt className="font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words font-body text-sm font-semibold">
        {value ? (
          href ? (
            <a
              href={href}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1 underline underline-offset-2"
            >
              {value} <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          ) : (
            value
          )
        ) : (
          <span className="font-normal italic text-muted-foreground">{fallback ?? NOT_AVAILABLE}</span>
        )}
      </dd>
    </div>
  );
}

export function CompanyReport({ report, onNewSearch, copilotSlot }: CompanyReportProps) {
  const { reportEntries, companyKey, removeReportEntry } = useResearch();
  const { toast } = useToast();
  const [pdfBusy, setPdfBusy] = useState(false);

  const displayName = reportDisplayName(report);
  const key = companyKey ?? companyKeyForReport(report);
  const noMatch = isEmptyResearch(report);
  const identity = report.identity;
  const financialRows = buildFinancialRows(report);
  const chartData = pickSeriesChart(report);

  async function handleDownloadPdf() {
    if (noMatch) {
      toast({
        title: "Not enough information for a PDF",
        description: "Run company research first. A report needs retrieved sources or information you supplied.",
        variant: "destructive",
      });
      return;
    }
    setPdfBusy(true);
    await new Promise((resolve) => window.setTimeout(resolve, 40));
    try {
      const { filename, pages } = downloadCompanyReportPdf(report, reportEntries);
      toast({
        title: "Complete PDF report downloaded",
        description: `${filename} · ${pages} page${pages === 1 ? "" : "s"}${reportEntries.length ? ` · ${reportEntries.length} Copilot answer${reportEntries.length === 1 ? "" : "s"} included` : ""}.`,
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
    <section aria-labelledby="company-report-heading" className="space-y-5">
      {/* IDENTITY HEADER */}
      <ComicPanel variant="thick" className="cinova-pop overflow-hidden bg-card">
        <div className="space-y-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <ComicBadge variant="burst" color="primary" iconBefore={<Building2 aria-hidden="true" />}>
                  Company Intelligence Report
                </ComicBadge>
                <ComicBadge variant="default" color={report.mode === "web" ? "secondary" : report.mode === "supplied" ? "mutant" : "accent"}>
                  {modeLabel(report.mode)}
                </ComicBadge>
                {report.aiAvailable ? (
                  <ComicBadge variant="default" color="gamma">AI available</ComicBadge>
                ) : (
                  <ComicBadge variant="default" color="accent">AI unavailable · fallback</ComicBadge>
                )}
              </div>
              <h2 id="company-report-heading" className="mt-3 break-words font-display text-4xl leading-none tracking-wide sm:text-5xl">
                {identity.name ?? (noMatch ? "No company match found" : displayName)}
              </h2>
              <p className="mt-2 font-body text-xs font-semibold text-muted-foreground sm:text-sm">
                Research query: <span className="cinova-mono">{report.query}</span> · Research date: {report.researchDate} ·
                Generated: {formatDateTime(report.generatedAt)}
                {report.aiModel ? " · AI-assisted" : ""}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 lg:shrink-0 lg:justify-end">
              <Button
                type="button"
                variant="hero"
                size="lg"
                onClick={() => void handleDownloadPdf()}
                disabled={pdfBusy || noMatch}
                title={noMatch ? "Run research first to generate a PDF report" : "Download the complete company PDF report"}
                className="font-display text-base uppercase tracking-wider"
              >
                {pdfBusy ? <Spinner size={16} /> : <FileDown className="h-4 w-4" aria-hidden="true" />}
                {pdfBusy ? "Building PDF…" : "Download Complete PDF Report"}
              </Button>
              <Button asChild variant="impact" size="lg">
                <a href="#copilot">
                  <MessageSquareText className="h-4 w-4" aria-hidden="true" /> Ask Copilot
                </a>
              </Button>
              <Button type="button" variant="outline" onClick={onNewSearch}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" /> New search
              </Button>
            </div>
          </div>

          {reportEntries.length > 0 && (
            <p className="flex items-start gap-2 border-2 border-ink bg-accent/30 p-2.5 font-body text-xs">
              <Plus className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                <strong>{reportEntries.length} Copilot answer{reportEntries.length === 1 ? "" : "s"}</strong> added to this
                report. {reportEntries.length === 1 ? "It will be" : "They will be"} included in the downloaded PDF.
              </span>
            </p>
          )}

          {report.notices.length > 0 && (
            <div className="space-y-2">
              {report.notices.map((notice, index) => (
                <Alert
                  key={`${notice}-${index}`}
                  className="rounded-none border-2 border-ink bg-hero-blue/10"
                >
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  <AlertTitle>
                    {!report.aiAvailable && index === 0 ? "AI research is not configured" : "Research notice"}
                  </AlertTitle>
                  <AlertDescription className="text-xs sm:text-sm">{notice}</AlertDescription>
                </Alert>
              ))}
            </div>
          )}

          {/* Identity grid */}
          <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <IdentityField label="CIN" value={identity.cin} fallback={identityFallback("CIN", report)} />
            <IdentityField label="LLPIN" value={identity.llpin} fallback={identityFallback("LLPIN", report)} />
            <IdentityField label="Incorporation date" value={identity.incorporationDate} fallback={identityFallback("Incorporation date", report)} />
            <IdentityField label="ROC" value={identity.roc} fallback={identityFallback("ROC", report)} />
            <IdentityField label="Registered state" value={identity.state} fallback={identityFallback("Registered state", report)} />
            <IdentityField label="Company category" value={identity.category} fallback={identityFallback("Company category", report)} />
            <IdentityField label="Listing status" value={identity.listingStatus} fallback={identityFallback("Listing status", report)} />
            <IdentityField label="Company status" value={identity.companyStatus} fallback={identityFallback("Company status", report)} />
            <IdentityField label="Industry" value={identity.industry} fallback={identityFallback("Industry", report)} />
            <IdentityField label="Website" value={identity.website} href={identity.website} fallback={identityFallback("Website", report)} />
            <div className="sm:col-span-2">
              <IdentityField label="Registered address" value={identity.registeredAddress} fallback={identityFallback("Registered address", report)} />
            </div>
          </dl>

          {/* Verification strip */}
          <div className="grid gap-2 lg:grid-cols-3">
            <div className="border-2 border-ink bg-background p-3">
              <div className="flex items-center gap-1.5 font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Structural validation
              </div>
              <p className="mt-1 font-body text-xs">{report.verification.structuralValidation}</p>
            </div>
            <div className="border-2 border-ink bg-background p-3">
              <div className="flex items-center gap-1.5 font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                <Landmark className="h-3.5 w-3.5" aria-hidden="true" /> MCA verification
              </div>
              <p className="mt-1 font-body text-xs">
                {report.verification.mcaVerification}{" "}
                <a
                  href="https://www.mca.gov.in/content/mca/global/en/mca/master-data.html"
                  target="_blank"
                  rel="noreferrer noopener"
                  className="font-semibold underline underline-offset-2"
                >
                  Open MCA master data
                </a>
                .
              </p>
            </div>
            <div className="border-2 border-ink bg-background p-3">
              <div className="flex items-center gap-1.5 font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" /> Data status
              </div>
              <p className="mt-1 font-body text-xs">{report.verification.dataStatus}</p>
            </div>
          </div>

          {identity.cin || identity.llpin ? (
            <div className="flex flex-wrap items-center gap-2">
              <CopyButton
                text={identity.cin ?? identity.llpin ?? ""}
                variant="outline"
                size="sm"
                successMessage="Identifier copied"
              >
                Copy identifier
              </CopyButton>
              <Button asChild variant="outline" size="sm">
                <Link to={`/decoder?q=${encodeURIComponent(identity.cin ?? identity.llpin ?? "")}`}>
                  <Search className="h-3.5 w-3.5" aria-hidden="true" /> Decode in CIN Decoder
                </Link>
              </Button>
            </div>
          ) : null}
        </div>
      </ComicPanel>

      {noMatch ? (
        <ComicPanel variant="default" className="bg-card">
          <Empty
            icon={<Search className="h-8 w-8" aria-hidden="true" />}
            title="No company match found"
            description="CINOVA could not retrieve public sources for this query. Check the spelling or try the full registered name, CIN or LLPIN. You can also switch to “My documents only” and supply a company document."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button type="button" variant="impact" onClick={onNewSearch}>
                  <RotateCcw className="h-4 w-4" aria-hidden="true" /> Try another search
                </Button>
                <Button type="button" variant="outline" onClick={() => document.getElementById("research-search")?.scrollIntoView({ behavior: "smooth" })}>
                  Add documents
                </Button>
              </div>
            }
          />
          {report.decode && (
            <div className="mt-4 border-t-2 border-dashed border-ink pt-4">
              <p className="font-body text-xs font-bold uppercase tracking-wide text-muted-foreground">
                Local identifier decode (independent of the search)
              </p>
              <p className="mt-1 font-body text-sm">
                <span className="cinova-mono font-bold">{report.decode.normalized}</span> · {report.decode.type} ·{" "}
                {report.decode.valid ? "format valid" : "format invalid"} · {report.decode.summary}
              </p>
            </div>
          )}
        </ComicPanel>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
          {/* REPORT COLUMN */}
          <div className="min-w-0 space-y-5">
            {/* OVERVIEW */}
            <ReportSection number="1" title="Company overview" subtitle="AI summary from retrieved sources">
              {report.overview ? (
                <div className="space-y-2">
                  <p className="whitespace-pre-wrap font-body text-sm leading-relaxed sm:text-base">{report.overview}</p>
                  <p className="flex items-start gap-1.5 font-body text-[11px] italic text-muted-foreground">
                    <Lightbulb className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                    Interpretation: this overview is an AI-generated summary based on the cited sources.
                  </p>
                </div>
              ) : (
                <Unavailable>{sectionGapNote("overview", report)}</Unavailable>
              )}
              <h4 className="mt-4 font-display text-xl uppercase tracking-wide">What the company does</h4>
              {report.whatItDoes ? (
                <p className="mt-1 whitespace-pre-wrap font-body text-sm leading-relaxed">{report.whatItDoes}</p>
              ) : (
                <div className="mt-1">
                  <Unavailable>{sectionGapNote("whatItDoes", report)}</Unavailable>
                </div>
              )}
            </ReportSection>

            {/* BUSINESS */}
            <ReportSection number="2" title="Business & industry">
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <h4 className="font-display text-xl uppercase tracking-wide">Main business activities</h4>
                  {report.businessActivities.length > 0 ? (
                    <ul className="mt-2 space-y-1.5">
                      {report.businessActivities.map((item) => (
                        <li key={item} className="flex gap-2 font-body text-sm">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gamma-green" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="mt-2">
                      <Unavailable>{sectionGapNote("activities", report)}</Unavailable>
                    </div>
                  )}
                </div>
                <div>
                  <h4 className="font-display text-xl uppercase tracking-wide">Products and services</h4>
                  {report.productsAndServices.length > 0 ? (
                    <ul className="mt-2 space-y-1.5">
                      {report.productsAndServices.map((item) => (
                        <li key={item} className="flex gap-2 font-body text-sm">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-hero-red" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="mt-2">
                      <Unavailable>{sectionGapNote("products", report)}</Unavailable>
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <div className="border-2 border-ink bg-background p-3">
                  <p className="font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Industry</p>
                  <p className="mt-1 font-body text-sm font-semibold">{report.industry ?? <em className="font-normal text-muted-foreground">{NOT_IN_SOURCES}</em>}</p>
                </div>
                <div className="border-2 border-ink bg-background p-3">
                  <p className="font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Business model</p>
                  <p className="mt-1 whitespace-pre-wrap font-body text-sm font-semibold">
                    {report.businessModel ?? <em className="font-normal text-muted-foreground">{NOT_IN_SOURCES}</em>}
                  </p>
                </div>
              </div>
            </ReportSection>

            {/* HISTORY */}
            <ReportSection number="3" title="Historical timeline" subtitle="Previous 3–5 years where available">
              {report.history.length === 0 ? (
                <Unavailable>{sectionGapNote("history", report)}</Unavailable>
              ) : (
                <ol className="relative ml-2 space-y-4 border-l-3 border-ink pl-5">
                  {report.history.map((event, index) => (
                    <li key={`${event.period}-${event.title}-${index}`} className="relative">
                      <span className="absolute -left-[1.78rem] top-1 h-3.5 w-3.5 border-2 border-ink bg-hero-yellow" aria-hidden="true" />
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="border-2 border-ink bg-hero-yellow px-2 py-0.5 font-display text-sm uppercase tracking-wide text-[#0d0d0d]">
                          {event.period || "Undated"}
                        </span>
                        <h4 className="font-body text-sm font-extrabold sm:text-base">{event.title}</h4>
                      </div>
                      {event.description && <p className="mt-1 font-body text-sm leading-relaxed">{event.description}</p>}
                      <div className="mt-1">
                        <SourceRefs ids={event.sourceIds} report={report} />
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </ReportSection>

            {/* FINANCIALS */}
            <ReportSection number="4" title="Financial information" subtitle="Only reported figures — never invented">
              {report.financials.summary && (
                <div className="mb-3">
                  <p className="whitespace-pre-wrap font-body text-sm leading-relaxed sm:text-base">{report.financials.summary}</p>
                  <p className="mt-1 flex items-start gap-1.5 font-body text-[11px] italic text-muted-foreground">
                    <Lightbulb className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                    Interpretation: this financial commentary is an AI-generated explanation of the cited figures.
                  </p>
                </div>
              )}

              {financialRows.length > 0 ? (
                <div className="overflow-x-auto border-2 border-ink">
                  <table className="w-full min-w-[620px] border-collapse text-left">
                    <thead>
                      <tr className="bg-ink text-background">
                        {["Period", "Revenue", "Profit", "Basis", "Sources"].map((header) => (
                          <th key={header} className="px-3 py-2 font-body text-[11px] font-extrabold uppercase tracking-wider">
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {financialRows.map((row, index) => (
                        <tr key={`${row.period}-${index}`} className={index % 2 ? "bg-muted/50" : "bg-card"}>
                          <td className="border-t-2 border-ink/20 px-3 py-2 font-body text-sm font-bold">{row.period}</td>
                          <td className="border-t-2 border-ink/20 px-3 py-2 font-body text-sm">{row.revenue}</td>
                          <td className="border-t-2 border-ink/20 px-3 py-2 font-body text-sm">{row.profit}</td>
                          <td className="border-t-2 border-ink/20 px-3 py-2 font-body text-sm">{row.basis}</td>
                          <td className="border-t-2 border-ink/20 px-3 py-2">
                            <SourceRefs ids={row.sourceIds} report={report} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Unavailable>{sectionGapNote("financials", report)}</Unavailable>
              )}

              {report.financials.dataNote && (
                <p className="mt-2 font-body text-xs text-muted-foreground">
                  <strong>Financial note:</strong> {report.financials.dataNote}
                </p>
              )}

              {(chartData.revenue.length > 0 || chartData.profit.length > 0) && (
                <div className="mt-4">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <TrendingUp className="h-4 w-4" aria-hidden="true" />
                    <h4 className="font-display text-xl uppercase tracking-wide">Reported financial trends</h4>
                    <span className="font-body text-[11px] font-semibold text-muted-foreground">
                      Charts use retrieved figures only
                    </span>
                  </div>
                  <FinancialCharts series={report.financials.series} />
                </div>
              )}
            </ReportSection>

            {/* DIRECTORS */}
            <ReportSection number="5" title="Directors & management">
              {report.directors.length === 0 ? (
                <Unavailable>{sectionGapNote("directors", report)}</Unavailable>
              ) : (
                <div className="overflow-x-auto border-2 border-ink">
                  <table className="w-full min-w-[560px] border-collapse text-left">
                    <thead>
                      <tr className="bg-ink text-background">
                        {["Name", "Role", "Period", "Sources"].map((header) => (
                          <th key={header} className="px-3 py-2 font-body text-[11px] font-extrabold uppercase tracking-wider">
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {report.directors.map((director, index) => (
                        <tr key={`${director.name}-${index}`} className={index % 2 ? "bg-muted/50" : "bg-card"}>
                          <td className="border-t-2 border-ink/20 px-3 py-2 font-body text-sm font-bold">{director.name}</td>
                          <td className="border-t-2 border-ink/20 px-3 py-2 font-body text-sm">{director.role ?? NOT_AVAILABLE}</td>
                          <td className="border-t-2 border-ink/20 px-3 py-2 font-body text-sm">{director.period ?? NOT_AVAILABLE}</td>
                          <td className="border-t-2 border-ink/20 px-3 py-2">
                            <SourceRefs ids={director.sourceIds} report={report} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </ReportSection>

            {/* FILINGS & DEVELOPMENTS */}
            <ReportSection number="6" title="Corporate filings & developments">
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <h4 className="flex items-center gap-2 font-display text-xl uppercase tracking-wide">
                    <FileText className="h-4 w-4" aria-hidden="true" /> Corporate filings
                  </h4>
                  {report.filings.length === 0 ? (
                    <div className="mt-2">
                      <Unavailable>{sectionGapNote("filings", report)}</Unavailable>
                    </div>
                  ) : (
                    <ul className="mt-2 space-y-2">
                      {report.filings.map((filing, index) => (
                        <li key={`${filing.title}-${index}`} className="border-2 border-ink bg-background p-2.5">
                          <p className="font-body text-[11px] font-extrabold uppercase tracking-wide text-muted-foreground">
                            {filing.date ?? "Date not stated"}
                          </p>
                          <p className="mt-0.5 font-body text-sm font-bold">{filing.title}</p>
                          {filing.description && <p className="mt-1 font-body text-xs leading-relaxed">{filing.description}</p>}
                          <div className="mt-1.5">
                            <SourceRefs ids={filing.sourceIds} report={report} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div>
                  <h4 className="flex items-center gap-2 font-display text-xl uppercase tracking-wide">
                    <TrendingUp className="h-4 w-4" aria-hidden="true" /> Key developments
                  </h4>
                  {report.developments.length === 0 ? (
                    <div className="mt-2">
                      <Unavailable>{sectionGapNote("developments", report)}</Unavailable>
                    </div>
                  ) : (
                    <ul className="mt-2 space-y-2">
                      {report.developments.map((development, index) => (
                        <li key={`${development.title}-${index}`} className="border-2 border-ink bg-background p-2.5">
                          <p className="font-body text-[11px] font-extrabold uppercase tracking-wide text-muted-foreground">
                            {development.date ?? "Date not stated"}
                          </p>
                          <p className="mt-0.5 font-body text-sm font-bold">{development.title}</p>
                          {development.description && <p className="mt-1 font-body text-xs leading-relaxed">{development.description}</p>}
                          <div className="mt-1.5">
                            <SourceRefs ids={development.sourceIds} report={report} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </ReportSection>

            {/* RISKS */}
            <ReportSection number="7" title="Observations & risks">
              <h4 className="font-display text-xl uppercase tracking-wide">Research observations (AI interpretation)</h4>
              {report.observations.length === 0 ? (
                <div className="mt-2">
                  <Unavailable>{sectionGapNote("observations", report)}</Unavailable>
                </div>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {report.observations.map((observation, index) => (
                    <li key={`${observation}-${index}`} className="flex gap-2 font-body text-sm">
                      <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-hero-blue" aria-hidden="true" />
                      <span>{observation}</span>
                    </li>
                  ))}
                </ul>
              )}

              <h4 className="mt-4 font-display text-xl uppercase tracking-wide">Risks</h4>
              {report.risks.length === 0 ? (
                <div className="mt-2">
                  <Unavailable>{sectionGapNote("risks", report)}</Unavailable>
                </div>
              ) : (
                <ul className="mt-2 space-y-2.5">
                  {report.risks.map((risk, index) => (
                    <li key={`${risk.title}-${index}`} className="border-2 border-ink bg-background p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="font-body text-sm font-extrabold">{risk.title}</span>
                        <span
                          className={`border-2 border-ink px-1.5 py-0.5 font-body text-[10px] font-extrabold uppercase tracking-wide ${
                            risk.basis === "evidence" ? "bg-gamma-green/25" : "bg-hero-yellow/50"
                          }`}
                        >
                          {risk.basis === "evidence" ? "Evidence-based" : "Interpretation"}
                        </span>
                      </div>
                      {risk.description && <p className="mt-1 font-body text-sm leading-relaxed">{risk.description}</p>}
                      <div className="mt-1.5">
                        <SourceRefs ids={risk.sourceIds} report={report} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </ReportSection>

            {/* SOURCES */}
            <ReportSection number="8" title="Sources, dates and links">
              {report.sources.length === 0 ? (
                <Unavailable>No external sources were recorded for this report.</Unavailable>
              ) : (
                <ol className="space-y-3">
                  {report.sources.map((source) => (
                    <li key={source.id} className="border-2 border-ink bg-background p-3">
                      <div className="flex flex-wrap items-start gap-2">
                        <span className="cinova-mono border-2 border-ink bg-hero-yellow px-1.5 py-0.5 text-xs font-extrabold text-[#0d0d0d]">
                          {source.id}
                        </span>
                        <div className="min-w-0 flex-1">
                          {source.url ? (
                            <a
                              href={source.url}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="inline-flex items-start gap-1 break-words font-body text-sm font-bold underline underline-offset-2"
                            >
                              {source.title}
                              <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            </a>
                          ) : (
                            <p className="break-words font-body text-sm font-bold">{source.title}</p>
                          )}
                          <p className="mt-1 font-body text-[11px] text-muted-foreground">
                            {SOURCE_KIND_LABELS[source.kind] ?? "Public source"}
                            {source.publisher ? ` · ${source.publisher}` : ""} · Published:{" "}
                            {source.date ?? "date not stated in retrieved metadata"} · Accessed: {source.accessedAt}
                          </p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </ReportSection>

            {/* COPILOT ANSWERS IN REPORT */}
            {reportEntries.length > 0 && (
              <ReportSection number="9" title="Copilot answers in this report" subtitle="Selected by you">
                <ul className="space-y-3">
                  {reportEntries.map((entry: CopilotReportEntry, index) => (
                    <li key={`${entry.createdAt}-${index}`} className="border-2 border-ink bg-background p-3">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-body text-sm font-extrabold">Q: {entry.question}</p>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            removeReportEntry(key, index);
                            toast({ title: "Removed from report", description: "This answer will not be included in the next PDF." });
                          }}
                          aria-label={`Remove Copilot answer ${index + 1} from report`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap font-body text-sm leading-relaxed">{entry.answer}</p>
                      {entry.sources.length > 0 && (
                        <p className="mt-1.5 font-body text-[11px] text-muted-foreground">
                          Sources: {entry.sources.map((source) => `[${source.id}] ${source.title}`).join(" · ")}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </ReportSection>
            )}

            {/* SUPPLIED TEXT */}
            {report.suppliedText && (
              <ReportSection number="10" title="User-supplied information" subtitle="Not AI-verified">
                <p className="mb-2 font-body text-xs italic text-muted-foreground">
                  This text was supplied by you as provided. It was not verified against official records.
                </p>
                <pre className="cinova-mono max-h-96 overflow-auto whitespace-pre-wrap border-2 border-ink bg-background p-3 text-xs leading-relaxed">
                  {report.suppliedText}
                </pre>
              </ReportSection>
            )}

            {/* LIMITATIONS */}
            <ReportSection number={report.suppliedText ? "11" : "10"} title="Limitations & verification">
              <ul className="space-y-1.5">
                {report.limitations.map((limitation, index) => (
                  <li key={`${limitation}-${index}`} className="flex gap-2 font-body text-sm">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-hero-red" aria-hidden="true" />
                    <span>{limitation}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 border-t-2 border-dashed border-ink pt-2 font-body text-[11px] text-muted-foreground">
                Report generated {formatDateTime(report.generatedAt)} · Research date {report.researchDate}. Company
                research is AI-assisted and can be incomplete or wrong. Verify on official MCA records and original
                filings.
              </p>
            </ReportSection>
          </div>

          {/* COPILOT COLUMN */}
          <aside id="copilot" className="min-w-0 scroll-mt-24 xl:sticky xl:top-24 xl:h-[calc(100vh-7rem)]">
            {copilotSlot ?? <div id="copilot-slot" className="h-full" />}
          </aside>
        </div>
      )}
    </section>
  );
}

