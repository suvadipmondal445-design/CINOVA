import { describe, expect, it, vi, beforeEach } from "vitest";
import type { WebSearchResult } from "../../server/tavily";
import {
  assembleSectionedEvidence,
  buildGapFillQueries,
  buildIdentityQuery,
  buildTargetedQueries,
  decodeIfIdentifier,
  extractCompanyIdentityFromResults,
  extractCoreBrandName,
  findMissingPlaceholders,
  sanitizeExtraction,
  scoreAndFilterResults,
  verifyExtractedFacts,
  runWebResearch,
} from "../../server/research";
import { TtlCache } from "../../server/cache";
import * as tavily from "../../server/tavily";
import * as groq from "../../server/groq";
import { companyHandler } from "../../server/handlers/company";

vi.mock("../../server/tavily", async () => {
  const actual = await vi.importActual<typeof import("../../server/tavily")>("../../server/tavily");
  return {
    ...actual,
    isWebSearchConfigured: vi.fn(),
    searchWeb: vi.fn(),
    extractWebPages: vi.fn(async () => []),
    researchCompanyWithTavily: vi.fn(async () => null),
  };
});

vi.mock("../../server/groq", async () => {
  const actual = await vi.importActual<typeof import("../../server/groq")>("../../server/groq");
  return {
    ...actual,
    callGroq: vi.fn(),
    getAiConfig: vi.fn(() => ({
      available: true,
      reason: null,
      apiKey: "test-key",
      models: ["openai/gpt-oss-20b"],
      defaultModel: "openai/gpt-oss-20b",
    })),
  };
});

describe("extractCompanyIdentityFromResults", () => {
  it("extracts registered company name and CIN from registry snippets", () => {
    const results: WebSearchResult[] = [
      {
        title: "INFOSYS LIMITED - Company Details, CIN & Directors | ZaubaCorp",
        url: "https://www.zaubacorp.com/company/INFOSYS-LIMITED/L85110KA1981PLC013115",
        content: "Infosys Limited is a listed public company with CIN L85110KA1981PLC013115 incorporated in 1981.",
        publishedDate: null,
      },
      {
        title: "Infosys Limited Overview | Tofler",
        url: "https://www.tofler.in/infosys-limited/company/L85110KA1981PLC013115",
        content: "Infosys Limited registered office is in Bengaluru, Karnataka.",
        publishedDate: null,
      },
    ];

    const identity = extractCompanyIdentityFromResults(results, "L85110KA1981PLC013115");
    expect(identity.name).toMatch(/Infosys Limited/i);
    expect(identity.cin).toBe("L85110KA1981PLC013115");
  });

  it("extracts LLP name and LLPIN while ignoring non-LLPIN codes like FY-2025", () => {
    const results: WebSearchResult[] = [
      {
        title: "ACME CONSULTING LLP - LLPIN AAA-1234 | Tofler",
        url: "https://www.tofler.in/acme-consulting-llp/llp/AAA-1234",
        content: "Acme Consulting LLP (LLPIN: AAA-1234) filed accounts for FY-2025 and follows ISO-9001.",
        publishedDate: null,
      },
    ];

    const identity = extractCompanyIdentityFromResults(results, "AAA-1234");
    expect(identity.name).toMatch(/Acme Consulting LLP/i);
    expect(identity.llpin).toBe("AAA-1234");
  });

  it("strips leading CIN, LLPIN, and registry prefixes from company names", () => {
    const cases: WebSearchResult[][] = [
      [
        {
          title: "CIN L85110KA1981PLC013115 - INFOSYS LIMITED",
          url: "https://www.zaubacorp.com/company/INFOSYS-LIMITED/L85110KA1981PLC013115",
          content: "Details for CIN L85110KA1981PLC013115.",
          publishedDate: null,
        },
      ],
      [
        {
          title: "L17110MH1973PLC019786 - RELIANCE INDUSTRIES LIMITED",
          url: "https://www.tofler.in/reliance-industries-limited/company/L17110MH1973PLC019786",
          content: "Registered in Maharashtra.",
          publishedDate: null,
        },
      ],
      [
        {
          title: "ZaubaCorp - Tata Consultancy Services Limited",
          url: "https://www.zaubacorp.com/company/TCS/L22210MH1995PLC084781",
          content: "TCS CIN L22210MH1995PLC084781.",
          publishedDate: null,
        },
      ],
    ];

    expect(extractCompanyIdentityFromResults(cases[0], "L85110KA1981PLC013115").name).toBe("INFOSYS LIMITED");
    expect(extractCompanyIdentityFromResults(cases[1], "L17110MH1973PLC019786").name).toBe("RELIANCE INDUSTRIES LIMITED");
    expect(extractCompanyIdentityFromResults(cases[2], "L22210MH1995PLC084781").name).toBe("Tata Consultancy Services Limited");
  });
});

