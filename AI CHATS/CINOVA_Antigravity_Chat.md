# CINOVA — Antigravity Conversation Export

Project: CINOVA
Exported: 2026-12-27T14:26:29.969Z

---

## User (2026-12-27T09:26:31Z)

HEY ONE PRONLAFTER RESEARCH WITH AI THERE ARE MANY PLACES THAT SAY NOT ENOUGH INFORMATION AT FIRST SEARCH THE COMANY NAMES USING CIN OR LUPIN AND THEN MAKE WESEARCH THE PLACEHOLDERS THEN SEND THE FINDINGS TO GROQ API TO ANALIZE THEN SHOW THE DATA DONT JUST REMAIL any place blank

### Assistant (2026-12-27T09:31:01Z)

All **47 tests** (39 existing validation tests + 8 new multi-stage research pipeline tests) and `tsc -b` passed. Waiting briefly for `vite build` to finish so I can share the complete summary.

### Assistant (2026-12-27T09:31:09Z)

I updated the AI research pipeline so it resolves the company name from a CIN/LLPIN first, runs targeted web searches for every report section, fills missing placeholder gaps, and then sends the balanced evidence to Groq for analysis — without leaving sections lazily blank or fabricating unverified facts.

> **Heads-up:** When I opened the workspace, [research.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/research.ts) had a corrupted uncommitted edit (1,800+ repeated `firstSentence` / `return sentence;` lines). I restored it from `HEAD` before applying these changes.

### What changed

