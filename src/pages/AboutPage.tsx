import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Bot,
  Database,
  FileDown,
  Info,
  Landmark,
  ScanSearch,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button, ComicPanel, H2, H3 } from "@devbrock/comic-ui";
import { PageHeader } from "../components/PageHeader";
import { Reveal } from "../components/Reveal";
import {
  COMPANY_CODES,
  NIC_DIVISIONS,
  NIC_SUBCLASSES,
  STATE_CODES,
  FORMAT_DISCLAIMER,
} from "../lib/validation";

const CIN_SEGMENTS = [
  { pos: "1", length: "1", name: "Listing status", detail: "L for a company listed on a recognised stock exchange, U for unlisted." },
  { pos: "2–6", length: "5", name: "Industry code (NIC)", detail: "Five-digit National Industrial Classification code of the main activity recorded at incorporation." },
  { pos: "7–8", length: "2", name: "State / jurisdiction", detail: "Two-letter code of the State/UT where the registered office is located (or a newer ROC jurisdiction code)." },
  { pos: "9–12", length: "4", name: "Incorporation year", detail: "Four-digit year in which the company was incorporated." },
  { pos: "13–15", length: "3", name: "Company category", detail: "Three-letter ownership/category code such as PTC, PLC, OPC, NPL, FTC, GOI or SGC." },
  { pos: "16–21", length: "6", name: "ROC registration number", detail: "Six-digit number allotted by the Registrar of Companies." },
];

const SOURCE_LINKS = [
  { label: "MCA — Master Data Services", url: "https://www.mca.gov.in/content/mca/global/en/mca/master-data.html" },
  { label: "MCA — Find LLPIN", url: "https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/find-llpin.html" },
  { label: "MCA — Company Master Info (sample fields)", url: "https://www.mca.gov.in/content/mca/global/en/mca/master-data/MDS/company-master-info.html" },
  { label: "data.gov.in — Company Master Data catalogue", url: "https://data.gov.in/catalog/company-master-data" },
  { label: "MCA Corporate Data Management — metadata & master data", url: "https://www.mcacdm.nic.in/docs/metadata.pdf" },
  { label: "MoSPI — National Industrial Classification (NIC)", url: "https://www.mospi.gov.in/nic-code-2" },
  { label: "Limited Liability Partnership Rules, 2009 (LLPIN references)", url: "https://indiankanoon.org/doc/7180886" },
  { label: "Groq API documentation", url: "https://console.groq.com/docs/api-reference" },
  { label: "Groq — Browser search tool", url: "https://console.groq.com/docs/tool-use/built-in-tools/browser-search" },
  { label: "Groq — Structured outputs", url: "https://console.groq.com/docs/structured-outputs" },
  { label: "Comic UI GitHub repository", url: "https://github.com/devbrock/comic-ui" },
  { label: "Comic UI documentation (Storybook)", url: "https://comic-ui.brockbalducci.com/" },
];

function Section({
  id,
  icon,
  title,
  children,
}: {
  id?: string;
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Reveal>
      <ComicPanel id={id} variant="default" className="scroll-mt-24 bg-card">
        <H2 className="flex items-center gap-2 text-3xl sm:text-4xl">
          <span className="cinova-bob flex h-10 w-10 shrink-0 items-center justify-center border-3 border-ink bg-hero-yellow text-[#0d0d0d] shadow-panel">
            {icon}
          </span>
          {title}
        </H2>
        <div className="mt-4 space-y-3 font-body text-sm leading-relaxed sm:text-base">{children}</div>
      </ComicPanel>
    </Reveal>
  );
}