describe("multi-stage query planning", () => {
  it("prioritizes CIN/LLPIN lookup in Stage 1 identity query", () => {
    const decoded = decodeIfIdentifier("L85110KA1981PLC013115");
    const q = buildIdentityQuery("L85110KA1981PLC013115", decoded);
    expect(q).toContain("L85110KA1981PLC013115");
    expect(q).toMatch(/company name|MCA/i);
  });

  it("generates targeted placeholder queries for all five report buckets", () => {
    const plans = buildTargetedQueries("Infosys Limited", "L85110KA1981PLC013115");
    expect(plans.map((p) => p.bucket)).toEqual(["identity", "business", "financials", "directors", "history"]);
    expect(plans.every((p) => p.query.includes("Infosys"))).toBe(true);
    expect(plans.find((p) => p.bucket === "identity")?.query).toContain("Infosys Limited");
    expect(plans.find((p) => p.bucket === "directors")?.query).toContain("Infosys Limited");
    expect(plans.find((p) => p.bucket === "financials")?.query).toMatch(/revenue|profit/i);
  });

  it("detects missing placeholders and builds focused gap-fill queries", () => {
    const sparseResults: WebSearchResult[] = [
      {
        title: "Example Pvt Ltd",
        url: "https://example.com/company",
        content: "Incorporated on 12 Jan 2020, ROC Mumbai, Active company status.",
        publishedDate: null,
      },
    ];
    const missing = findMissingPlaceholders(sparseResults);
    expect(missing).toContain("financials");
    expect(missing).toContain("directors");
    expect(missing).toContain("business");

    const gapPlans = buildGapFillQueries("Example Pvt Ltd", "U62011MH2020PTC123456", missing);
    expect(gapPlans.length).toBeGreaterThan(0);
    expect(gapPlans.length).toBeLessThanOrEqual(2);
    expect(gapPlans[0].query).toContain("Example Pvt Ltd");
  });
});

describe("assembleSectionedEvidence", () => {
  it("deduplicates URLs and keeps evidence balanced under the char cap", () => {
    const longText = "Revenue INR 500 crore in FY2025. ".repeat(80);
    const { brief, sources } = assembleSectionedEvidence(
      [
        {
          bucket: "identity",
          results: [
            { title: "MCA Page", url: "https://www.zaubacorp.com/a", content: "Incorporated 2015 ROC Bengaluru Active.", publishedDate: null },
          ],
        },
        {
          bucket: "financials",
          results: [
            { title: "MCA Page", url: "https://www.zaubacorp.com/a#dup", content: "duplicate", publishedDate: null },
            { title: "Annual Report", url: "https://example.com/ar2025", content: longText, publishedDate: "2025-05-01" },
          ],
        },
        {
          bucket: "directors",
          results: [
            { title: "Board", url: "https://example.com/board", content: "CEO Jane Doe and Managing Director John Roe.", publishedDate: null },
          ],
        },
      ],
      1200,
    );

    expect(brief.length).toBeLessThanOrEqual(1200);
    expect(sources.map((s) => s.url)).toContain("https://www.zaubacorp.com/a");
    expect(sources.map((s) => s.url)).toContain("https://example.com/ar2025");
    expect(sources.map((s) => s.url)).toContain("https://example.com/board");
    expect(brief).toContain("IDENTITY");
    expect(brief).toContain("FINANCIALS");
    expect(brief).toContain("DIRECTORS");
  });
});