1. **Multi-stage search & Groq analysis pipeline** — [research.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/research.ts)
   - **Stage 1 (Resolve identity first):** When you enter a CIN or LLPIN, `buildIdentityQuery()` searches specifically for the registered company/LLP name first (MCA, ZaubaCorp, Tofler, etc.). `extractCompanyIdentityFromResults()` pulls the name + CIN/LLPIN from snippets (ignoring false positives like `FY-2025` / `ISO-9001`), with a tiny fallback call on `openai/gpt-oss-20b` if the regex isn't confident.
   - **Stage 2 (Targeted placeholder searches):** Using the resolved company name + identifier, `buildTargetedQueries()` runs parallel searches covering all 5 report buckets: **identity/MCA/ROC/address/website**, **business/products/model**, **financials (revenue & profit)**, **directors & management**, and **history/filings/developments/risks**.
   - **Stage 2b (Gap-fill pass):** `findMissingPlaceholders()` checks which buckets still lack snippet signals and `buildGapFillQueries()` runs up to 2 focused follow-up searches within the Vercel 60s timeout budget.
   - **Stage 3 (Balanced Groq extraction):** `assembleSectionedEvidence()` deduplicates URLs, balances characters fairly across all 5 sections (capped at `10,800` chars to stay inside Groq's 8,000 TPM/model base-plan limit), includes structurally decoded CIN facts (`state`, `listingStatus`, `category`, incorporation year, NIC industry), and sends everything to Groq (`qwen/qwen3.8-27b`) to populate every section.
   - **No-search-key fallback:** When `TAVILY_API_KEY` is not set, `buildGroundedPrompt()` instructs Groq's built-in `browser_search` tool to follow the exact same **Step 1 (CIN/LLPIN → name) → Step 2 (targeted search for every section)** order inside a single turn.
   - **Fixed silent data drops:**
     - `cleanSourceIds()` now normalizes bracketed/lowercase IDs (`[s1]`, `" s1 "` → `"S1"`) instead of silently deleting cited financials, directors, history, filings, or risks.
     - `cleanStringOrNull()` / `cleanStringArray()` strip non-answer placeholders (`"Not found"`, `"N/A"`, `"Unknown"`, `"—"`, `"-"`) so structural fallbacks can fill them.
     - `mergeIdentity()` decodes any CIN/LLPIN discovered during search (even if you searched by company name) and fills `state`, `listingStatus`, `category`, `incorporationDate` (`"<year> (year from CIN)"` when exact date isn't published), and `industry` (NIC code/label fallback).

2. **Configurable search depth & snippet size** — [tavily.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/tavily.ts)
   - Removed the hardcoded 6-result / 800-char cap and added options for `maxResults` (up to 10), `chunksPerSource` (1–3), `maxContentChars` (up to 2,000), and `searchDepth`.

3. **Identity lookup endpoint** — [company.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/handlers/company.ts)
   - Now uses `buildIdentityQuery()`, `extractCompanyIdentityFromResults()`, and structural decoding of discovered CIN/LLPINs (including incorporation year and NIC industry fallbacks).

4. **Contextual report & PDF messages (no generic blanks, no fake data)** — [CompanyReport.tsx](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/src/features/intelligence/components/CompanyReport.tsx), [SearchPanel.tsx](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/src/features/intelligence/components/SearchPanel.tsx), [company-report-pdf.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/src/lib/pdf/company-report-pdf.ts)
   - Updated identity field fallbacks and section empty states to give entity-aware guidance (e.g., `Not applicable (LLP)` for CIN, `Not applicable (Company)` for LLPIN, `Check MCA master data` for registry-only fields, and notes when unlisted/private entities don't publish figures publicly) instead of repeating `"Not available"` everywhere.
   - Updated loading stage messages in `SearchPanel.tsx` to reflect the multi-stage pipeline while keeping provider names out of the UI.
   - Note: Financial numbers, directors, filings, and URLs are still **never invented** — fields only fill from decoded identifiers or retrieved/supplied sources.

5. **Unit tests** — [research.test.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/src/tests/research.test.ts)
   - Added 8 tests covering identity extraction (CIN & LLPIN, ignoring `FY-2025`/`ISO-9001`), Stage 1/2/gap-fill query planning, deduplication & balanced evidence assembly, source-ID normalization & placeholder stripping, and full `runWebResearch` orchestration with mocked search/Groq calls.

### Verification

- `npm.cmd test` — **47 passed** (`src/tests/research.test.ts`: 8, `src/tests/validation.test.ts`: 39)
- `npm.cmd run build` (`tsc -b && vite build`) — exited with code **0** (built in 8.58s)

### Note for best results
- To use the full parallel multi-query web search (Stage 1 + Stage 2 + gap-fill without sharing Groq's token budget), set `TAVILY_API_KEY` alongside `GROQ_API_KEY` in your local `.env.local` and Vercel environment variables. Without `TAVILY_API_KEY`, the app automatically uses the updated two-step Groq `browser_search` fallback prompt.

---

## User (2026-12-27T09:38:26Z)

https://github.com/suvadipmondal445-design/CINOVA push changes here

### Assistant (2026-12-27T09:38:43Z)

Pushed all changes to `https://github.com/suvadipmondal445-design/CINOVA` on branch `main`:

- **Commit:** `2889c8c` — *Add multi-stage CIN/LLPIN identity and placeholder web research pipeline*
- **Range:** `62416a6..2889c8c main -> main`
- **Files:** [research.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/research.ts), [tavily.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/tavily.ts), [company.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/handlers/company.ts), [CompanyReport.tsx](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/src/features/intelligence/components/CompanyReport.tsx), [SearchPanel.tsx](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/src/features/intelligence/components/SearchPanel.tsx), [company-report-pdf.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/src/lib/pdf/company-report-pdf.ts), and [research.test.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/src/tests/research.test.ts) (7 files changed, 1,122 insertions, 124 deletions).

---

## User (2026-12-27T10:09:42Z)

MY APP CAN NOT DECODE THE COMPANY FROM THE CIN NUMBER ANND ITS FRUSTAING CAN YOU FIX IT

### Assistant (2026-12-27T10:11:51Z)

All **49 tests** and `tsc -b` passed — waiting briefly for `vite build` to finish before sharing the summary.

### Assistant (2026-12-27T10:12:04Z)

Fixed the root causes that stopped your app from resolving the company name from a CIN (or LLPIN):

### What was broken & what I fixed

1. **The Decoder page never called `/api/company` at all** — [ResultCard.tsx](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/src/features/decoder/components/ResultCard.tsx), [DecoderPage.tsx](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/src/pages/DecoderPage.tsx)
   - `resolveCompanyIdentity()` existed in [api-client.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/src/lib/research/api-client.ts) but wasn't wired up anywhere in the UI. The Decoder only showed the 6 structural segments.
   - Now every valid CIN/LLPIN card has an **Identify company** button — and for small batches of **1–3 valid identifiers**, it **automatically looks up and displays the registered company name**, status badge, incorporation date, ROC, industry, official website, and clickable source links right inside the card.
   - Duplicate identifiers share a cached / in-flight lookup so `/api/company` is never called twice for the same ID, and if lookup fails the local 6-segment decode stays completely intact with a Retry button and MCA link.

2. **Company-name extraction missed ALL-CAPS and prefixed titles** — [research.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/research.ts)
   - `COMPANY_SUFFIX_RE` was case-sensitive (no `/i` flag), so it missed ALL-CAPS suffixes like `LIMITED`, `PRIVATE LIMITED`, and `LLP` used on MCA/ZaubaCorp/Tofler pages.
   - `cleanCandidateCompanyName()` previously wiped out names when `CIN ...` appeared *before* the company name (e.g. `CIN L85110KA1981PLC013115 - INFOSYS LIMITED`) or left prefixes like `ZaubaCorp - ` / `L17110MH1973PLC019786 - `.
   - Both are fixed, and Stage 1 now retries **unquoted** if a quoted CIN/LLPIN search returns zero results.

3. **Hardened `/api/company` identity resolution** — [company.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/handlers/company.ts)
   - `parseIdentitySummary()` now handles markdown bullets, numbered lists, and bold labels (`- **Name:** Infosys Limited`).
   - Added unquoted retry when a quoted CIN/LLPIN search returns 0 results.
   - Still returns web-search-resolved company names when `TAVILY_API_KEY` is configured even if the AI key is missing, rate-limited (429), or times out.
   - Returns `effectiveDecoded` so name lookups also include decoded CIN fields.

4. **Regression tests** — [research.test.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/src/tests/research.test.ts)
   - Added tests for ALL-CAPS / prefixed CIN titles (`CIN L85110KA1981PLC013115 - INFOSYS LIMITED`, `L17110MH1973PLC019786 - RELIANCE INDUSTRIES LIMITED`, `ZaubaCorp - Tata Consultancy Services Limited`), markdown bold Groq parsing, and Tavily fallback on Groq 429.

### Verification

- `npm.cmd test` — **49 passed** (`src/tests/research.test.ts`: 10, `src/tests/validation.test.ts`: 39)
- `npm.cmd run build` (`tsc -b && vite build`) — exited with code **0** (built in 9.71s)

> Let me know if you want me to commit and push these fixes to GitHub (`origin main`) too.

---

## User (2026-12-27T10:12:39Z)

PUSH

### Assistant (2026-12-27T10:12:49Z)

Pushed to `https://github.com/suvadipmondal445-design/CINOVA` on branch `main`:

- **Commit:** `3cfa884` — *Fix CIN company name resolution and add live lookup to Decoder cards*
- **Range:** `2889c8c..3cfa884 main -> main`
- **Files:** [research.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/research.ts), [company.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/handlers/company.ts), [ResultCard.tsx](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/src/features/decoder/components/ResultCard.tsx), [DecoderPage.tsx](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/src/pages/DecoderPage.tsx), and [research.test.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/src/tests/research.test.ts) (5 files changed, 479 insertions, 50 deletions).

---

## User (2026-12-27T10:17:08Z)

TELL ME WHT BETTER I CAN I DO TO MAKE THE SERACH ENGINE MORE ACCURATE

### Assistant (2026-12-27T10:17:08Z)

Here are the highest-impact improvements you can make to **CINOVA's** search accuracy, ranked from biggest win to more advanced upgrades:

### 1. Add an authoritative registry source first (`data.gov.in` MCA Master Data)
Right now, Stage 1 guesses the company name from general web snippets via [research.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/research.ts).
- **What to do:** Plug in the official **data.gov.in Company Master Data** dataset (API or synced lookup index/DB) as **Step 0**.
- **Why it helps:** For a CIN, it returns the **exact registered name, ROC, incorporation date, company status, category, paid-up/authorized capital, and registered address** with ~100% accuracy and zero hallucination risk — then web search only has to fetch business overview, financials, directors, news, and risks.

### 2. Use domain-targeted searches in Tavily (`include_domains` + `search_depth: "advanced"`)
Right now, [tavily.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/tavily.ts) uses `search_depth: "basic"` and searches the whole open web for every bucket.
- **What to do:**
  - Support `includeDomains` / `excludeDomains` in `searchWeb()` so each bucket targets the best sites:
    - **Identity / ROC / Directors:** `zaubacorp.com`, `tofler.in`, `instafinancials.com`, `cleartax.in`, `indiafilings.com`, `mca.gov.in`, `thecompanycheck.com`
    - **Financials (listed):** `screener.in`, `bseindia.com`, `nseindia.com`, `moneycontrol.com`, `trendlyne.com`, `tickertape.in`
    - **News / Developments / Risks:** `economictimes.indiatimes.com`, `business-standard.com`, `livemint.com`, `cnbctv18.com`, `financialexpress.com`, `thehindubusinessline.com`
  - Exclude spammy aggregator/SEO mirror domains with `excludeDomains`.
  - Use `search_depth: "advanced"` specifically for **Stage 1 (identity)** and **Financials** (keeps credit usage low while massively improving snippet precision).

### 3. Add entity disambiguation & snippet filtering before Groq sees them
Many Indian companies share similar names (e.g., *Apex Technologies Pvt Ltd* vs *Apex Tech India Ltd*). Right now `assembleSectionedEvidence()` in [research.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/research.ts) deduplicates URLs, **not** wrong companies.
- **What to do:** Score and filter every retrieved snippet before packing it into the `10,800`-char brief:
  - Strong boost if the snippet/URL contains the exact **CIN/LLPIN**.
  - Strong boost if it matches the exact **state / city / incorporation year** decoded from the CIN.
  - Penalize or drop snippets that contain a **different** valid CIN (wrong namesake company!).
  - Deduplicate near-identical snippets copied across multiple registry sites so you don't waste Groq's token budget on repeats.

### 4. Normalize legal name variants & strip suffixes during search
- **What to do:** For Stage 2 searches, search using the core brand name (e.g., `"Acme Infra"` instead of strictly `"Acme Infra Solutions Private Limited"`) for **news / products / business model**, while keeping the **full legal name + CIN** for **MCA / financials / directors**.
- **Why it helps:** News articles and company websites almost never write `"Private Limited"` in full, so quoted legal names miss real articles, acquisitions, and product pages.

### 5. Use Tavily Extract (or fetch) on the top 1–2 authoritative URLs
Search snippets often cut off financial tables right before the `Revenue` / `Profit` numbers or director lists.
- **What to do:** After Stage 1 finds a high-value URL (e.g., the company's exact `tofler.in` / `zaubacorp.com` / `screener.in` / official `about` page), call Tavily's `/extract` endpoint (or extract just the relevant table text) for **1–2 URLs only**, keeping the result tightly trimmed inside Groq's token budget.
- **Why it helps:** Gives Groq complete structured tables (FY2021–FY2025 revenue, PAT, director names with DIN/dates, exact registered address) instead of broken sentence fragments.

### 6. Cache resolved identities & recent reports
- **What to do:** Add a short-lived server cache (e.g. Upstash Redis / Vercel KV) keyed by normalized CIN/LLPIN:
  - Identity (`CIN → name, ROC, status, incorporation date`): cache **7–30 days** (rarely changes).
  - Full research report: cache **24 hours** (with a "Force refresh" button).
- **Why it helps:** Faster responses, fewer Tavily credits spent, and far fewer Groq `429` rate limits.

### 7. Verify extracted numbers & dates against raw snippets
- **What to do:** Right after `sanitizeExtraction()` in [research.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/research.ts), run a lightweight deterministic check:
  - Verify each extracted **director name** and **numeric financial value** actually appears in the cited `[S#]` snippet text.
  - Flag **standalone vs consolidated** mismatches so FY2024 standalone isn't charted next to FY2025 consolidated.
  - Normalize units (`lakh`, `million`, `billion`, `crore`) with a single helper before rendering charts.

### 8. Add a small test benchmark of real CINs & LLPINs
- Pick **15–20 real test cases** mixing:
  - Large listed (`PLC`), mid-size unlisted (`PLC`/`PTC`), tiny recent private company (2024–2026), Section 8 (`NPL`), OPC, foreign subsidiary (`FTC`), and LLPs.
- Track **% of fields accurately filled** (name, ROC, status, incorporation date, address, financials, directors, website) after every search change so you know objectively whether accuracy improved.

---

**Best quick win to build next (zero new paid services):**
1. Domain-targeted Tavily buckets (`includeDomains` + `search_depth: "advanced"` for identity/financials)
2. Entity/CIN-mismatch snippet scoring & near-duplicate removal before sending to Groq
3. Using core brand name for news/products + full legal name for MCA/registry

If you want, I can implement those 3 right now in `server/tavily.ts` and `server/research.ts`.

---

## User (2026-12-27T10:18:27Z)

DO WHAT YOU LIKE TO MAKE THE APP MORE ACCURATE AND FAIL LESS

### Assistant (2026-12-27T10:20:33Z)

All **53 tests** and `tsc -b` passed — waiting briefly for `vite build` to finish before sharing the summary.

### Assistant (2026-12-27T10:20:43Z)

Implemented the full accuracy and reliability upgrades across the search, extraction, caching, and API layers:

### What was added

1. **Domain-targeted search, retries & deep page extraction** — [tavily.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/tavily.ts)
   - Added `includeDomains` and `excludeDomains` support to `searchWeb()` plus 1 automatic retry on transient network/5xx errors.
   - Added best-effort `extractWebPages()` (calls Tavily `/extract`, non-fatal, short timeout) to pull full table text from up to 2 matched authoritative URLs (`screener.in`, `tofler.in`, `zaubacorp.com`, `instafinancials.com`) when financial or director snippets are thin.

2. **Transient retry resilience for Groq** — [groq.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/groq.ts)
   - `callGroq()` now retries once on transient network/5xx errors and ultra-short 429 rate limits (`Retry-After <= 3s`) before surfacing an error.

3. **Entity disambiguation, core brand queries & numeric fact verification** — [research.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/research.ts)
   - **Domain presets:** Added `REGISTRY_DOMAINS`, `FINANCIAL_DOMAINS`, and `NEWS_DOMAINS`. Stage 1 CIN/LLPIN lookup now targets `REGISTRY_DOMAINS` with `searchDepth: "advanced"` (falling back to open-web unquoted search if empty).
   - **Core brand queries:** `extractCoreBrandName()` strips trailing Indian legal suffixes (`Private Limited`, `Limited`, `LLP`, etc.) so **business**, **financials**, and **news** searches match real articles and sites, while **identity** and **directors** keep the full legal name + CIN/LLPIN.
   - **Namesake filtering & deduplication:** `scoreAndFilterResults()` boosts exact CIN/LLPIN, state, year, and authoritative-domain matches; **drops snippets containing a different valid CIN**; and removes near-duplicate mirror snippets before packing the evidence brief.
   - **Stage 2c deep extract:** When `financials` or `directors` still look thin after Stage 2b, fetches up to 2 top authoritative matched pages cleanly within the timeout budget.
   - **Post-extraction fact verifier:** `verifyExtractedFacts()` checks extracted financial numbers against the raw evidence brief (normalizing Indian/US commas like `1,62,990` vs `162990`) and removes any unverified/hallucinated rows while recording it transparently in `limitations`.

4. **Bounded in-memory TTL cache** — [cache.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/cache.ts), [company.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/handlers/company.ts), [research.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/handlers/research.ts)
   - Caches resolved `/api/company` identities for **6 hours** (only when a company name was found) and full web `/api/research` reports for **1 hour** (only when sources + name exist and no user docs were supplied). Passing `forceRefresh: true` bypasses the cache.
   - Also applies `REGISTRY_DOMAINS`, `searchDepth: "advanced"`, and `scoreAndFilterResults()` inside `/api/company`.

5. **Unit tests** — [research.test.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/src/tests/research.test.ts)
   - Added 4 new tests covering core brand extraction & domain-targeted plans, wrong-CIN namesake rejection & near-duplicate removal, financial number verification across comma formats, and `TtlCache` expiry/LRU eviction.

### Verification

- `npm.cmd test` — **53 passed** (`src/tests/research.test.ts`: 14, `src/tests/validation.test.ts`: 39)
- `npm.cmd run build` (`tsc -b && vite build`) — exited with code **0** (built in 7.66s)

> Let me know when you'd like me to commit and push these changes to `origin main`.

---

## User (2026-12-27T11:04:29Z)

PUSH

### Assistant (2026-12-27T11:04:38Z)

Pushed to `https://github.com/suvadipmondal445-design/CINOVA` on branch `main`:

- **Commit:** `1c31934` — *Add domain-targeted search, disambiguation, fact verification, retries, and TTL caching*
- **Range:** `3cfa884..1c31934 main -> main`
- **Files:** [cache.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/cache.ts), [groq.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/groq.ts), [tavily.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/tavily.ts), [research.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/research.ts), [company.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/handlers/company.ts), [research.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/handlers/research.ts), and [research.test.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/src/tests/research.test.ts) (7 files changed, 662 insertions, 58 deletions).

---

## User (2026-12-27T13:01:23Z)

all env variables i need

### Assistant (2026-12-27T13:01:32Z)

Here are all **4 environment variables** CINOVA uses (all server-side only — no `VITE_*` variables needed):

| Variable | Required? | Purpose | Default |
|---|---|---|---|
| `GROQ_API_KEY` | **Yes** (for AI research & Copilot) | Groq API key from https://console.groq.com/keys | None |
| `TAVILY_API_KEY` | **Strongly recommended** | Enables multi-stage web search, domain targeting (`zaubacorp.com`, `tofler.in`, `screener.in`, news), deep page extraction, and keeps Groq inside token limits. Without it, CINOVA falls back to Groq's single-turn `browser_search`. Get one at https://app.tavily.com/ | None |
| `GROQ_MODEL` | Optional | Overrides the default Groq models for all steps (must support Structured Outputs & `browser_search` if used without Tavily) | `openai/gpt-oss-20b` (chat, identity, browser search) & `qwen/qwen3.8-27b` (report extraction) |
| `AI_FEATURES` | Optional | Set to `off` / `false` / `0` to disable all AI features while keeping the local CIN/LLPIN decoder working | `on` |

### Copy-paste template (`.env.local` and Vercel → Settings → Environment Variables)

```env
GROQ_API_KEY=gsk_your_key_here
TAVILY_API_KEY=tvly-your_key_here
# Optional:
# GROQ_MODEL=
AI_FEATURES=on
```

> Never commit `.env.local` to Git. On Vercel, add them under **Project → Settings → Environment Variables**, then redeploy.

---

## User (2026-12-27T13:09:56Z)

tell me how  everything working in simple terms

### Assistant (2026-12-27T13:09:56Z)

Here’s how **CINOVA** works in simple terms — from the moment a user types something to the final report:

### What CINOVA does (1 sentence)
It takes an Indian company’s **CIN**, **LLPIN**, or **name**, checks its official format instantly, searches trusted public sources to find real facts about the company, and turns everything into a clean, source-cited report (plus an AI Q&A assistant and downloadable PDF).

---

### The 2 main parts of the app

#### 1. The CIN & LLPIN Decoder (fast, works even without AI)
- Every Indian company has a 21-character **CIN** (like `L85110KA1981PLC013115`), and LLPs have an **LLPIN** (like `AAA-1234`).
- The app breaks the code apart right in the browser to show:
  - Listed or unlisted
  - Industry code (NIC)
  - State / ROC jurisdiction
  - Year incorporated
  - Company type (Private, Public, OPC, Section 8, etc.)
  - Registration number
- You can paste hundreds or thousands at once, catch typos/duplicates, and export CSV/PDF.
- For valid IDs, it also looks up the **real registered company name** and status from public sources right on the card (automatically for 1–3 IDs, or via an **Identify company** button for bigger batches).

#### 2. Company Intelligence (AI research pipeline)
Instead of sending a raw code to an AI and hoping it doesn't make things up, the backend runs a **5-step pipeline**:

1. **Resolve the company name first**
   If you enter a CIN/LLPIN, it first searches Indian company registries (`zaubacorp.com`, `tofler.in`, `mca.gov.in`, etc.) to find the exact registered company name. If you enter a name, it finds the CIN/LLPIN and decodes it.
2. **Search each topic separately (in parallel)**
   It runs targeted web searches for every section of the report at the same time:
   - Registry info (ROC, incorporation date, status, address)
   - Business & products (using the shorter brand name so it catches real websites & news)
   - Financials (targeting `screener.in`, BSE/NSE, `moneycontrol.com`, etc.)
   - Directors & management
   - History, filings & risks (financial news sites)
   If any section comes back thin, it runs a quick follow-up search and even extracts text from the top 1–2 authoritative pages.
3. **Clean out wrong matches & duplicates**
   Many Indian companies have similar names. It drops snippets that carry a *different* CIN, removes copied mirror text, and balances the remaining text so every section gets room in the AI prompt.
4. **Analyze with AI using strict rules**
   It sends only those collected snippets to the Groq API with a strict JSON schema. The AI fills every supported section and must attach a real source ID (`[S1]`, `[S2]`, etc.) to every factual item — it isn't allowed to guess from memory.
5. **Double-check numbers & cache**
   Before showing the report, code checks that every financial number actually appears in the retrieved snippets (dropping anything unverified). Good results are cached in memory briefly so repeat lookups are fast and stay under API rate limits.

#### 3. Extras on top of the report
- **CINOVA Copilot:** A Q&A chat scoped *only* to that company's retrieved evidence (uses lightweight keyword/BM25 retrieval so answers stay grounded and cited).
- **PDF & CSV exports:** Generates complete downloadable reports right in the browser.
- **Safety:** API keys (`GROQ_API_KEY`, `TAVILY_API_KEY`) stay strictly on the server inside `/api/*` routes — the browser never sees them.

---

### How to explain it simply to a recruiter (30-second version)
> "I built **CINOVA**, a full-stack Indian corporate intelligence app in React, TypeScript, and Vercel serverless functions. The core decoder parses and validates CIN/LLPINs client-side in batches, and for deeper research I engineered a multi-stage RAG-style pipeline: it resolves a CIN to the registered company name first, runs parallel domain-targeted web searches across registry, financial, and news sites, filters out namesake companies and duplicates, extracts structured JSON via Groq under strict citation rules, and runs a deterministic check to drop any unverified financial numbers. Users can also chat with a source-grounded Copilot and export PDF reports."

Good luck with your internship conversation!

---

## User (2026-12-27T13:24:05Z)

how the api pipelink works

### Assistant (2026-12-27T13:24:05Z)

Here is how the **CINOVA API pipeline** works from browser request to final response.

---

### High-level architecture

```mermaid
flowchart LR
    UI["React Frontend<br/>(Browser)"] -->|"POST /api/company<br/>POST /api/research<br/>POST /api/chat"| API["Vercel Serverless Functions<br/>(api/*.ts -> server/handlers/*)"]
    API --> CACHE["In-Memory TTL Cache<br/>(server/cache.ts)"]
    API --> TAVILY["Tavily Web Search<br/>& Extract (server/tavily.ts)"]
    API --> GROQ["Groq LLM API<br/>(server/groq.ts)"]
    API --> VERIFY["Sanitize + Verify Facts<br/>(server/research.ts)"]
    VERIFY --> UI
```

- All API keys (`GROQ_API_KEY`, `TAVILY_API_KEY`) live **only on the server** — the browser never calls Tavily or Groq directly.
- Locally, Vite serves the exact same handlers through [vite-plugin-api.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/vite-plugin-api.ts). In production, Vercel runs [api/company.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/api/company.ts), [api/research.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/api/research.ts), and [api/chat.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/api/chat.ts).

---

### The 3 API Endpoints

#### 1. `POST /api/company` — Fast identity lookup (used by Decoder cards)
Handler: [company.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/handlers/company.ts) · Rate limit: **20 req/min per IP**

1. **Validate & decode locally** — parses CIN/LLPIN structure immediately (`state`, `listingStatus`, `category`, year, NIC code).
2. **Cache check** — checks `identityCache` (6-hour TTL) unless `forceRefresh: true`.
3. **Stage 1 search (Tavily)** — searches Indian registry domains (`zaubacorp.com`, `tofler.in`, `mca.gov.in`, etc.) with `searchDepth: "advanced"`. Retries unquoted on the open web if 0 results come back.
4. **Extract & filter** — pulls company name + CIN/LLPIN from titles/snippets (case-insensitive, handles ALL-CAPS & prefixed titles) and filters out wrong-CIN namesakes.
5. **AI formatting (Groq `openai/gpt-oss-20b`)** — turns snippets into clean fields (`Name`, `ROC`, `Incorporation date`, `Status`, `Website`, `Industry`). If Groq is missing or rate-limited (429), it still returns the Tavily-resolved identity instead of failing.
6. **Cache & return** — caches successful matches (when a name was found) and returns JSON with `identity`, `decoded`, `sources`, and official MCA links.

---

#### 2. `POST /api/research` — Full multi-stage company report
Handler: [research.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/handlers/research.ts) · Pipeline: [research.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/research.ts) · Rate limit: **12 req/min per IP**

1. **Input check & cache** — accepts `query`, `mode` (`"web"` or `"supplied"`), and optional pasted text/documents. Checks `webReportCache` (1-hour TTL) for web-only queries without user documents. If no AI key is configured, returns a transparent local fallback report.
2. **Stage 1: Resolve company identity first** — if the user typed a CIN/LLPIN, searches `REGISTRY_DOMAINS` (`advanced`) first to get the exact legal name (with unquoted open-web fallback + a tiny `openai/gpt-oss-20b` fallback if regex isn't confident). If they typed a name, it finds and decodes the CIN/LLPIN.
3. **Stage 2: Parallel targeted searches** — runs 5 section queries in parallel via `Promise.allSettled`:
   - **Identity / MCA** (legal name + ID, `REGISTRY_DOMAINS`, `advanced`)
   - **Business & Products** (core brand name, open web)
   - **Financials** (core brand name, `FINANCIAL_DOMAINS`, `advanced`)
   - **Directors** (legal name + ID, `REGISTRY_DOMAINS`)
   - **History / Filings / Risks** (core brand name, `NEWS_DOMAINS`)
4. **Stage 2b & 2c: Gap-fill & deep extract** — checks which sections still lack snippet signals; runs up to 2 targeted follow-up searches, then (if financials/directors are still thin) best-effort calls Tavily `/extract` on the top 1–2 authoritative URLs (`screener.in`, `tofler.in`, `zaubacorp.com`, `instafinancials.com`).
5. **Disambiguate & balance evidence** — `scoreAndFilterResults()` drops conflicting-CIN namesakes and near-duplicate mirrors. `assembleSectionedEvidence()` packs snippets into a balanced brief capped at **10,800 chars** (max 18 sources) so every section gets room and Groq stays under its 8,000 TPM/model base-plan limit.
6. **Stage 3: Groq structured extraction** — calls `qwen/qwen3.8-27b` (separate rate-limit bucket from `openai/gpt-oss-20b`) with strict JSON Schema (`additionalProperties: false`).
   - *No Tavily fallback:* If `TAVILY_API_KEY` isn't set, Stage 1–2 runs inside one Groq `browser_search` call on `openai/gpt-oss-20b`, then feeds into the same Stage 3 extraction.
7. **Sanitize & verify** —
   - `sanitizeExtraction()` normalizes source IDs (`[s1]` → `S1`), strips non-answers (`"Not found"`, `"N/A"`), and drops unsourced items.
   - `verifyExtractedFacts()` checks that every extracted financial number actually appears in the raw evidence brief (ignoring comma differences like `1,62,990` vs `162990`), dropping anything unverified.
   - `mergeIdentity()` backfills structural CIN facts (`state`, `listingStatus`, `category`, incorporation year, NIC industry) when exact text wasn't published.
8. **Build RAG chunks, cache & return** — splits the report + evidence into `evidenceChunks` (for Copilot), caches good web reports, and returns JSON.

---

#### 3. `POST /api/chat` — Source-grounded Copilot Q&A
Handler: [chat.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/handlers/chat.ts) · Retrieval: [retrieval.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/retrieval.ts) · Rate limit: **30 req/min per IP**

1. Receives the user's `question`, recent `history`, and that company's `evidenceChunks`.
2. **BM25 lexical retrieval** — scores and picks only the top **6 most relevant chunks** (falls back to profile/overview chunks for broad questions).
3. **Groq answer (`openai/gpt-oss-20b`)** — sends only those chunks with strict instructions to cite `[S#]`, separate facts from interpretation, and refuse to guess if unsupported.

---

### Built-in reliability safeguards
- **Separate Groq model buckets:** `openai/gpt-oss-20b` handles chat/identity/browser search while `qwen/qwen3.8-27b` handles structured extraction so they don't eat each other's 8,000 TPM budget.
- **Time budget:** Entire `/api/research` run stays safely under Vercel's **60s `maxDuration`** ([vercel.json](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/vercel.json)) with progressive deadline checks.
- **Retries & graceful degradation:** Both [groq.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/groq.ts) and [tavily.ts](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/server/tavily.ts) retry once on transient network/5xx errors; `/api/company` still returns Tavily results if Groq fails; per-IP in-memory rate limiting protects all 3 routes.

---

## User (2026-12-27T13:33:44Z)

/export

### Assistant (2026-12-27T13:33:44Z)

`/export` isn't a built-in command I can run automatically. What would you like me to export?

For example, I can save a file in your workspace (or as an artifact) with:
1. **A recruiter-ready project summary & API pipeline cheat sheet** (Markdown) for your internship prep
2. **A changelog / summary of all fixes we pushed** (`2889c8c`, `3cfa884`, `1c31934`)
3. **A full copy of this conversation's Q&A**

Let me know which one you want (and whether you prefer a `.md` file or another format).

---

## User (2026-12-27T13:34:08Z)

3

### Assistant (2026-12-27T13:34:22Z)

Exported the full conversation Q&A (**26 messages**, ~36 KB) to:

[CINOVA_conversation_export.md](file:///c:/Users/suvad/OneDrive/Apps/CINOVA/CINOVA_conversation_export.md)

It pulls directly from the conversation log (so nothing is truncated or summarized). Note that this file is currently untracked in Git — keep it locally for reference, move it elsewhere, or delete it before your next commit if you don't want it in the repo.

---

## User (2026-12-27T14:25:56Z)

[Pasted Freebuff export — see Building_Cinova_Corporate_Identity_Platform.md]

MAKE IT A MD FILE AND PUSH THESE TWO FILES IN GITHUB IN THE MAIN IN A FOLDER NAMED AI CHATS
