import { Link } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  FileSearch,
  MessageSquareText,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Telescope,
} from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  ComicBadge,
  ComicPanel,
  HalftoneBackground,
  H1,
  H2,
  H3,
  P,
  SpeechBubble,
} from "@devbrock/comic-ui";
import { HeroIllustration } from "../components/HeroIllustration";
import { Reveal } from "../components/Reveal";
import { STATE_CODES, COMPANY_CODES, NIC_DIVISIONS } from "../lib/validation";

const EXAMPLE_SEGMENTS = [
  { label: "Listing status", value: "L", detail: "Listed", color: "bg-hero-blue text-white" },
  { label: "Industry (NIC)", value: "85110", detail: "Education", color: "bg-hero-yellow text-[#0d0d0d]" },
  { label: "State", value: "KA", detail: "Karnataka", color: "bg-gamma-green text-white" },
  { label: "Incorporation year", value: "1981", detail: "Year of incorporation", color: "bg-cosmic-orange text-[#0d0d0d]" },
  { label: "Company category", value: "PLC", detail: "Public Limited Company", color: "bg-mutant-purple text-white" },
  { label: "ROC registration no.", value: "013115", detail: "Registrar number", color: "bg-hero-red text-white" },
];

export function HomePage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      {/* HERO */}
      <section aria-labelledby="hero-heading">
        <ComicPanel variant="thick" className="overflow-hidden bg-card">
          <HalftoneBackground variant="dots" color="ink" opacity={0.06}>
            <div className="grid items-center gap-8 p-5 sm:p-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10 lg:p-10">
              <div>
                <div className="cinova-enter mb-5 flex flex-wrap items-center gap-2">
                  <ComicBadge variant="burst" color="primary" iconBefore={<Sparkles aria-hidden="true" />}>
                    Indian Corporate Identity Platform
                  </ComicBadge>
                  <span className="inline-flex items-center gap-1 border-2 border-ink bg-card px-2 py-1 font-body text-xs font-bold uppercase tracking-wide shadow-panel">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Decoder works without AI
                  </span>
                </div>

                <div className="cinova-enter" style={{ animationDelay: "90ms" }}>
                  <H1
                    id="hero-heading"
                    className="max-w-xl text-[2.9rem] leading-[0.95] sm:text-6xl xl:text-7xl"
                  >
                    Every company has a story.{" "}
                    <span className="mt-2 block">
                      <span className="cinova-highlight">Decode yours!</span>
                    </span>
                  </H1>
                </div>

                <div className="cinova-enter" style={{ animationDelay: "180ms" }}>
                  <P className="mt-6 max-w-xl text-lg font-medium text-muted-foreground">
                    Decode Indian corporate identities, validate CINs and LLPINs, and discover the companies
                    behind the numbers.
                  </P>
                </div>

                <div className="cinova-enter mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap" style={{ animationDelay: "260ms" }}>
                  <Button asChild variant="hero" size="xl" className="font-display text-xl uppercase tracking-wider">
                    <Link to="/decoder" className="group">
                      <ScanSearch className="h-5 w-5 transition-transform duration-300 group-hover:-rotate-12" aria-hidden="true" />
                      Start decoding
                      <ArrowRight
                        className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1.5"
                        aria-hidden="true"
                      />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="xl"
                    className="font-display text-xl uppercase tracking-wider"
                  >
                    <Link to="/intelligence">
                      <Building2 className="h-5 w-5" aria-hidden="true" />
                      Explore company intelligence
                    </Link>
                  </Button>
                </div>

                <ul
                  className="cinova-enter mt-7 grid gap-2 font-body text-sm font-medium text-muted-foreground sm:grid-cols-3"
                  style={{ animationDelay: "340ms" }}
                >
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-gamma-green" aria-hidden="true" /> Segment-by-segment errors
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-gamma-green" aria-hidden="true" /> CSV + PDF exports
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-gamma-green" aria-hidden="true" /> Source-cited research
                  </li>
                </ul>
              </div>

              <div className="cinova-enter relative mx-auto w-full max-w-[560px]" style={{ animationDelay: "160ms" }}>
                <HeroIllustration />
              </div>
            </div>
          </HalftoneBackground>
        </ComicPanel>
      </section>

      {/* FEATURE CARDS */}
      <section aria-labelledby="features-heading" className="mt-14">
        <Reveal className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <ComicBadge variant="ribbon" color="secondary">
              Two ways to use CINOVA
            </ComicBadge>
            <H2 id="features-heading" className="mt-3 text-4xl sm:text-5xl">
              Pick your mission
            </H2>
          </div>
          <p className="max-w-md font-body text-sm text-muted-foreground">
            Start with the always-available decoder, then go deeper with AI-assisted company research and
            the CINOVA Copilot.
          </p>
        </Reveal>

        <div className="grid gap-6 lg:grid-cols-2">
          <Reveal className="h-full">
          <Card className="cinova-lift group flex h-full flex-col rounded-none border-3 border-ink bg-card shadow-impact">
            <CardHeader className="flex flex-row items-start justify-between gap-4 border-b-3 border-ink bg-hero-yellow/25">
              <div>
                <ComicBadge variant="default" color="accent" iconBefore={<ScanSearch aria-hidden="true" />}>
                  Core tool · No AI needed
                </ComicBadge>
                <CardTitle className="mt-3 font-display text-4xl tracking-wide sm:text-5xl">
                  1. CIN &amp; LLPIN Decoder
                </CardTitle>
                <CardDescription className="mt-2 font-body text-base text-foreground/80">
                  Paste one or hundreds of identifiers. Get an exact, readable decode for every CIN and a
                  structural check for every LLPIN.
                </CardDescription>
              </div>
              <span className="hidden h-14 w-14 shrink-0 items-center justify-center border-3 border-ink bg-hero-yellow shadow-panel transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110 sm:flex">
                <ScanSearch className="h-7 w-7 text-[#0d0d0d]" aria-hidden="true" />
              </span>
            </CardHeader>
            <CardContent className="flex-1 pt-5">
              <ul className="space-y-2 font-body text-sm sm:text-base">
                {[
                  "Six CIN segments validated independently, with exact error messages",
                  "Researched state/jurisdiction, NIC industry and company category tables",
                  "LLPIN structural validation without invented extra meaning",
                  "Bulk input, duplicates, filters, copy, CSV and PDF reports",
                ].map((item) => (
                  <li key={item} className="flex gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gamma-green" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter className="flex flex-wrap gap-3 border-t-3 border-ink bg-muted/50 pt-4">
              <Button asChild variant="impact" size="lg" className="font-display text-lg uppercase tracking-wider">
                <Link to="/decoder">
                  <ScanSearch className="h-4 w-4" aria-hidden="true" />
                  Open the decoder
                </Link>
              </Button>
              <span className="self-center font-body text-xs font-semibold text-muted-foreground">
                {STATE_CODES.length} state/jurisdiction codes · {COMPANY_CODES.length} category codes ·{" "}
                {NIC_DIVISIONS.length} NIC divisions
              </span>
            </CardFooter>
          </Card>
          </Reveal>

          <Reveal delay={120} className="h-full">
          <Card className="cinova-lift group flex h-full flex-col rounded-none border-3 border-ink bg-card shadow-impact">
            <CardHeader className="flex flex-row items-start justify-between gap-4 border-b-3 border-ink bg-hero-blue/15">
              <div>
                <ComicBadge variant="default" color="secondary" iconBefore={<Building2 aria-hidden="true" />}>
                  AI-assisted · Gemini + Google Search
                </ComicBadge>
                <CardTitle className="mt-3 font-display text-4xl tracking-wide sm:text-5xl">
                  2. Company Intelligence
                </CardTitle>
                <CardDescription className="mt-2 font-body text-base text-foreground/80">
                  Research a company by name or identifier. Read a structured, source-cited report and ask
                  follow-up questions with CINOVA Copilot.
                </CardDescription>
              </div>
              <span className="hidden h-14 w-14 shrink-0 items-center justify-center border-3 border-ink bg-hero-blue shadow-panel transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 sm:flex">
                <Building2 className="h-7 w-7 text-white" aria-hidden="true" />
              </span>
            </CardHeader>
            <CardContent className="flex-1 pt-5">
              <ul className="space-y-2 font-body text-sm sm:text-base">
                {[
                  "Identity, business activities, products, history timeline and risks",
                  "Financial tables and charts only from figures actually retrieved",
                  "CINOVA Copilot answers from the selected company's evidence, with sources",
                  "Download a complete PDF report, including chosen Copilot answers",
                ].map((item) => (
                  <li key={item} className="flex gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gamma-green" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter className="flex flex-wrap gap-3 border-t-3 border-ink bg-muted/50 pt-4">
              <Button asChild variant="heroBlue" size="lg" className="font-display text-lg uppercase tracking-wider">
                <Link to="/intelligence">
                  <Telescope className="h-4 w-4" aria-hidden="true" />
                  Explore company intelligence
                </Link>
              </Button>
              <span className="self-center font-body text-xs font-semibold text-muted-foreground">
                Works from documents when web research is not configured
              </span>
            </CardFooter>
          </Card>
          </Reveal>
        </div>
      </section>

      {/* CIN ANATOMY TEASER */}
      <section aria-labelledby="anatomy-heading" className="mt-16">
        <Reveal variant="zoom">
        <ComicPanel variant="default" cornerLabel="Anatomy" className="bg-card">
          <div className="flex flex-wrap items-end justify-between gap-3 pt-2">
            <div>
              <H2 id="anatomy-heading" className="text-3xl sm:text-4xl">
                One CIN. Six clues.
              </H2>
              <P className="mt-1 max-w-2xl text-sm text-muted-foreground sm:text-base">
                A 21-character Corporate Identification Number packs listing status, industry, state, year,
                category and ROC registration number into one string. Here is a documented example:
              </P>
            </div>
            <div className="font-body text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Infosys Limited · CIN L85110KA1981PLC013115
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            {EXAMPLE_SEGMENTS.map((segment, index) => (
              <Reveal key={segment.label} delay={index * 70} variant="zoom" className="h-full">
                <div className="cinova-lift flex h-full flex-col border-3 border-ink bg-background shadow-panel">
                  <div className={`border-b-3 border-ink px-3 py-2 font-body text-[10px] font-extrabold uppercase tracking-wider ${segment.color}`}>
                    {segment.label}
                  </div>
                  <div className="px-3 py-3">
                    <div className="cinova-mono text-xl font-extrabold">{segment.value}</div>
                    <div className="mt-1 font-body text-xs text-muted-foreground">{segment.detail}</div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          <p className="mt-4 font-body text-xs text-muted-foreground">
            Note: the industry code describes the activity recorded at incorporation under the NIC
            classification in use at that time. It is not a full description of current business activity.
          </p>
        </ComicPanel>
        </Reveal>
      </section>

      {/* HOW IT WORKS */}
      <section aria-labelledby="steps-heading" className="mt-16">
        <Reveal className="mb-6 text-center">
          <ComicBadge variant="burst" color="accent">
            Three moves
          </ComicBadge>
          <H2 id="steps-heading" className="mt-3 text-4xl sm:text-5xl">
            Decode. Discover. Understand.
          </H2>
        </Reveal>
        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "Decode",
              icon: ScanSearch,
              color: "bg-hero-yellow",
              text: "Paste CINs and LLPINs. CINOVA normalises the input, detects the identifier type and validates every segment against researched reference tables.",
            },
            {
              step: "02",
              title: "Discover",
              icon: FileSearch,
              color: "bg-hero-blue text-white",
              text: "Search a company by name or identifier. CINOVA retrieves public evidence from MCA-linked references, annual reports, exchanges and financial news.",
            },
            {
              step: "03",
              title: "Understand",
              icon: MessageSquareText,
              color: "bg-mutant-purple text-white",
              text: "Read a structured report with sources, export it as a PDF and ask CINOVA Copilot follow-up questions grounded in the selected company's evidence.",
            },
          ].map((item, index) => (
            <Reveal key={item.step} delay={index * 110} className="h-full">
              <ComicPanel variant="default" className="cinova-lift group flex h-full flex-col bg-card">
                <div className="flex items-center justify-between">
                  <span className={`flex h-12 w-12 items-center justify-center border-3 border-ink shadow-panel transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110 ${item.color}`}>
                    <item.icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span className="font-display text-4xl text-muted-foreground/60 transition-colors group-hover:text-hero-red">
                    {item.step}
                  </span>
                </div>
                <H3 className="mt-4 text-3xl">{item.title}</H3>
                <p className="mt-2 font-body text-sm text-muted-foreground">{item.text}</p>
              </ComicPanel>
            </Reveal>
          ))}
        </div>
      </section>

      {/* COPILOT PROMO */}
      <section className="mt-16">
        <Reveal variant="zoom">
        <ComicPanel variant="action" className="overflow-hidden">
          <div className="grid items-center gap-6 p-3 sm:p-5 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <ComicBadge variant="default" color="primary" iconBefore={<Sparkles aria-hidden="true" />}>
                CINOVA Copilot
              </ComicBadge>
              <H2 className="mt-3 text-4xl sm:text-5xl">Ask your company questions.</H2>
              <P className="mt-3 max-w-xl text-base text-muted-foreground">
                Open a company profile and ask: “What does this company do?”, “How has revenue changed over
                the last five years?” or “What risks appear in the filings?”. Answers cite the retrieved
                sources, and unverifiable questions get an honest answer.
              </P>
              <div className="mt-5 flex flex-wrap gap-3">
                <Button asChild variant="impact" size="lg" className="font-display text-lg uppercase tracking-wider">
                  <Link to="/intelligence">
                    <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                    Try CINOVA Copilot
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link to="/about">How it works</Link>
                </Button>
              </div>
            </div>
            <div className="cinova-float-soft space-y-3">
              <SpeechBubble variant="speech" tailPosition="bottom-left" className="font-body text-sm font-semibold">
                How has revenue changed over the last five years?
              </SpeechBubble>
              <SpeechBubble
                variant="narration"
                tailPosition="none"
                className="ml-auto max-w-[92%] border-3 border-ink bg-hero-blue text-sm font-medium text-white shadow-panel"
              >
                According to the FY2025 annual report, revenue was … [S1]. I could not verify FY2021 from the
                retrieved sources.
              </SpeechBubble>
              <p className="text-right font-body text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Illustrative format · real answers need retrieved sources
              </p>
            </div>
          </div>
        </ComicPanel>
        </Reveal>
      </section>

      {/* DISCLAIMER */}
      <section className="mt-12">
        <Reveal>
          <div className="cinova-lift flex flex-col gap-2 border-3 border-ink bg-card p-4 shadow-panel sm:flex-row sm:items-center sm:gap-4">
            <ShieldCheck className="cinova-bob h-6 w-6 shrink-0 text-hero-red" aria-hidden="true" />
            <p className="font-body text-sm">
              <strong>CINOVA validates formats, not registrations.</strong> A format-valid CIN or LLPIN is not
              proof that the entity exists or is active. For official status, directors and filings, check the
              Ministry of Corporate Affairs (MCA) master data portal, linked from every report.
            </p>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