describe("sanitizeExtraction", () => {
  it("normalizes bracketed/lowercase sourceIds and strips placeholder non-answers", () => {
    const sources = [
      { id: "S1", title: "Source 1", url: "https://example.com/1", publisher: "example.com", date: null, kind: "other" as const, accessedAt: "2026-12-27", origin: "web" as const },
    ];
    const sanitized = sanitizeExtraction(
      {
        identity: {
          name: "Example Limited",
          cin: "Not found",
          llpin: "N/A",
          incorporationDate: "Unknown",
          listingStatus: "Listed",
          state: "Maharashtra",
          category: "Company limited by shares",
          roc: "—",
          companyStatus: "Active",
          registeredAddress: "-",
          website: "example.com",
          industry: "IT Services",
        },
        overview: "Example Limited builds software.",
        whatItDoes: "Provides IT consulting.",
        businessActivities: ["Software development", "N/A"],
        productsAndServices: ["Cloud platform"],
        industry: "IT Services",
        businessModel: "B2B enterprise services",
        history: [{ period: "2024", title: "Expanded", description: "Opened Pune office.", sourceIds: ["[s1]"] }],
        financials: {
          summary: "Revenue grew.",
          dataNote: "",
          years: [{ period: "FY2025", revenue: "INR 100 crore", profit: "INR 12 crore", basis: "standalone", note: "", sourceIds: [" s1 "] }],
          series: [],
        },
        directors: [{ name: "Asha Rao", role: "Managing Director", period: "Since 2020", sourceIds: ["[S1]"] }],
        filings: [],
        developments: [],
        risks: [],
        observations: ["Steady revenue growth in FY2025."],
      },
      sources,
    );

    expect(sanitized.identity.cin).toBeNull();
    expect(sanitized.identity.llpin).toBeNull();
    expect(sanitized.identity.incorporationDate).toBeNull();
    expect(sanitized.identity.roc).toBeNull();
    expect(sanitized.identity.registeredAddress).toBeNull();
    expect(sanitized.identity.website).toBe("https://example.com/");
    expect(sanitized.businessActivities).toEqual(["Software development"]);
    expect(sanitized.history).toHaveLength(1);
    expect(sanitized.history[0].sourceIds).toEqual(["S1"]);
    expect(sanitized.financials.years).toHaveLength(1);
    expect(sanitized.directors).toHaveLength(1);
    expect(sanitized.droppedUnsourcedItems).toBe(0);
  });
});

describe("runWebResearch multi-stage orchestration", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("resolves company name from CIN first, runs targeted searches, and sends findings to Groq", async () => {
    vi.mocked(tavily.isWebSearchConfigured).mockReturnValue(true);
    const searchMock = vi.mocked(tavily.searchWeb);
    searchMock.mockImplementation(async (query) => {
      if (query.includes("company name MCA")) {
        return [
          {
            title: "INFOSYS LIMITED - Company Details | ZaubaCorp",
            url: "https://www.zaubacorp.com/company/INFOSYS-LIMITED/L85110KA1981PLC013115",
            content: "Infosys Limited (CIN L85110KA1981PLC013115) incorporated on 2 July 1981, ROC Bangalore, Active.",
            publishedDate: null,
          },
        ];
      }
      if (query.includes("revenue net profit")) {
        return [
          {
            title: "Infosys Annual Report FY2025",
            url: "https://www.infosys.com/annual-report-2025",
            content: "Consolidated revenue was INR 1,62,990 crore and net profit was INR 26,713 crore in FY2025.",
            publishedDate: "2025-05-01",
          },
        ];
      }
      if (query.includes("directors board")) {
        return [
          {
            title: "Infosys Board of Directors",
            url: "https://www.infosys.com/about/management-profiles.html",
            content: "Salil Parekh is the Chief Executive Officer and Managing Director.",
            publishedDate: null,
          },
        ];
      }
      return [
        {
          title: "Infosys Overview",
          url: "https://www.infosys.com/about.html",
          content: "Infosys provides digital services, consulting, cloud platforms, and expanded via acquisition in 2024.",
          publishedDate: null,
        },
      ];
    });

    vi.mocked(groq.callGroq).mockResolvedValue({
      text: JSON.stringify({
        identity: {
          name: "Infosys Limited",
          cin: "L85110KA1981PLC013115",
          llpin: "",
          incorporationDate: "",
          listingStatus: "",
          state: "",
          category: "",
          roc: "ROC Bangalore",
          companyStatus: "Active",
          registeredAddress: "",
          website: "https://www.infosys.com",
          industry: "",
        },
        overview: "Global IT services and consulting company.",
        whatItDoes: "Provides digital services, consulting and cloud platforms.",
        businessActivities: ["IT consulting", "Digital services"],
        productsAndServices: ["Cloud platforms"],
        industry: "",
        businessModel: "Enterprise services and consulting",
        history: [],
        financials: {
          summary: "Reported strong revenue in FY2025.",
          dataNote: "",
          years: [{ period: "FY2025", revenue: "INR 1,62,990 crore", profit: "INR 26,713 crore", basis: "consolidated", note: "", sourceIds: ["S3"] }],
          series: [],
        },
        directors: [{ name: "Salil Parekh", role: "CEO & Managing Director", period: "Current", sourceIds: ["S4"] }],
        filings: [],
        developments: [],
        risks: [],
        observations: ["FY2025 consolidated revenue reached INR 1,62,990 crore."],
      }),
      sources: [],
      searchQueries: [],
      model: "qwen/qwen3.8-27b",
    });

    const report = await runWebResearch({
      query: "L85110KA1981PLC013115",
      decoded: decodeIfIdentifier("L85110KA1981PLC013115"),
      suppliedText: "",
      documents: [],
      aiAvailable: true,
      aiModel: "qwen/qwen3.8-27b",
    });

    // Stage 1 search used CIN; Stage 2 searches used the resolved company name!
    expect(searchMock.mock.calls[0][0]).toContain("L85110KA1981PLC013115");
    expect(searchMock.mock.calls.slice(1).some((call) => /Infosys Limited/i.test(call[0]))).toBe(true);
    // Decoded CIN fallbacks populated otherwise-blank fields cleanly!
    expect(report.identity.name).toBe("Infosys Limited");
    expect(report.identity.state).toBe("Karnataka");
    expect(report.identity.listingStatus).toBe("Listed");
    expect(report.identity.incorporationDate).toBe("1981 (year from CIN)");
    expect(report.identity.industry).toContain("NIC 85110");
    expect(report.notices.some((n) => n.includes("Infosys Limited"))).toBe(true);
  });
});

