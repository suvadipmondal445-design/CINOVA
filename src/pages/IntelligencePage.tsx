import { useSearchParams } from "react-router-dom";
import {
  Building2,
  Database,
  FileSearch,
  Globe2,
  Layers,
  MessageSquareText,
  ShieldCheck,
} from "lucide-react";
import { ComicBadge, ComicPanel, H2, H3 } from "@devbrock/comic-ui";
import { PageHeader } from "../components/PageHeader";
import { Reveal } from "../components/Reveal";
import { SearchPanel } from "../features/intelligence/components/SearchPanel";
import { CompanyReport } from "../features/intelligence/components/CompanyReport";
import { Copilot } from "../features/intelligence/components/Copilot";
import { useResearch } from "../features/intelligence/ResearchContext";

const PIPELINE = [
  {
    step: "01",
    title: "Search or decode",
    icon: FileSearch,
    text: "CINOVA checks identifiers locally, then resolves the company identity from public sources. MCA-linked references and official portals are prioritised.",
  },
  {
    step: "02",
    title: "Collect evidence",
    icon: Globe2,
    text: "Gemini + Google Search grounding collects evidence from annual reports, exchange filings, financial news and reliable company databases for the last 3–5 years.",
  },
  {
    step: "03",
    title: "Structure the report",
    icon: Layers,
    text: "Evidence is converted into a validated JSON report. Unsourced items are dropped. Missing fields become “Information not available from the retrieved sources.”",
  },
  {
    step: "04",
    title: "Ask, export, verify",
    icon: MessageSquareText,
    text: "Ask CINOVA Copilot follow-ups grounded in the selected company's evidence, export a complete PDF report and verify details on MCA.",
  },
];

const SOURCE_PRIORITIES = [
  "Ministry of Corporate Affairs (mca.gov.in) records and references",
  "Company annual reports and integrated reports",
  "Official company websites",
  "Stock exchange disclosures (BSE / NSE)",
  "Reputable financial publications",
  "Reliable public company databases",
];

export function IntelligencePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  const { research, clearResearch } = useResearch();

  function scrollToId(id: string) {
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  }

  function handleNewSearch() {
    clearResearch();
    setSearchParams({});
    scrollToId("research-search");
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:py-10">
      <PageHeader
        badge="AI-assisted · source-grounded"
        title="Company Intelligence"
        subtitle="Research Indian companies by name or identifier. Read a structured, source-cited report, ask CINOVA Copilot follow-up questions and export everything as a PDF."
        accent="blue"
        icon={<Building2 className="h-6 w-6 text-foreground" aria-hidden="true" />}
      />

      <SearchPanel
        key={initialQuery}
        initialQuery={initialQuery}
        onComplete={() => scrollToId("company-report")}
      />

      {research ? (
        <>
          <CompanyReport
            report={research}
            onNewSearch={handleNewSearch}
            copilotSlot={<Copilot report={research} />}
          />
        </>
      ) : (
        <>
          <section aria-labelledby="pipeline-heading">
            <Reveal className="mb-4 text-center">
              <ComicBadge variant="burst" color="primary">
                How research works
              </ComicBadge>
              <H2 id="pipeline-heading" className="mt-3 text-4xl sm:text-5xl">
                From query to sourced report
              </H2>
            </Reveal>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {PIPELINE.map((item, index) => (
                <Reveal key={item.step} delay={index * 90} className="h-full">
                  <ComicPanel variant="default" className="cinova-lift group flex h-full flex-col bg-card">
                    <div className="flex items-center justify-between">
                      <span className="flex h-11 w-11 items-center justify-center border-3 border-ink bg-hero-blue text-white shadow-panel transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
                        <item.icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="font-display text-4xl text-muted-foreground/50 transition-colors group-hover:text-hero-red">
                        {item.step}
                      </span>
                    </div>
                    <H3 className="mt-3 text-2xl">{item.title}</H3>
                    <p className="mt-2 font-body text-sm text-muted-foreground">{item.text}</p>
                  </ComicPanel>
                </Reveal>
              ))}
            </div>
          </section>

          <div className="grid gap-5 lg:grid-cols-2">
            <Reveal className="h-full">
            <ComicPanel variant="default" cornerLabel="Source quality" className="cinova-lift h-full bg-card">
              <div className="pt-3">
                <h3 className="flex items-center gap-2 font-display text-2xl uppercase tracking-wide">
                  <Database className="h-5 w-5" aria-hidden="true" /> Priority sources
                </h3>
                <ul className="mt-3 space-y-2">
                  {SOURCE_PRIORITIES.map((source) => (
                    <li key={source} className="flex gap-2 font-body text-sm">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gamma-green" aria-hidden="true" />
                      <span>{source}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 font-body text-xs text-muted-foreground">
                  Every factual item in the report is tied to a source ID. Items that cannot be tied to a retrieved
                  source are removed, not guessed. Gemini&apos;s built-in knowledge is never treated as live research.
                </p>
              </div>
            </ComicPanel>
            </Reveal>

            <Reveal delay={120} className="h-full">
            <ComicPanel variant="default" cornerLabel="Good to know" className="cinova-lift h-full bg-card">
              <div className="pt-3">
                <h3 className="flex items-center gap-2 font-display text-2xl uppercase tracking-wide">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" /> No key? No problem for decoding
                </h3>
                <p className="mt-3 font-body text-sm">
                  Company research and CINOVA Copilot need a server-side <span className="cinova-mono font-bold">GEMINI_API_KEY</span>.
                  Without it, this page returns a transparent fallback report: your identifier is still decoded
                  locally, and any documents or text you supply are shown exactly as provided — with no AI analysis.
                </p>
                <p className="mt-2 font-body text-sm">
                  The CIN &amp; LLPIN Decoder never depends on AI. You can also switch to{" "}
                  <strong>My documents only</strong> to analyse annual-report extracts or filings you supply, with
                  your explicit consent.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="border-2 border-ink bg-background px-2 py-1 font-body text-xs font-semibold">
                    No fabricated figures
                  </span>
                  <span className="border-2 border-ink bg-background px-2 py-1 font-body text-xs font-semibold">
                    Charts only from reported data
                  </span>
                  <span className="border-2 border-ink bg-background px-2 py-1 font-body text-xs font-semibold">
                    Facts separated from interpretation
                  </span>
                </div>
              </div>
            </ComicPanel>
            </Reveal>
          </div>
        </>
      )}
    </div>
  );
}
