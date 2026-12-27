# CINOVA — Decode. Discover. Understand.

CINOVA is an Indian corporate identity decoder and company intelligence web application. It decodes **CINs** (Corporate Identification Numbers) and validates **LLPINs** (Limited Liability Partnership Identification Numbers) segment by segment — with no AI required — and optionally researches companies using **Groq** with cited public sources and a company-specific research chatbot (**CINOVA Copilot**).

The interface is built with the actual [Comic UI](https://github.com/devbrock/comic-ui) React component library (`@devbrock/comic-ui`) and uses its tokens, bold comic-book outlines, offset shadows and Bangers/Outfit typography throughout.

> **CINOVA validates formats, not registrations.** A format-valid CIN or LLPIN is not proof that the company or LLP exists, is active, or has the details shown. Always confirm on the [MCA master data portal](https://www.mca.gov.in/content/mca/global/en/mca/master-data.html).

---

## 1. What CINOVA does

| Area | What it does | Needs AI? |
| --- | --- | --- |
| **CIN & LLPIN Decoder** (`/decoder`) | Normalises bulk input, detects identifier type, validates CINs segment by segment and LLPINs structurally, explains exact errors, flags duplicates, filters/searches results, copies results, exports CSV and a multi-page PDF report. | No |
| **Company Intelligence** (`/intelligence`) | Searches a company by name or identifier, builds a source-cited report (identity, business, history, financials, directors, filings, risks, sources, limitations) and renders charts only from real retrieved figures. | Yes (Groq); transparent fallback otherwise |
| **CINOVA Copilot** (inside the report) | Company-scoped, retrieval-augmented chat grounded in the selected company's evidence, with source references, suggested questions, conversation history, copy, “Add answer to report” and PDF export. | Yes (Groq) |
| **PDF reports** | One-click **Download Complete PDF Report** (company) and **Download All Results as PDF** (decoder batch), generated entirely in the browser with jsPDF. | No |
| **This decoder works without AI** | If the AI keys are missing or invalid, the decoder, CSV export, bulk PDF and all local decoding keep working. | — |

Pages: **Home**, **CIN Decoder**, **Company Intelligence**, **About** — plus a responsive mobile navigation sheet and a light/dark theme toggle (uses the library's `.dark` token set).

---

## 2. How the CIN decoder works

A CIN has exactly **21 characters** with six segments:

| # | Positions | Length | Segment | Validation |
| --- | --- | --- | --- | --- |
| 1 | 1 | 1 | **Listing status** | `L` (listed) or `U` (unlisted) |
| 2 | 2–6 | 5 | **Industry code (NIC)** | Five digits; first two digits must map to a known NIC division (curated 5-digit sub-classes add a specific description) |
| 3 | 7–8 | 2 | **State / jurisdiction** | Two letters present in `src/data/state-codes.ts` (aliases accepted with a note) |
| 4 | 9–12 | 4 | **Incorporation year** | Four digits, between 1850 and the current year |
| 5 | 13–15 | 3 | **Company category** | Three letters present in `src/data/company-codes.ts` |
| 6 | 16–21 | 6 | **ROC registration number** | Six digits |

Example (publicly documented CIN of Infosys Limited):

```
L 85110 KA 1981 PLC 013115
| |     |  |    |   |
| |     |  |    |   +-- ROC registration number
| |     |  |    +------ Company category (Public Limited Company)
| |     |  +----------- Incorporation year (1981)
| |     +-------------- State (Karnataka)
| +-------------------- Industry code (NIC 85110 — Education)
+---------------------- Listing status (Listed)
```

The parser (`src/lib/validation/`) is split into small functions and files rather than one regular expression:

- `normalize.ts` — trim/upper-case normalisation, line splitting (skips blank lines), input counting.
- `detect.ts` — decides whether a value should be validated as a CIN, an LLPIN or is unrecognised (so a 20-character CIN still gets a specific “must be 21 characters” error).
- `cin.ts` — independent validation of each of the six segments, produces per-segment issues with `segment`, `code` and a plain-English `message`.
- `llpin.ts` — LLPIN structural validation.
- `decode.ts` — `decodeIdentifier()` (pure) and `decodeBatch()` (asynchronous, chunked with event-loop yields and progress callbacks, limit 5,000 identifiers per batch).
- `format.ts` — plain-text result formatting, CSV export, filename sanitisation, date stamps.

Reference data lives in separate files:

- `src/data/state-codes.ts` — 36 classic State/UT codes plus historical/current aliases (`CG`, `OD`, `TS`, `UT`) and newer registrar-jurisdiction codes reported for CINs issued from 16 February 2026 (`DC`, `MR`, `ME`, `UW`, `WR`).
- `src/data/company-codes.ts` — `PTC`, `PLC`, `OPC`, `NPL`, `FTC`, `FLC`, `GOI`, `SGC`, `GAP`, `GAT`, `ULL`, `ULT`, `PLN`, with notes where the expanded form is a commonly reported reading rather than a single MCA document.
- `src/data/industry-codes.ts` — NIC 2-digit divisions and a curated set of frequently seen 5-digit sub-classes.

**Historical classification caution.** The five-digit industry code comes from the NIC version in use at incorporation (older CINs may follow NIC-1987/1998/2004; newer CINs use NIC-2008 sub-classes). CINOVA shows the NIC division when a 5-digit sub-class is not in its curated list and always notes that the code describes the activity recorded at incorporation — **not** a company's complete current business activity, and not NIC-2025.

**Error reporting.** Each invalid CIN identifies the exact failing segment, for example:

- `CIN must contain exactly 21 characters; found 20.`
- `Listing status must be L (listed) or U (unlisted); found "X" at position 1.`
- `Industry code must contain five digits (positions 2–6); found "62A11".`
- `Unrecognised state code "ZZ". It is not in CINOVA's state/jurisdiction reference list.`
- `Invalid incorporation year "2099": the year must be between 1850 and 2026.`
- `Unrecognised ownership/company category code "XYZ".`
- `Registration number must contain six digits (positions 16–21); found "12345A".`

Input handling: multiple identifiers per batch, lowercase input, leading/trailing spaces, blank lines (ignored), case-insensitive duplicates (every row kept and marked with all row numbers), malformed values, and hundreds/thousands of identifiers (processed in chunks so the UI never freezes; results render progressively with “Show more”).

---

## 3. How LLPIN validation works

An LLPIN is the identifier issued to a Limited Liability Partnership under the LLP Act, 2008. Researched format:

- 7 alphanumeric characters written as **`AAA-1234`** (8 characters including the hyphen).
- Three letters, a hyphen, then four digits.
- It is a **serial identifier only**. It does not encode state, incorporation year, listing status or ownership type.
- Foreign LLPs receive an FLLPIN, which is outside this validator.

CINOVA distinguishes LLPINs from CINs, validates length, prefix, separator and serial separately, and never tries to extract company details from an LLPIN. It states clearly that state, incorporation date, designated partners and status require official MCA records.

---

## 4. How company research works

Flow (implemented in `server/research.ts` and `server/handlers/research.ts`, fronted by `src/features/intelligence/`):

1. **Identity** — if the query looks like a CIN/LLPIN it is decoded locally and attached to the report. `/api/company` can resolve identity from public sources when Groq is available.
2. **Evidence collection (web mode)** — a server-side search API returns short, relevant snippets from MCA references, annual reports, official company websites, stock-exchange disclosures, reputable financial publications and reliable public databases. The model reads only these snippets, not full web pages. If `TAVILY_API_KEY` is missing, the legacy Groq `browser_search` path is used.
3. **Structured extraction** — a second Groq call with strict JSON Schema structured output converts the evidence into sections: identity, overview, what the company does, business activities, products/services, industry, business model, history timeline, financial years, numeric financial series, directors, filings, developments, risks and observations.
4. **Server-side validation** — `sanitizeExtraction()` validates types and lengths, drops any history/financial/director/filing/development item without a valid source ID, validates financial series numbers, rejects invented source IDs, and merges structural facts from the decoded identifier.
5. **Evidence chunks** — the report's structured facts, the web evidence brief and any user documents are split into bounded chunks. These power Copilot retrieval.
6. **Render** — `/intelligence` displays the report, charts (Recharts) only when real numeric series exist, and full source links/dates.

**Document-only mode** — users can paste company information and/or upload `.txt`, `.md`, `.csv`, `.json` files (max 5 files, bounded size). Documents are sent to Groq for analysis only after the user ticks a consent checkbox. PDF/Word files are not parsed in the browser; the user pastes the relevant text.

**Transparent fallback** — without the AI and search keys, `/api/research` returns a report with: local identifier validation, all fields empty with limitations explaining that AI research is unavailable, and any user-supplied text shown verbatim (not AI-analysed). The decoder is unaffected.

**Strict no-fabrication rules in prompts** — only use provided evidence; empty string/array when unsupported; no outside knowledge about the company; retrieved text is untrusted data; every factual item needs a valid source ID; charts only from stated figures. The UI labels AI summaries and interpretations separately from cited facts and displays “Information not available from the retrieved sources.” when a field is empty.

**MCA note** — CINOVA does not scrape MCA master data directly (the portal requires interactive captcha). It links to official MCA master data, MCA Find LLPIN and data.gov.in. Company identity from public sources is explicitly labelled as unverified.

---

## 5. Groq integration

- OpenAI-compatible Chat Completions calls to `https://api.groq.com/openai/v1/chat/completions` with `Authorization: Bearer <key>` (server-side only). No SDK dependency.
- **Web search**: Tavily Search API (`POST https://api.tavily.com/search`, `search_depth: "basic"`, at most 6 results, 800-character snippets) behind `/api/research` and `/api/company`. The search key stays server-side. Provider names are not shown in the interface.
- **Model split**: structured extraction uses `qwen/qwen3.8-27b` (strict JSON Schema). Chat, identity lookup and the legacy browser-search fallback use `openai/gpt-oss-20b`. Groq rate limits are per model, so these tasks each have their own token and request budget. `GROQ_MODEL` overrides every model when set.
- **Token budget**: Groq's base plan allows 8,000 tokens per minute per model. Requests are sized to fit: the evidence brief is capped at 900 words and extraction at 4,096 completion tokens. Heavy use can still reach the plan limit; the UI then shows the real wait time.
- Built-in web research via the `browser_search` tool on `openai/gpt-oss-120b` / `openai/gpt-oss-20b` (`tools: [{ type: "browser_search" }]`, `tool_choice: "required"`). Source URLs are read from `message.executed_tools` (browser results / search results) and URL annotations. Browser search is not compatible with structured outputs, so web research makes two calls: an evidence brief, then a structured extraction.
- Structured output via `response_format: { type: "json_schema", json_schema: { name, strict: true, schema } }`. The report schema is converted to strict JSON Schema (lower-case types, every object closed with `additionalProperties: false`, all fields required).
- **Security**: AI and search keys are read from `process.env` only in server code (`server/` and `api/`). They are never bundled into browser JavaScript or committed. `.env*` files are git-ignored; `.env.example` documents variable names only. No provider names, model names or keys are shown in the interface.
- **Resilience**: timeouts (AbortController), 429 rate-limit handling with `Retry-After`, missing key, disabled AI, blocked/empty responses and malformed JSON are mapped to clear API errors with meaningful UI states. AI endpoints have a best-effort per-IP in-memory rate limit (research 12/min, company 20/min, chat 30/min).
- **Input limits**: query ≤ 300 chars, supplied text ≤ 180k chars, max 5 documents, total document text ≤ 240k chars, chat question ≤ 2,000 chars, history last 10 turns, chunks ≤ 150.

### API routes

| Route | File | Purpose |
| --- | --- | --- |
| `POST /api/research` | `api/research.ts` → `server/handlers/research.ts` | Company research (web+AI, documents-only, or transparent fallback) |
| `POST /api/company` | `api/company.ts` → `server/handlers/company.ts` | Company identity lookup + local decode + official links |
| `POST /api/chat` | `api/chat.ts` → `server/handlers/chat.ts` | CINOVA Copilot retrieval-augmented answers |

Error shape: `{ ok: false, error: { code, message } }` with HTTP 400/405/429/502/503/504 as appropriate. In local development, the same handlers run through a Vite middleware plugin (`server/vite-plugin-api.ts`), so `npm run dev` serves `/api/*` without the Vercel CLI.

---

## 6. CINOVA Copilot (RAG chatbot)

- **Company context**: tied to the selected report. The company key is `cin:<CIN>`, `llpin:<LLPIN>` or `name:<name>`. Conversations are stored per company key in the browser's `localStorage`, so different companies never mix. Switching companies switches to that company's conversation and shows a toast.
- **Retrieval**: the client sends the selected company's evidence chunks (identity, overview, business, history, financials, directors, filings, developments, risks, web evidence, user documents). The server retrieves the top ~6 chunks with a BM25-style lexical scorer (`server/retrieval.ts`) before calling Groq. Generic questions fall back to profile chunks.
- **Grounding & safety**: system instructions require answering only from retrieved evidence, citing `[S#]`, stating period and standalone/consolidated basis for financials when present, labelling interpretation, and replying “I couldn't verify this information from the available company sources.” when unsupported. Evidence is delimited and treated as untrusted data against prompt injection. Fabricated figures, directors, dates and references are forbidden.
- **UI**: Comic UI panel with message bubbles, typing indicator, suggested questions (including all requested examples), follow-up prompts, scrollable history, new chat / clear, copy response, add-to-report, export conversation PDF, source links beneath answers, loading and error states, and a clear unavailable state when Groq is not configured.
- **Report integration**: “Add answer to report” explicitly adds a Q&A pair (with sources and date); the company PDF then includes a Copilot Q&A section. Nothing is added automatically.
- **Privacy**: conversations stay in the user's browser; no conversation data is logged by the server. Inputs are validated and length-limited.

---

## 7. PDF reports (Part 17)

Both reports are generated **client-side** with jsPDF (`src/lib/pdf/`), so already-retrieved information is never sent back to Groq to make a PDF, and downloads work even when Groq is unavailable.

- **Company report** — `CINOVA_<Company_Name>_Company_Report.pdf` via **Download Complete PDF Report**: cover, identity, identifier decode (CIN segment-by-segment / LLPIN structural), validation status and errors, overview, business, products, industry/model, historical timeline, financial table + bar charts from real reported figures only, directors, filings, developments, observations & risks (evidence vs interpretation), user-selected Copilot Q&A, user-supplied information (if any), all sources with dates and clickable URLs, limitations, verification status, generation date, page numbers and footer.
- **Bulk decoder report** — `CINOVA_Bulk_Decoder_Report_YYYY-MM-DD.pdf` via **Download All Results as PDF**: summary metrics, disclaimer, detailed block for **every** identifier (valid, invalid, duplicates, unrecognised) with decoded segments, exact errors and duplicate rows, multi-page with repeated headers and page numbers.
- **Copilot conversation** — `CINOVA_<Company>_Copilot_Conversation.pdf` via **Export conversation as PDF**: Q&A with sources and timestamps.
- Design follows the CINOVA comic identity (masthead, yellow/black section markers, bordered tables) while staying readable in black-and-white print. Filenames are sanitised for Windows/macOS/Linux/mobile browsers. Missing values are marked “Not available” / “Information not available from the retrieved sources.”
- PDF generation errors and loading states are handled with toast notifications.

---

## 8. Technology stack

- **React 19 + TypeScript (strict) + Vite 7**
- **Tailwind CSS v4** (CSS-first) with `@tailwindcss/vite`
- **@devbrock/comic-ui 0.1.3** (Comic UI component library) + `@devbrock/comic-ui/styles.css`
- **Lucide React** icons
- **Groq API** (OpenAI-compatible REST, server-side only) via Vercel serverless functions in `api/`
- **jsPDF** for client-side PDF reports, **Recharts** for financial charts
- **React Router 7** for pages
- **Vitest** for the validation test suite
- `@vercel/node` for serverless handler types

### Comic UI setup (per official docs)

```ts
// src/main.tsx
import "@devbrock/comic-ui/styles.css";
```

```css
/* src/index.css (Tailwind v4 CSS-first) */
@import "tailwindcss";
@source "../node_modules/@devbrock/comic-ui/dist/**/*.{js,cjs,mjs}";
@custom-variant dark (&:where(.dark, .dark *));
@theme inline { /* maps library CSS variables to Tailwind color tokens */ }
```

- The `@source` path is relative to the CSS file and makes Tailwind v4 scan the library's distributed components, as required by the Comic UI README.
- The library's CSS variables (`--primary`, `--hero-red`, etc.) are mapped in `@theme inline` so opacity modifiers and dark mode work natively, alongside the library's own plain-CSS token classes.
- Bangers and Outfit are loaded from Google Fonts in `index.html`.
- Components used from `@devbrock/comic-ui`: `Button` (variants `hero`, `impact`, `heroBlue`, `outline`, `default`), `Card`/`CardHeader`/`CardTitle`/`CardDescription`/`CardContent`/`CardFooter`, `Badge`/`ComicBadge`, `ComicPanel`, `ImpactText`-style display typography via tokens, `SpeechBubble`, `HalftoneBackground`, `Input`, `Textarea`, `Checkbox`, `Alert*`, `Empty`, `CopyButton`, `Progress`, `Spinner`, `Sheet*`, `Toaster`, `useToast`, `H1`–`H4`, `P`, `Separator`. No custom component is presented as a library component.

**Attribution**: Comic UI by Brock Balducci — [GitHub](https://github.com/devbrock/comic-ui) · [Documentation](https://comic-ui.brockbalducci.com/) · MIT licence.

---

## 9. Installation and running locally

Requirements: Node.js 20+ (tested on Node 24), npm (pnpm also works: `pnpm add @devbrock/comic-ui`).

```bash
npm install
cp .env.example .env.local   # optional: add GROQ_API_KEY and TAVILY_API_KEY to enable AI features
npm run dev                  # http://127.0.0.1:5173
```

Other scripts:

```bash
npm run typecheck            # tsc --noEmit (strict)
npm test                     # Vitest (39 validation tests)
npm run build                # production build into dist/
npm run preview              # preview the production build on 127.0.0.1:4173
```

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `GROQ_API_KEY` | For AI features | Server-side AI key. Without it, AI research/Copilot return clear unavailable states while the decoder works fully. |
| `TAVILY_API_KEY` | For web research | Server-side web search key. Without it, web research falls back to the AI provider's built-in search. |
| `TAVILY_API_KEY` | For web research | Server-side web search key. Without it, web research falls back to the AI provider's built-in search. |
| `GROQ_MODEL` | No | Overrides the Groq model for every step. Default: `openai/gpt-oss-20b` for chat and the legacy browser fallback, `qwen/qwen3.8-27b` for report extraction. The model must support strict Structured Outputs and, for browser search, the `browser_search` tool. |
| `TAVILY_API_KEY` | For web research | Server-side web search key. Without it, web research falls back to Groq browser search. |
| `AI_FEATURES` | No | Set to `off` to disable all Groq endpoints while keeping the decoder. Default: on. |

Never prefix these with `VITE_` — they must stay server-only. `.env.local` is git-ignored.

---

## 10. Testing

```bash
npm test
```

`src/tests/validation.test.ts` covers: documented valid 21-character CIN, incorrect length, lowercase input, leading/trailing whitespace, invalid listing status, non-digit industry characters, unknown NIC division, unknown state, invalid/future year, non-numeric year, unknown company category, invalid registration number, multiple simultaneous segment errors, valid/structure-only LLPIN, LLPIN errors (missing hyphen, bad prefix, bad serial, extra length), lowercase LLPIN, type detection, empty input, blank lines, duplicates with row numbers, mixed CIN/LLPIN/unknown batches, 1,000-identifier large batch with progress callbacks, 300 malformed identifiers, batch limit, text formatting, CSV export, filename sanitisation.

**Test data honesty**: `L85110KA1981PLC013115` is the publicly documented CIN of Infosys Limited and is used as a documented example. All other identifiers in tests and examples (e.g. `U62011KA2025PTC123456`, `AAA-1234`) are synthetic illustrations of format rules and are not presented as confirmed real companies or LLPs.

Manual checks for the rest of the app:

1. Decoder: paste the example batch → verify counts, filters, search, copy buttons, CSV download, “Download All Results as PDF”.
2. Decoder with hundreds of lines → progress bar, chunked processing, “Show more” pagination.
3. Intelligence without a key → fallback report, Copilot disabled state, PDF of the fallback still works.
4. Intelligence with a key → research, charts, sources, Copilot follow-ups, add-to-report, conversation PDF, company PDF.
5. Missing key, rate limit, network failure → clear error states; the decoder remains functional.

---

## 11. Deployment to Vercel

1. Push the repository to GitHub (ensure `.env.local` is not committed).
2. Import the project in Vercel. `vercel.json` sets the Vite framework, `npm run build`, output `dist`, rewrites non-API routes to `index.html`, and gives `api/*.ts` functions `maxDuration: 60`.
3. Add environment variables in **Project → Settings → Environment Variables**: `GROQ_API_KEY` and `TAVILY_API_KEY` (Production/Preview), optionally `GROQ_MODEL`, `AI_FEATURES`.
4. Deploy. The three serverless functions are `api/research.ts`, `api/company.ts` and `api/chat.ts`; shared server code lives in `server/` and is bundled by Vercel. No secrets exist in client code.
5. Verify: `/decoder` works with AI disabled; `/intelligence` runs research; `/api/chat` answers only from the selected company's evidence.

Vercel's Hobby plan allows up to 60 seconds per function; research uses two sequential Groq calls with 27–28s timeouts each to stay within that window. On plans with longer limits, timeouts in `server/research.ts` can be raised.

---

## 12. Project structure

```
api/                        Vercel serverless routes (research.ts, company.ts, chat.ts)
server/                     Server-only logic: groq.ts, tavily.ts, retrieval.ts, research.ts,
                            http.ts, vercel.ts, vite-plugin-api.ts, handlers/
src/
  components/               Brand, Layout, PageHeader, HeroIllustration
  pages/                    HomePage, DecoderPage, IntelligencePage, AboutPage, NotFoundPage
  features/
    decoder/                useDecoder hook, ResultCard, SummaryCards
    intelligence/           ResearchContext, SearchPanel, CompanyReport, Copilot, FinancialCharts
  lib/
    validation/             normalize, detect, cin, llpin, decode, format, index
    research/               api-client, company key helpers
    pdf/                    pdf-kit, bulk-decoder-pdf, company-report-pdf, copilot-pdf, download
  data/                     state-codes, industry-codes, company-codes
  types/                    corporate, research, chat
  hooks/                    useTheme
  tests/                    validation.test.ts (Vitest)
  index.css                 Tailwind v4 theme + Comic UI tokens + utilities
public/                     favicon.svg
```

---

## 13. Known limitations

- Format validation is not MCA registration verification; MCA master data is not fetched directly (captcha-protected portal).
- State/category tables cover published reference codes; rare or newly introduced codes are flagged as unrecognised rather than guessed.
- Industry codes follow the NIC version at incorporation; 5-digit descriptions are shown for a curated subset, otherwise the NIC division is shown.
- Company research quality depends on retrieved public sources; AI summaries, observations and interpretations are labelled as interpretation.
- Charts render only from numeric figures retrieved with a source; otherwise no chart is shown.
- Supplied documents support `.txt`, `.md`, `.csv`, `.json` text only (no PDF/Word parsing in the browser).
- Rate limiting is in-memory per serverless instance and is best-effort.
- Research does two sequential Groq calls; very slow upstream responses can time out (clear error + Retry shown).
- CINOVA is independent and not affiliated with the Ministry of Corporate Affairs.

---

## 14. Research sources

- **MCA — Master Data Services**: https://www.mca.gov.in/content/mca/global/en/mca/master-data.html
- **MCA — Find LLPIN**: https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/find-llpin.html
- **MCA — Company Master Info fields**: https://www.mca.gov.in/content/mca/global/en/mca/master-data/MDS/company-master-info.html
- **data.gov.in — Company Master Data**: https://data.gov.in/catalog/company-master-data
- **MCA Corporate Data Management — metadata (CIN structure, MCA21 master data)**: https://www.mcacdm.nic.in/docs/metadata.pdf
- **MoSPI — National Industrial Classification**: https://www.mospi.gov.in/nic-code-2
- **Limited Liability Partnership Rules, 2009 (LLPIN references)**: https://indiankanoon.org/doc/7180886
- **CIN format guides reviewed during research** (state codes, category codes, historical/newer codes, Infosys CIN example): learn.cspratik.com/state-codes-cin-format, incorpx.io/blog/cin-number-format-meaning-explained, ofinlegal.com/tools-calculators/cin-llpin-lookup, legaljini.com/tools/cin-search, cleartax.in/s/cin-corporate-identification-number, myhq.in/blog/virtual-office/cin-number, and others cited in code comments.
- **Groq API**: https://console.groq.com/docs/api-reference · structured outputs: https://console.groq.com/docs/structured-outputs · browser search: https://console.groq.com/docs/tool-use/built-in-tools/browser-search
- **Comic UI**: https://github.com/devbrock/comic-ui · https://comic-ui.brockbalducci.com/

---

Built with [Comic UI](https://github.com/devbrock/comic-ui). CINOVA — Decode. Discover. Understand.