describe("companyHandler CIN identity lookup", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(groq.getAiConfig).mockReturnValue({
      available: true,
      reason: null,
      apiKey: "test-key",
      models: ["openai/gpt-oss-20b"],
      defaultModel: "openai/gpt-oss-20b",
    });
  });

  it("parses markdown-formatted Groq identity responses and falls back to Tavily when Groq fails", async () => {
    vi.mocked(tavily.isWebSearchConfigured).mockReturnValue(true);
    vi.mocked(tavily.searchWeb).mockResolvedValue([
      {
        title: "CIN L85110KA1981PLC013115 - INFOSYS LIMITED | ZaubaCorp",
        url: "https://www.zaubacorp.com/company/INFOSYS-LIMITED/L85110KA1981PLC013115",
        content: "Infosys Limited is a public company incorporated on 2 July 1981, Active.",
        publishedDate: null,
      },
    ]);

    // Case 1: Markdown bold labels from Groq
    vi.mocked(groq.callGroq).mockResolvedValueOnce({
      text: [
        "- **Name:** Infosys Limited",
        "- **ROC:** ROC Bangalore",
        "- **Company status:** Active",
      ].join("\n"),
      sources: [],
      searchQueries: [],
      model: "openai/gpt-oss-20b",
    });

    const okRes = await companyHandler({
      method: "POST",
      headers: {},
      body: { identifier: "L85110KA1981PLC013115", useLegacySearch: true },
      ip: "127.0.0.1",
    });
    expect(okRes.status).toBe(200);
    const okBody = okRes.body as { identity: { name: string | null; roc: string | null; state: string | null } };
    expect(okBody.identity.name).toBe("Infosys Limited");
    expect(okBody.identity.roc).toBe("ROC Bangalore");
    expect(okBody.identity.state).toBe("Karnataka");

    // Case 2: Groq throws 429 — with forceRefresh, bypasses cache and still returns Tavily-resolved name!
    vi.mocked(groq.callGroq).mockRejectedValueOnce(new groq.GroqError("rate_limited", "Busy", { status: 429 }));

    const fallbackRes = await companyHandler({
      method: "POST",
      headers: {},
      body: { identifier: "L85110KA1981PLC013115", forceRefresh: true, useLegacySearch: true },
      ip: "127.0.0.2",
    });
    expect(fallbackRes.status).toBe(200);
    const fallbackBody = fallbackRes.body as { identity: { name: string | null; listingStatus: string | null } };
    expect(fallbackBody.identity.name).toBe("Infosys Limited");
    expect(fallbackBody.identity.listingStatus).toBe("Listed");
  });
});

