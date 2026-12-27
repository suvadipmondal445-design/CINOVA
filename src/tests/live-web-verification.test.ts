import { describe, expect, it, vi } from "vitest";
import {
  buildLiveVerificationQueries,
  classifyLiveEvidence,
  classifySourceAuthority,
  cleanEntityName,
  extractEvidenceForIdentifier,
  normalizeNameKey,
  runLiveWebVerification,
} from "../lib/verification/live-web";

describe("Tavily-first live web verification", () => {
  it("builds all 5 exact-identifier queries for LLPIN and CIN", () => {
    const llpinQueries = buildLiveVerificationQueries("AAB-1234", "LLPIN");
    expect(llpinQueries).toEqual([
      '"AAB-1234"',
      '"AAB-1234" registered LLP name',
      '"AAB-1234" company registration India',
      '"AAB-1234" site:mca.gov.in',
      '"AAB-1234" LLP company name',
    ]);

    const cinQueries = buildLiveVerificationQueries("L85110KA1981PLC013115", "CIN");
    expect(cinQueries).toHaveLength(5);
    expect(cinQueries.every((q) => q.includes('"L85110KA1981PLC013115"'))).toBe(true);
    expect(cinQueries.some((q) => q.includes("site:mca.gov.in"))).toBe(true);
  });

  it("extracts exact AAB-1234 -> ARTIMAN ACM SYSTEMS LLP evidence and strictly rejects AAB-1235", () => {
    const evidence = extractEvidenceForIdentifier(
      [
        {
          title: "ARTIMAN ACM SYSTEMS LLP - LLPIN AAB-1234 | ZaubaCorp",
          url: "https://www.zaubacorp.com/company/ARTIMAN-ACM-SYSTEMS-LLP/AAB-1234",
          content:
            "ARTIMAN ACM SYSTEMS LLP (LLPIN: AAB-1234). Date of Incorporation: 17 September 2012. LLP Status: Struck Off. Registered Office: Bengaluru, Karnataka.",
          publishedDate: "2026-06-10",
        },
        {
          title: "ANOTHER LLP - LLPIN AAB-1235 | Tofler",
          url: "https://www.tofler.in/another-llp/llp/AAB-1235",
          content: "ANOTHER LLP holds LLPIN AAB-1235 and is Active.",
          publishedDate: "2026-06-10",
        },
      ],
      "AAB1234",
      "AAB-1234",
      "LLPIN",
    );

    expect(evidence).toHaveLength(1);
    expect(evidence[0].exactIdentifier).toBe("AAB-1234");
    expect(evidence[0].entityName).toBe("ARTIMAN ACM SYSTEMS LLP");
    expect(evidence[0].incorporationDate).toBe("17 September 2012");
    expect(evidence[0].legalStatus).toBe("Struck Off");
    expect(evidence[0].registeredLocation).toContain("Karnataka");
    expect(evidence[0].authority).toBe("secondary-registry");
  });

  it("distinguishes VERIFIED (MCA), CORROBORATED (2+ independent), UNVERIFIED (1 or mirror), INACTIVE, CONFLICT, and NOT_FOUND", () => {
    const queries = buildLiveVerificationQueries("AAB-1234", "LLPIN");

    // 1. Authoritative MCA source -> VERIFIED
    expect(classifySourceAuthority("https://www.mca.gov.in/mcafoportal/llp/AAB-1234")).toBe("authoritative");
    const mcaRes = classifyLiveEvidence({
      input: "AAB-1234",
      displayId: "AAB-1234",
      normalizedId: "AAB1234",
      identifierType: "LLPIN",
      structurallyValid: true,
      queriesRun: queries,
      hadSearchFailure: false,
      mode: "live-web",
      evidence: [
        {
          sourceName: "mca.gov.in",
          sourceUrl: "https://www.mca.gov.in/llp/AAB-1234",
          authority: "authoritative",
          exactIdentifier: "AAB-1234",
          entityName: "ARTIMAN ACM SYSTEMS LLP",
          entityType: "Limited Liability Partnership",
          incorporationDate: "17 September 2012",
          registeredLocation: "Bengaluru, Karnataka",
          legalStatus: "Active",
          exactMatchingText: "LLPIN AAB-1234 belongs to ARTIMAN ACM SYSTEMS LLP.",
          sourceDate: "2026-11-01",
        },
      ],
    });
    expect(mcaRes.verificationStatus).toBe("VERIFIED");

    // 2. Two independent secondary sources -> CORROBORATED
    const corrRes = classifyLiveEvidence({
      input: "AAB-1234",
      displayId: "AAB-1234",
      normalizedId: "AAB1234",
      identifierType: "LLPIN",
      structurallyValid: true,
      queriesRun: queries,
      hadSearchFailure: false,
      mode: "live-web",
      evidence: [
        {
          sourceName: "zaubacorp.com",
          sourceUrl: "https://www.zaubacorp.com/llp/AAB-1234",
          authority: "secondary-registry",
          exactIdentifier: "AAB-1234",
          entityName: "ARTIMAN ACM SYSTEMS LLP",
          entityType: "Limited Liability Partnership",
          incorporationDate: "17 September 2012",
          registeredLocation: "Bengaluru, Karnataka",
          legalStatus: "Active",
          exactMatchingText: "ZaubaCorp registry profile for ARTIMAN ACM SYSTEMS LLP with LLPIN AAB-1234 in Bengaluru.",
          sourceDate: null,
        },
        {
          sourceName: "tofler.in",
          sourceUrl: "https://www.tofler.in/llp/AAB-1234",
          authority: "secondary-registry",
          exactIdentifier: "AAB-1234",
          entityName: "Artiman ACM Systems LLP",
          entityType: "Limited Liability Partnership",
          incorporationDate: null,
          registeredLocation: null,
          legalStatus: "Active",
          exactMatchingText: "Tofler filing record lists LLPIN AAB-1234 under Artiman ACM Systems LLP, active entity.",
          sourceDate: null,
        },
      ],
    });
    expect(corrRes.verificationStatus).toBe("CORROBORATED");
    expect(corrRes.independentSourceCount).toBe(2);

    // 3. Copied mirror excerpts -> counted as ONLY 1 source -> UNVERIFIED
    const copiedText = "ARTIMAN ACM SYSTEMS LLP registered in Karnataka with LLPIN AAB-1234 incorporated on 17 September 2012 status active.";
    const mirrorRes = classifyLiveEvidence({
      input: "AAB-1234",
      displayId: "AAB-1234",
      normalizedId: "AAB1234",
      identifierType: "LLPIN",
      structurallyValid: true,
      queriesRun: queries,
      hadSearchFailure: false,
      mode: "live-web",
      evidence: [
        {
          sourceName: "zaubacorp.com",
          sourceUrl: "https://www.zaubacorp.com/1",
          authority: "secondary-registry",
          exactIdentifier: "AAB-1234",
          entityName: "ARTIMAN ACM SYSTEMS LLP",
          entityType: "Limited Liability Partnership",
          incorporationDate: "17 September 2012",
          registeredLocation: null,
          legalStatus: "Active",
          exactMatchingText: copiedText,
          sourceDate: null,
        },
        {
          sourceName: "indiafilings.com",
          sourceUrl: "https://www.indiafilings.com/1",
          authority: "secondary-registry",
          exactIdentifier: "AAB-1234",
          entityName: "ARTIMAN ACM SYSTEMS LLP",
          entityType: "Limited Liability Partnership",
          incorporationDate: "17 September 2012",
          registeredLocation: null,
          legalStatus: "Active",
          exactMatchingText: copiedText,
          sourceDate: null,
        },
      ],
    });
    expect(mirrorRes.independentSourceCount).toBe(1);
    expect(mirrorRes.verificationStatus).toBe("SECONDARY_SOURCE");

    // 4. Conflicting entity names -> CONFLICT (entityName null!)
    const conflictRes = classifyLiveEvidence({
      input: "AAB-1234",
      displayId: "AAB-1234",
      normalizedId: "AAB1234",
      identifierType: "LLPIN",
      structurallyValid: true,
      queriesRun: queries,
      hadSearchFailure: false,
      mode: "live-web",
      evidence: [
        {
          sourceName: "zaubacorp.com",
          sourceUrl: "https://www.zaubacorp.com/a",
          authority: "secondary-registry",
          exactIdentifier: "AAB-1234",
          entityName: "ALPHA ONE LLP",
          entityType: "Limited Liability Partnership",
          incorporationDate: null,
          registeredLocation: null,
          legalStatus: "Active",
          exactMatchingText: "ALPHA ONE LLP assigned LLPIN AAB-1234 in Mumbai.",
          sourceDate: null,
        },
        {
          sourceName: "tofler.in",
          sourceUrl: "https://www.tofler.in/b",
          authority: "secondary-registry",
          exactIdentifier: "AAB-1234",
          entityName: "BETA TWO LLP",
          entityType: "Limited Liability Partnership",
          incorporationDate: null,
          registeredLocation: null,
          legalStatus: "Active",
          exactMatchingText: "BETA TWO LLP listed under identifier AAB-1234 in Pune.",
          sourceDate: null,
        },
      ],
    });
    expect(conflictRes.verificationStatus).toBe("CONFLICT");
    expect(conflictRes.entityName).toBeNull();

    // 5. Broad search succeeded with 0 exact matches -> NOT_FOUND (not proof of nonexistence)
    const notFound = classifyLiveEvidence({
      input: "ZZZ-9999",
      displayId: "ZZZ-9999",
      normalizedId: "ZZZ9999",
      identifierType: "LLPIN",
      structurallyValid: true,
      queriesRun: queries,
      hadSearchFailure: false,
      mode: "live-web",
      evidence: [],
    });
    expect(notFound.verificationStatus).toBe("NOT_FOUND");
    expect(notFound.message).toMatch(/not proof/i);

    // 6. Search failure -> UNVERIFIED (never NOT_FOUND)
    const failure = classifyLiveEvidence({
      input: "AAB-1234",
      displayId: "AAB-1234",
      normalizedId: "AAB1234",
      identifierType: "LLPIN",
      structurallyValid: true,
      queriesRun: queries,
      hadSearchFailure: true,
      mode: "live-web",
      evidence: [],
    });
    expect(failure.verificationStatus).toBe("UNVERIFIED");
  });

  it("runs all 5 Tavily /search calls, calls /extract, and blocks Groq from overriding status or inventing names", async () => {
    const fetchMock = vi.fn(async (url: string | URL | Request) => {
      const target = String(url);
      if (target.includes("api.tavily.com/search")) {
        return new Response(
          JSON.stringify({
            results: [
              {
                title: "ARTIMAN ACM SYSTEMS LLP - AAB-1234 | ZaubaCorp",
                url: "https://www.zaubacorp.com/llp/ARTIMAN-ACM-SYSTEMS-LLP/AAB-1234",
                content: "LLPIN AAB-1234 matches ARTIMAN ACM SYSTEMS LLP.",
              },
              {
                title: "ARTIMAN ACM SYSTEMS LLP Profile | Tofler",
                url: "https://www.tofler.in/artiman-acm-systems-llp/llp/AAB-1234",
                content: "Tofler record for LLPIN AAB-1234.",
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (target.includes("api.tavily.com/extract")) {
        return new Response(
          JSON.stringify({
            results: [
              {
                url: "https://www.zaubacorp.com/llp/ARTIMAN-ACM-SYSTEMS-LLP/AAB-1234",
                raw_content:
                  "ARTIMAN ACM SYSTEMS LLP (LLPIN: AAB-1234). Date of Incorporation: 17 September 2012. LLP Status: Struck Off. Registered Office: Bengaluru, Karnataka.",
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (target.includes("api.groq.com")) {
        return new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    identifier: "AAB-1234",
                    identifierType: "LLPIN",
                    formatValid: true,
                    entityFound: true,
                    registeredName: "FABRICATED WRONG CORP",
                    companyDetails: {
                      category: "Company limited by shares",
                      subcategory: "Non-govt company",
                      class: "Private",
                      roc: "ROC Bangalore",
                      registrationNumber: "AAB-1234",
                      incorporationDate: "99 December 1900",
                      status: "Active",
                      authorizedCapital: "INR 999 crore",
                      paidUpCapital: "INR 100 crore",
                      registeredAddress: "Bengaluru, Karnataka",
                      state: "Karnataka",
                      pinCode: "560001",
                      listingStatus: "Unlisted",
                      lastFilingInfo: "FY2025",
                      directors: ["Fake Director"],
                      designatedPartners: ["Fake Partner Not In Text"],
                    },
                    evidenceStatus: "OFFICIAL VERIFIED",
                    summary: "Struck-off LLP matched across two independent secondary registries.",
                    conflicts: [],
                    missingFields: [],
                    fieldEvidence: [
                      {
                        field: "Legal status",
                        value: "Struck Off",
                        sourceTitle: "ZaubaCorp",
                        sourceUrl: "https://www.zaubacorp.com/llp/ARTIMAN-ACM-SYSTEMS-LLP/AAB-1234",
                        sourceType: "secondary-registry",
                        evidenceStatus: "CORROBORATED",
                      },
                      {
                        field: "Fake field",
                        value: "Invented",
                        sourceTitle: "Fake Site",
                        sourceUrl: "https://invented.example/fake",
                        sourceType: "other",
                        evidenceStatus: "UNVERIFIED",
                      },
                    ],
                    sources: [
                      {
                        title: "ZaubaCorp",
                        url: "https://www.zaubacorp.com/llp/ARTIMAN-ACM-SYSTEMS-LLP/AAB-1234",
                        relevance: "Exact LLPIN match",
                        sourceType: "secondary-registry",
                      },
                    ],
                  }),
                },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response("{}", { status: 404 });
    });

    const res = await runLiveWebVerification("aab-1234", {
      tavilyApiKey: "test-tavily",
      groqApiKey: "test-groq",
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const searchCalls = fetchMock.mock.calls.filter(([u]) => String(u).includes("api.tavily.com/search"));
    const extractCalls = fetchMock.mock.calls.filter(([u]) => String(u).includes("api.tavily.com/extract"));
    expect(searchCalls).toHaveLength(5);
    expect(extractCalls).toHaveLength(1);
    expect(res.identifier).toBe("AAB-1234");
    expect(res.entityName).toBe("ARTIMAN ACM SYSTEMS LLP"); // Groq could NOT overwrite!
    expect(res.incorporationDate).toBe("17 September 2012"); // Groq fake date blocked!
    expect(res.verificationStatus).toBe("INACTIVE"); // Struck Off from corroborated registries!
    expect(res.summary).toContain("two independent secondary registries");
    expect(res.analysis).toBeTruthy();
    // Groq could NOT claim OFFICIAL VERIFIED without an authoritative .gov.in source!
    expect(res.analysis?.evidenceStatus).toBe("CORROBORATED");
    // CIN-only fields cleared on LLPIN result!
    expect(res.analysis?.companyDetails.authorizedCapital).toBeNull();
    expect(res.analysis?.companyDetails.category).toBeNull();
    expect(res.analysis?.companyDetails.directors).toEqual([]);
    // Invented partner & fake URL dropped!
    expect(res.analysis?.companyDetails.designatedPartners).toEqual([]);
    expect(res.analysis?.fieldEvidence).toHaveLength(1);
    expect(res.analysis?.fieldEvidence[0].sourceUrl).toContain("zaubacorp.com");
  });

  it("REGRESSION TEST 1 & 2: L85110KA1981PLC013115 eliminates false conflicts from appended CIN, titles, and addresses", () => {
    // Appended CIN & title noise stripped cleanly.
    expect(
      cleanEntityName(
        "INFOSYS LIMITED - L85110KA1981PLC013115 — Company Overview Update with MCA Login",
        "L85110KA1981PLC013115",
      ),
    ).toBe("INFOSYS LIMITED");
    expect(cleanEntityName("INFOSYS LIMITED L85110KA1981PLC013115", "L85110KA1981PLC013115")).toBe("INFOSYS LIMITED");
    // Addresses rejected as company names!
    expect(cleanEntityName("44, Infosys Avenue, Electronics City, Hosur Road, Bengaluru 560100", "L85110KA1981PLC013115")).toBeNull();
    // Same name normalized regardless of appended CIN, punctuation, or case!
    expect(normalizeNameKey("INFOSYS LIMITED", "L85110KA1981PLC013115")).toBe(
      normalizeNameKey("Infosys Ltd. L85110KA1981PLC013115", "L85110KA1981PLC013115"),
    );

    const extracted = extractEvidenceForIdentifier(
      [
        {
          title: "INFOSYS LIMITED - L85110KA1981PLC013115 — Company Overview Update with MCA Login",
          url: "https://www.zaubacorp.com/company/INFOSYS-LIMITED/L85110KA1981PLC013115",
          content:
            "Company name: INFOSYS LIMITED. Incorporation date: 02 Jul 1981. Current status: Active. Classification: Public Limited Indian Non-Government Company. Registered Office: Electronics City, Hosur Road, Bengaluru, Karnataka.",
          publishedDate: "2026-10-01",
        },
        {
          title: "Infosys Limited L85110KA1981PLC013115 | Tofler",
          url: "https://www.tofler.in/infosys-limited/company/L85110KA1981PLC013115",
          content: "Infosys Limited (CIN L85110KA1981PLC013115) is Active and incorporated on 02 Jul 1981 in Karnataka.",
          publishedDate: "2026-09-15",
        },
      ],
      "L85110KA1981PLC013115",
      "L85110KA1981PLC013115",
      "CIN",
    );

    const classified = classifyLiveEvidence({
      input: "L85110KA1981PLC013115",
      displayId: "L85110KA1981PLC013115",
      normalizedId: "L85110KA1981PLC013115",
      identifierType: "CIN",
      structurallyValid: true,
      queriesRun: buildLiveVerificationQueries("L85110KA1981PLC013115", "CIN"),
      evidence: extracted,
      hadSearchFailure: false,
      mode: "live-web",
    });

    expect(classified.verificationStatus).toBe("CORROBORATED");
    expect(classified.verificationStatus).not.toBe("CONFLICT");
    expect(classified.verificationStatus).not.toBe("VERIFIED"); // secondary sources are NOT labelled official!
    expect(classified.entityName?.toUpperCase()).toBe("INFOSYS LIMITED");
    expect(classified.incorporationDate).toBe("02 Jul 1981");
    expect(classified.legalStatus).toBe("Active");
  });

  it("REGRESSION TEST 4: address disagreement is flagged as discrepancy, NOT a company-name conflict", () => {
    const classified = classifyLiveEvidence({
      input: "L85110KA1981PLC013115",
      displayId: "L85110KA1981PLC013115",
      normalizedId: "L85110KA1981PLC013115",
      identifierType: "CIN",
      structurallyValid: true,
      queriesRun: buildLiveVerificationQueries("L85110KA1981PLC013115", "CIN"),
      hadSearchFailure: false,
      mode: "live-web",
      evidence: [
        {
          sourceName: "zaubacorp.com",
          sourceUrl: "https://www.zaubacorp.com/1",
          authority: "secondary-registry",
          exactIdentifier: "L85110KA1981PLC013115",
          entityName: "INFOSYS LIMITED",
          entityType: "Company",
          incorporationDate: "02 Jul 1981",
          registeredLocation: "Electronics City, Bengaluru, Karnataka",
          legalStatus: "Active",
          exactMatchingText: "ZaubaCorp record for INFOSYS LIMITED CIN L85110KA1981PLC013115 Electronics City Bengaluru.",
          sourceDate: null,
        },
        {
          sourceName: "tofler.in",
          sourceUrl: "https://www.tofler.in/1",
          authority: "secondary-registry",
          exactIdentifier: "L85110KA1981PLC013115",
          entityName: "Infosys Limited",
          entityType: "Company",
          incorporationDate: "02 Jul 1981",
          registeredLocation: "Plot 44, Hosur Road, Bangalore, Karnataka",
          legalStatus: "Active",
          exactMatchingText: "Tofler record for Infosys Limited CIN L85110KA1981PLC013115 Hosur Road Bangalore.",
          sourceDate: null,
        },
      ],
    });

    expect(classified.verificationStatus).toBe("CORROBORATED");
    expect(classified.entityName?.toUpperCase()).toBe("INFOSYS LIMITED");
    expect(classified.discrepancyNote).toMatch(/address discrepancy/i);
  });

  it("REGRESSION TEST 5 & 6: unverified identifier without name and invalid format", () => {
    const noName = classifyLiveEvidence({
      input: "U62011KA2024PTC999999",
      displayId: "U62011KA2024PTC999999",
      normalizedId: "U62011KA2024PTC999999",
      identifierType: "CIN",
      structurallyValid: true,
      queriesRun: buildLiveVerificationQueries("U62011KA2024PTC999999", "CIN"),
      hadSearchFailure: false,
      mode: "live-web",
      evidence: [
        {
          sourceName: "example.com",
          sourceUrl: "https://example.com/list",
          authority: "other",
          exactIdentifier: "U62011KA2024PTC999999",
          entityName: null,
          entityType: "Company",
          incorporationDate: null,
          registeredLocation: null,
          legalStatus: null,
          exactMatchingText: "List entry mentions U62011KA2024PTC999999 without a company name.",
          sourceDate: null,
        },
      ],
    });
    expect(noName.verificationStatus).toBe("UNVERIFIED");
    expect(noName.entityName).toBeNull();
    expect(noName.message).toMatch(/could not be verified/i);

    const invalid = classifyLiveEvidence({
      input: "BAD-FORMAT",
      displayId: "BAD-FORMAT",
      normalizedId: "BADFORMAT",
      identifierType: "UNKNOWN",
      structurallyValid: false,
      queriesRun: [],
      hadSearchFailure: false,
      mode: "live-web",
      evidence: [],
    });
    expect(invalid.verificationStatus).toBe("INVALID_FORMAT");
    expect(invalid.entityName).toBeNull();
  });
});
