import { describe, expect, it, vi, beforeEach } from "vitest";
import type { WebSearchResult } from "../../server/tavily";
import {
  assembleSectionedEvidence,
  buildGapFillQueries,
  buildIdentityQuery,
  buildTargetedQueries,
  decodeIfIdentifier,
  extractCompanyIdentityFromResults,
  findMissingPlaceholders,
  sanitizeExtraction,
  runWebResearch,
} from "../../server/research";
import * as tavily from "../../server/tavily";
import * as groq from "../../server/groq";

vi.mock("../../server/tavily", async () => {
  const actual = await vi.importActual<typeof import("../../server/tavily")>("../../server/tavily");
  return {
    ...actual,
    isWebSearchConfigured: vi.fn(),
    searchWeb: vi.fn(),
  };
});

vi.mock("../../server/groq", async () => {
  const actual = await vi.importActual<typeof import("../../server/groq")>("../../server/groq");
  return {
    ...actual,
    callGroq: vi.fn(),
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
    expect(plans.every((p) => p.query.includes("Infosys Limited"))).toBe(true);
    expect(plans.find((p) => p.bucket === "financials")?.query).toMatch(/revenue|profit/i);
    expect(plans.find((p) => p.bucket === "directors")?.query).toMatch(/directors/i);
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