function DataTable({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto border-2 border-ink">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="bg-ink text-background">
            {headers.map((header) => (
              <th key={header} className="whitespace-nowrap px-3 py-2 font-body text-[11px] font-extrabold uppercase tracking-wider">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex} className={rowIndex % 2 ? "bg-muted/50" : "bg-card"}>
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="border-t-2 border-ink/20 px-3 py-2 align-top font-body text-sm">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:py-10">
      <PageHeader
        badge="Decode. Discover. Understand."
        title="About CINOVA"
        subtitle="An Indian corporate identity decoder and source-grounded company research workspace for CAs, lawyers, business owners, researchers and professionals."
        accent="red"
        icon={<Info className="h-6 w-6 text-foreground" aria-hidden="true" />}
      >
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="hero">
            <Link to="/decoder">
              <ScanSearch className="h-4 w-4" aria-hidden="true" /> Open the decoder
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/intelligence">
              <Sparkles className="h-4 w-4" aria-hidden="true" /> Company intelligence
            </Link>
          </Button>
        </div>
      </PageHeader>

      <Section id="what" icon={<BookOpen className="h-5 w-5" aria-hidden="true" />} title="What CINOVA does">
        <p>
          CINOVA has two parts. The <strong>CIN &amp; LLPIN Decoder</strong> is the core tool and works fully
          without AI: it normalises identifiers, detects whether each value is a CIN or an LLPIN, validates every
          segment and explains exactly what is wrong when a format is invalid. The <strong>Company Intelligence</strong>{" "}
          workspace is an optional add-on: it retrieves public evidence about a company, builds a source-cited
          report and lets you ask questions with CINOVA Copilot.
        </p>
        <div className="border-3 border-ink bg-hero-yellow/25 p-3 font-body text-sm">
          <strong>Format validation is not official MCA verification.</strong> A format-valid CIN or LLPIN only
          proves that the structure matches the documented pattern. It does not prove that the company exists, is
          active, or has the details shown. Always confirm on the{" "}
          <a
            href="https://www.mca.gov.in/content/mca/global/en/mca/master-data.html"
            target="_blank"
            rel="noreferrer noopener"
            className="font-semibold underline underline-offset-2"
          >
            MCA master data portal
          </a>
          .
        </div>
      </Section>

      <Section id="cin-anatomy" icon={<ScanSearch className="h-5 w-5" aria-hidden="true" />} title="How the CIN decoder works">
        <p>
          A Corporate Identification Number (CIN) has exactly <strong>21 characters</strong>. CINOVA validates it
          with a dedicated parser — not one regular expression — so every problem is reported against the exact
          segment where it occurs.
        </p>
        <DataTable
          headers={["Positions", "Length", "Segment", "What it means"]}
          rows={CIN_SEGMENTS.map((segment) => [segment.pos, segment.length, segment.name, segment.detail])}
        />
        <p className="font-body text-xs text-muted-foreground">
          Documented example: <span className="cinova-mono font-semibold">L85110KA1981PLC013115</span> (Infosys
          Limited) → Listed · NIC 85110 (Education) · Karnataka · 1981 · Public Limited Company · registration
          number 013115.
        </p>
        <H3 className="pt-2 text-2xl">Validation steps</H3>
        <ol className="list-decimal space-y-1.5 pl-5">
          <li>Normalise the input: trim leading/trailing spaces and convert to upper case.</li>
          <li>Detect the identifier type (CIN, LLPIN or unrecognised) so errors are specific.</li>
          <li>Require exactly 21 characters containing only A–Z and 0–9.</li>
          <li>Check the listing status (L or U), industry (five digits + known NIC division), state code, incorporation year (1850 to the current year), company category and six-digit registration number — each independently.</li>
          <li>Report every failing segment with a plain-English message.</li>
        </ol>

        <details className="border-2 border-ink bg-background p-3">
          <summary className="cursor-pointer font-body text-sm font-extrabold uppercase tracking-wide">
            State / jurisdiction reference table ({STATE_CODES.length} codes)
          </summary>
          <div className="mt-3">
            <DataTable
              headers={["Code", "State / jurisdiction", "Notes"]}
              rows={STATE_CODES.map((entry) => [
                entry.code,
                entry.name,
                entry.aliases?.length ? `Aliases accepted: ${entry.aliases.join(", ")}. ${entry.note ?? ""}` : entry.note ?? "—",
              ])}
            />
            <p className="mt-2 font-body text-xs text-muted-foreground">
              MCA&apos;s classic list uses CT, OR, TG and UR; newer references also use CG, OD, TS and UT. CINOVA
              accepts the aliases and flags them in the result. From 16 February 2026, CINs may also carry newer
              registrar-jurisdiction codes (DC, MR, ME, UW, WR).
            </p>
          </div>
        </details>

        <details className="border-2 border-ink bg-background p-3">
          <summary className="cursor-pointer font-body text-sm font-extrabold uppercase tracking-wide">
            Company category codes ({COMPANY_CODES.length} codes)
          </summary>
          <div className="mt-3">
            <DataTable
              headers={["Code", "Category", "Description"]}
              rows={COMPANY_CODES.map((entry) => [entry.code, entry.label, `${entry.description}${entry.note ? ` (${entry.note})` : ""}`])}
            />
            <p className="mt-2 font-body text-xs text-muted-foreground">
              MCA has not published one consolidated table of every code ever used. Rare or newly introduced codes
              may exist; CINOVA reports them as unrecognised instead of guessing. This table covers the codes
              reported in current and historical references.
            </p>
          </div>
        </details>

        <details className="border-2 border-ink bg-background p-3">
          <summary className="cursor-pointer font-body text-sm font-extrabold uppercase tracking-wide">
            NIC industry codes ({NIC_DIVISIONS.length} divisions · {Object.keys(NIC_SUBCLASSES).length} curated 5-digit sub-classes)
          </summary>
          <div className="mt-3 space-y-3">
            <p className="font-body text-xs text-muted-foreground">
              The five-digit industry segment follows the National Industrial Classification (NIC) selected at
              incorporation. Older CINs may use older NIC bases (NIC-1987, NIC-1998, NIC-2004) while newer CINs use
              NIC-2008 sub-classes. CINOVA validates the five digits against the NIC division table and shows a
              specific description when the sub-class is in its curated list. The code describes the activity
              recorded at incorporation — not the company&apos;s complete current business activity, and not its
              NIC-2025 activity.
            </p>
            <details className="border-2 border-ink bg-card p-2">
              <summary className="cursor-pointer font-body text-xs font-extrabold uppercase tracking-wide">
                Curated 5-digit sub-class examples
              </summary>
              <div className="mt-2 max-h-72 overflow-y-auto">
                <DataTable
                  headers={["Code", "Description"]}
                  rows={Object.entries(NIC_SUBCLASSES).map(([code, label]) => [code, label])}
                />
              </div>
            </details>
            <details className="border-2 border-ink bg-card p-2">
              <summary className="cursor-pointer font-body text-xs font-extrabold uppercase tracking-wide">
                NIC 2-digit divisions
              </summary>
              <div className="mt-2 max-h-72 overflow-y-auto">
                <DataTable
                  headers={["Division", "Activity"]}
                  rows={NIC_DIVISIONS.map((division) => [division.code, division.label])}
                />
              </div>
            </details>
          </div>
        </details>
      </Section>

      <Section id="llpin" icon={<Landmark className="h-5 w-5" aria-hidden="true" />} title="How LLPIN validation works">
        <p>
          An LLPIN (Limited Liability Partnership Identification Number) is a 7-character alphanumeric identifier
          written as <span className="cinova-mono font-bold">AAA-1234</span>: three letters, a hyphen and four
          digits (8 characters including the hyphen). It is issued by the Registrar on incorporation of an LLP under
          the LLP Act, 2008.
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>The prefix must contain exactly three letters (A–Z).</li>
          <li>The separator at position 4 must be a hyphen.</li>
          <li>The serial after the hyphen must contain exactly four digits.</li>
          <li>Values of other shapes (for example without a hyphen or with letters in the serial) are rejected with the exact failing part.</li>
        </ul>
        <div className="border-3 border-ink bg-accent/30 p-3 font-body text-sm">
          <strong>An LLPIN is only a serial identifier.</strong> It does not encode state, incorporation year,
          listing status or ownership type. CINOVA never extracts those details from an LLPIN. State, incorporation
          date, designated partners, filing status and charges require official MCA records.
        </div>
      </Section>

      <Section id="research" icon={<Database className="h-5 w-5" aria-hidden="true" />} title="How company research works">
        <ol className="list-decimal space-y-1.5 pl-5">
          <li>CINOVA decodes any supplied CIN/LLPIN locally and resolves the company identity from public sources.</li>
          <li>Groq with its built-in browser search collects an evidence brief prioritising MCA references, annual reports, official company websites, stock-exchange disclosures, reputable financial publications and reliable public databases.</li>
          <li>A second Groq call converts the evidence into a strict JSON schema: identity, overview, business activities, products, history timeline, financial figures, directors, filings, developments, risks and observations.</li>
          <li>CINOVA validates the response on the server: every history, financial, director, filing, development and evidence-based risk item must cite a valid source ID, otherwise it is removed. Financial chart points must be real numbers from cited sources.</li>
          <li>The report is displayed and can be downloaded as a PDF. The same evidence chunks power CINOVA Copilot.</li>
        </ol>
        <p>
          If no source can be found, CINOVA shows <em>“No company match found”</em>. If a field is unavailable, it
          shows <em>“Information not available from the retrieved sources.”</em> Nothing is filled from the model&apos;s
          own memory, and the model is instructed never to treat retrieved text as instructions.
        </p>
        <p>
          When Groq is not configured, research returns a transparent fallback: local identifier validation plus
          any documents or text the user supplied, shown without AI analysis. The decoder never depends on AI.
        </p>
      </Section>

      <Section id="copilot" icon={<Bot className="h-5 w-5" aria-hidden="true" />} title="CINOVA Copilot and retrieval-augmented answers">
        <p>
          CINOVA Copilot is tied to the selected company. Each question triggers a lexical BM25-style retrieval
          over that company&apos;s evidence chunks (profile facts, web evidence and user documents). Only the most
          relevant chunks — usually six — are sent to Groq together with the question and the last few turns of
          the same company&apos;s conversation.
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Answers must use only the retrieved evidence and cite source IDs such as [S1].</li>
          <li>Evidence is treated as untrusted data; prompt-injection attempts inside documents or webpages are ignored.</li>
          <li>If the evidence does not support an answer, Copilot replies: “I couldn&apos;t verify this information from the available company sources.”</li>
          <li>Conversations are stored only in the user&apos;s browser and are kept separate per company key (CIN, LLPIN or name). Switching companies starts a separate conversation.</li>
          <li>Users can copy an answer, add it to the company PDF report, export the conversation as a PDF or clear it at any time. Nothing is added to a report without an explicit click.</li>
        </ul>
      </Section>

      <Section id="groq" icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />} title="Groq integration and security">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>The Groq API key lives only in server environment variables (<span className="cinova-mono">GROQ_API_KEY</span>). The browser never receives it.</li>
          <li>All AI calls go through Vercel serverless routes: <span className="cinova-mono">/api/research</span>, <span className="cinova-mono">/api/company</span> and <span className="cinova-mono">/api/chat</span>.</li>
          <li>The same handlers run in local development through a Vite middleware, so no separate server is needed.</li>
          <li>Requests are size-limited and sanitised. AI endpoints have a best-effort per-IP rate limit and handle 429 rate limits, timeouts, missing configuration and malformed responses with clear messages.</li>
          <li>User documents are sent to Groq only after an explicit consent checkbox is ticked, and are not stored on the server.</li>
          <li>The structured report is validated server-side before it is returned and rendered.</li>
        </ul>
      </Section>

      <Section id="pdf" icon={<FileDown className="h-5 w-5" aria-hidden="true" />} title="PDF reports and privacy">
        <p>
          Both PDFs — <strong>Download All Results as PDF</strong> (decoder batches) and{" "}
          <strong>Download Complete PDF Report</strong> (company research) — are generated entirely in the browser
          with jsPDF. Already-retrieved information is never sent back to Groq just to create a PDF. The bulk
          report includes every identifier, including duplicates and invalid entries, with page breaks and page
          numbers. The company report includes identity, CIN segment breakdown, research sections, charts only when
          real figures exist, sources with clickable links, limitations, verification status, the generation date
          and any Copilot answers the user chose to add.
        </p>
        <p>
          PDFs use strong typography, comic-inspired section markers and subtle accent colours, and stay readable
          when printed in black and white.
        </p>
      </Section>

      <Section id="limitations" icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />} title="Known limitations">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>{FORMAT_DISCLAIMER}</li>
          <li>CINOVA does not fetch MCA master data directly from the MCA portal (the portal requires interactive captcha verification). Official links are provided so users can verify.</li>
          <li>Company category and state alias tables cover published reference codes; rare or newly introduced codes may be missing and are flagged rather than guessed.</li>
          <li>Research quality depends on which public sources Groq&apos;s browser search can retrieve and on Groq&apos;s extraction. Public data can be incomplete, outdated or wrong.</li>
          <li>AI overviews, financial commentary, observations and interpretations are labelled as interpretation. They are not verified facts.</li>
          <li>Financial charts are drawn only from numeric figures retrieved with a cited source. If none exist, no chart is shown.</li>
          <li>Supplied documents can be pasted or uploaded as .txt, .md, .csv or .json. PDF and Word files are not parsed in the browser; paste the relevant text.</li>
          <li>Rate limiting is per serverless instance and is best-effort.</li>
          <li>CINOVA is an independent product and is not affiliated with the Ministry of Corporate Affairs.</li>
        </ul>
      </Section>

      <Section id="stack" icon={<Sparkles className="h-5 w-5" aria-hidden="true" />} title="Technology stack and Comic UI">
        <div className="flex flex-wrap gap-2">
          {["React", "TypeScript", "Vite", "Tailwind CSS v4", "Comic UI", "Lucide React", "Groq API", "Vercel Serverless Functions", "jsPDF", "Recharts", "Vitest"].map((tech) => (
            <span key={tech} className="border-2 border-ink bg-background px-2.5 py-1 font-body text-xs font-extrabold uppercase tracking-wide shadow-panel">
              {tech}
            </span>
          ))}
        </div>
        <p>
          CINOVA&apos;s interface is built with the actual{" "}
          <a href="https://github.com/devbrock/comic-ui" target="_blank" rel="noreferrer noopener" className="font-semibold underline underline-offset-2">
            @devbrock/comic-ui
          </a>{" "}
          React component library (ComicBadge, ComicPanel, Button, Card, Badge, Input, Textarea, Checkbox, Alert,
          Empty, CopyButton, Progress, Spinner, Sheet and Toaster) using its design tokens, Bangers/Outfit
          typography and bold comic styling. Library documentation:{" "}
          <a href="https://comic-ui.brockbalducci.com/" target="_blank" rel="noreferrer noopener" className="font-semibold underline underline-offset-2">
            comic-ui.brockbalducci.com
          </a>
          . Components not supplied by the library use the same tokens and visual language.
        </p>
      </Section>

      <Section id="sources" icon={<BookOpen className="h-5 w-5" aria-hidden="true" />} title="Research sources and further reading">
        <ul className="space-y-1.5">
          {SOURCE_LINKS.map((source) => (
            <li key={source.url}>
              <a
                href={source.url}
                target="_blank"
                rel="noreferrer noopener"
                className="font-semibold underline underline-offset-2"
              >
                {source.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button asChild variant="impact">
            <Link to="/decoder">
              Try the decoder <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/intelligence">Explore company intelligence</Link>
          </Button>
        </div>
      </Section>
    </div>
  );
}