describe("accuracy & reliability upgrades", () => {
  it("strips Indian legal suffixes to derive core brand names for business/news searches", () => {
    expect(extractCoreBrandName("Tata Consultancy Services Limited")).toBe("Tata Consultancy Services");
    expect(extractCoreBrandName("Acme Infra Solutions Private Limited")).toBe("Acme Infra Solutions");
    expect(extractCoreBrandName("Nova Analytics LLP")).toBe("Nova Analytics");
    const plans = buildTargetedQueries("Tata Consultancy Services Limited", "L22210MH1995PLC084781");
    expect(plans.find((p) => p.bucket === "business")?.query).toContain('"Tata Consultancy Services"');
    expect(plans.find((p) => p.bucket === "identity")?.includeDomains).toContain("zaubacorp.com");
    expect(plans.find((p) => p.bucket === "financials")?.includeDomains).toContain("screener.in");
    expect(plans.find((p) => p.bucket === "history")?.includeDomains).toContain("economictimes.indiatimes.com");
  });

  it("rejects wrong-CIN namesake snippets, boosts exact CIN matches, and removes near-duplicates", () => {
    const filtered = scoreAndFilterResults(
      [
        {
          title: "Wrong Apex Technologies Pvt Ltd",
          url: "https://www.zaubacorp.com/wrong",
          content: "Apex Technologies Pvt Ltd CIN U72200DL2019PTC999999 registered in Delhi.",
          publishedDate: null,
        },
        {
          title: "Apex Technologies Pvt Ltd — Exact Match",
          url: "https://www.zaubacorp.com/exact",
          content: "Apex Technologies Pvt Ltd CIN U62011KA2021PTC123456 incorporated 2021 in Karnataka software services platform cloud.",
          publishedDate: null,
        },
        {
          title: "Apex Technologies Mirror",
          url: "https://www.tofler.in/mirror",
          content: "Apex Technologies Pvt Ltd CIN U62011KA2021PTC123456 incorporated 2021 in Karnataka software services platform cloud.",
          publishedDate: null,
        },
      ],
      {
        targetIdentifier: "U62011KA2021PTC123456",
        targetName: "Apex Technologies Pvt Ltd",
        state: "Karnataka",
        incorporationYear: 2021,
      },
    );

    expect(filtered).toHaveLength(1);
    expect(filtered[0].url).toBe("https://www.zaubacorp.com/exact");
  });

  it("verifies extracted financial numbers against raw snippets and drops fabricated rows", () => {
    const brief = "Consolidated revenue was INR 1,62,990 crore and net profit was INR 26,713 crore in FY2025.";
    const extracted = sanitizeExtraction(
      {
        identity: { name: "Infosys Limited" },
        financials: {
          summary: "",
          dataNote: "",
          years: [
            { period: "FY2025", revenue: "INR 162,990 crore", profit: "INR 26,713 crore", basis: "consolidated", note: "", sourceIds: ["S1"] },
            { period: "FY2024", revenue: "INR 999,888 crore", profit: "INR 77,666 crore", basis: "consolidated", note: "", sourceIds: ["S1"] },
          ],
          series: [
            { period: "FY2025", metric: "revenue", value: 162990, unit: "INR crore", basis: "consolidated", sourceIds: ["S1"] },
            { period: "FY2024", metric: "revenue", value: 999888, unit: "INR crore", basis: "consolidated", sourceIds: ["S1"] },
          ],
        },
      },
      [{ id: "S1", title: "AR", url: "https://example.com/ar", publisher: "example.com", date: null, kind: "annual-report", accessedAt: "2026-12-27", origin: "web" }],
    );

    const { verified, removedUnverifiedFinancials } = verifyExtractedFacts(extracted, brief);
    expect(removedUnverifiedFinancials).toBe(1);
    expect(verified.financials.years.map((y) => y.period)).toEqual(["FY2025"]);
    expect(verified.financials.series.map((s) => s.period)).toEqual(["FY2025"]);
  });

  it("supports TTL expiry and bounded LRU eviction in TtlCache", () => {
    const cache = new TtlCache<string>({ maxEntries: 10, ttlMs: 1_000 });
    cache.set("a", "first", 100);
    expect(cache.get("a", 500)).toBe("first");
    expect(cache.get("a", 1_200)).toBeUndefined();

    for (let i = 0; i < 12; i += 1) {
      cache.set(`k${i}`, `v${i}`, 2_000);
    }
    expect(cache.size).toBe(10);
    expect(cache.get("k0", 2_100)).toBeUndefined();
    expect(cache.get("k11", 2_100)).toBe("v11");
  });

  it("parses Tavily Research SSE delta events and feeds full findings to Groq & Copilot", async () => {
    const parsedDelta = tavily.parseTavilyResearchEvent(
      JSON.stringify({
        choices: [
          {
            delta: {
              content: "Infosys reported FY2025 revenue of INR 1,62,990 crore.",
              sources: [
                { title: "Infosys AR FY2025", url: "https://www.infosys.com/ar2025", favicon: "https://www.infosys.com/favicon.ico" },
              ],
            },
          },
        ],
      }),
    );
    expect(parsedDelta.contentDelta).toContain("1,62,990");
    expect(parsedDelta.sources[0].favicon).toBe("https://www.infosys.com/favicon.ico");

    vi.resetAllMocks();
    vi.mocked(tavily.isWebSearchConfigured).mockReturnValue(true);
    vi.mocked(tavily.searchWeb).mockResolvedValue([
      {
        title: "INFOSYS LIMITED - ZaubaCorp",
        url: "https://www.zaubacorp.com/company/INFOSYS-LIMITED/L85110KA1981PLC013115",
        content: "Infosys Limited (CIN L85110KA1981PLC013115) incorporated on 2 July 1981, Active.",
        publishedDate: null,
        favicon: "https://www.zaubacorp.com/favicon.ico",
      },
    ]);
    const extraTailFact = "COPILOT_EXTRA_FACT: Expanded Bengaluru AI campus in Q4 FY2026.";
    vi.mocked(tavily.researchCompanyWithTavily).mockResolvedValue({
      content: `${"Detailed verified company report section. ".repeat(320)}\n[S1] ${extraTailFact}`,
      sources: [
        { title: "Infosys AR FY2025", url: "https://www.infosys.com/ar2025", favicon: "https://www.infosys.com/favicon.ico" },
      ],
      model: "auto",
    });
    vi.mocked(groq.callGroq).mockResolvedValue({
      text: JSON.stringify({
        identity: {
          name: "Infosys Limited",
          cin: "L85110KA1981PLC013115",
          llpin: "",
          incorporationDate: "2 July 1981",
          listingStatus: "Listed",
          state: "Karnataka",
          category: "Public Limited Company",
          roc: "ROC Bangalore",
          companyStatus: "Active",
          registeredAddress: "Electronics City, Bengaluru",
          website: "https://www.infosys.com",
          industry: "IT Services",
        },
        overview: "Global IT services leader.",
        whatItDoes: "Consulting, digital engineering and cloud services.",
        businessActivities: ["IT services"],
        productsAndServices: ["Infosys Topaz"],
        industry: "IT Services",
        businessModel: "Enterprise services",
        history: [],
        financials: { summary: "", dataNote: "", years: [], series: [] },
        directors: [],
        filings: [],
        developments: [],
        risks: [],
        observations: ["Active listed IT services company."],
      }),
      sources: [],
      searchQueries: [],
      model: "qwen/qwen3.8-27b",
    });

    const report = await runWebResearch({
      query: "L85110KA1981PLC013115",
      decoded: decodeIfIdentifier("L85110KA1981PLC013115"),
      suppliedText: "",
      documents: [],
      aiAvailable: true,
      aiModel: "qwen/qwen3.8-27b",
    });

    // Step 2: Tavily Search used advanced + includeFavicon + includeUsage.
    expect(tavily.searchWeb).toHaveBeenCalledWith(
      expect.stringContaining("L85110KA1981PLC013115"),
      expect.objectContaining({
        searchDepth: "advanced",
        includeFavicon: true,
        includeUsage: true,
      }),
    );
    // Step 3: Tavily Research used model "auto" and stream: true with resolved name!
    expect(tavily.researchCompanyWithTavily).toHaveBeenCalledWith(
      expect.stringContaining("Infosys Limited"),
      expect.objectContaining({ model: "auto", stream: true }),
    );
    // Step 4: Full research findings (beyond Groq's 10,800-char cap) reached Copilot chunks with source link!
    const extraChunk = report.evidenceChunks.find((c) => c.text.includes("COPILOT_EXTRA_FACT"));
    expect(extraChunk).toBeDefined();
    expect(extraChunk?.sourceId).toBe("S1");
    expect(extraChunk?.url).toBe("https://www.infosys.com/ar2025");
    expect(report.sources[0].favicon).toBe("https://www.infosys.com/favicon.ico");
  });
});
