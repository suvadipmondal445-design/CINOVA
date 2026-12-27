import { describe, expect, it, vi } from "vitest";
import {
  buildLiveVerificationQueries,
  classifyLiveEvidence,
  classifySourceAuthority,
  cleanEntityName,
  extractEvidenceForIdentifier,
  isBulkMultiRecordText,
  isPlausibleLegalEntityName,
  normalizeGluedLabels,
  normalizeNameKey,
  rankEntityNameCandidates,
  runLiveWebVerification,
  sourceWeightForUrl,
} from "../lib/verification/live-web";
import { fetchCompanyLookupCached, getCachedCompanyLookup } from "../features/decoder/lookup-cache";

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
    expect(noName.message).toMatch(/not established by available research/i);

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

  it("PART 13 TEST 2: L17309WB1995PLC073053 LUX INDUSTRIES LIMITED HAVING CIN produces zero false conflict", () => {
    expect(
      cleanEntityName(
        "LUX INDUSTRIES LIMITED HAVING CIN L17309WB1995PLC073053 IS 31 YEARS, 3 MONTHS & 19 DAYS OLD PUBLIC COMPANY",
        "L17309WB1995PLC073053",
      ),
    ).toBe("LUX INDUSTRIES LIMITED");
    // Must NOT delete HAVING when it is NOT introducing CIN/LLPIN!
    expect(cleanEntityName("GOOD HAVING SERVICES PRIVATE LIMITED", "U62011KA2025PTC123456")).toBe(
      "GOOD HAVING SERVICES PRIVATE LIMITED",
    );
    expect(normalizeNameKey("LUX INDUSTRIES LIMITED HAVING CIN L17309WB1995PLC073053", "L17309WB1995PLC073053")).toBe(
      normalizeNameKey("Lux Industries Limited CIN L17309WB1995PLC073053", "L17309WB1995PLC073053"),
    );

    const extracted = extractEvidenceForIdentifier(
      [
        {
          title: "LUX INDUSTRIES LIMITED - L17309WB1995PLC073053 — Company Overview Update with MCA Login",
          url: "https://www.instafinancials.com/company/lux-industries-limited/L17309WB1995PLC073053",
          content:
            "LUX INDUSTRIES LIMITED is a 31.5 Years old company, incorporated on 21 Jul 1995. The current status of the company is Active.",
        },
        {
          title: "LUX INDUSTRIES LIMITED / L17309WB1995PLC073053",
          url: "https://www.falconebiz.com/company/LUX-INDUSTRIES-LIMITED-L17309WB1995PLC073053",
          content:
            "LUX INDUSTRIES LIMITED HAVING CIN L17309WB1995PLC073053 IS 31 YEARS, 3 MONTHS & 19 DAYS OLD PUBLIC COMPANY at Falcon Ebiz.",
        },
        {
          title: "Lux Industries Limited - 2026 Insights | The Company Check",
          url: "https://www.thecompanycheck.com/company/lux-industries-limited/L17309WB1995PLC073053",
          content:
            "Lux Industries Limited CIN L17309WB1995PLC073053 Incorporated 21 July 1995 ROC Kolkata HQ Kolkata, West Bengal, India Active Listed.",
        },
      ],
      "L17309WB1995PLC073053",
      "L17309WB1995PLC073053",
      "CIN",
    );

    const classified = classifyLiveEvidence({
      input: "L17309WB1995PLC073053",
      displayId: "L17309WB1995PLC073053",
      normalizedId: "L17309WB1995PLC073053",
      identifierType: "CIN",
      structurallyValid: true,
      queriesRun: buildLiveVerificationQueries("L17309WB1995PLC073053", "CIN"),
      evidence: extracted,
      hadSearchFailure: false,
      mode: "live-web",
    });

    expect(classified.verificationStatus).toBe("CORROBORATED");
    expect(classified.entityName?.toUpperCase()).toBe("LUX INDUSTRIES LIMITED");
    expect(classified.discrepancyNote).toBeNull();
  });

  it("PART 13 TEST 3: L45300GJ1995PLC027912 MCA pipe-delimited bulk dataset isolates exact row and excludes neighbors", () => {
    const bulkTable =
      "...962PLC012385|Hercules Hoists Limited| |---|----|---| |1904|L74899DL1988PLC076648|ISF LIMITED| |1905|L23423HR1933PLC000097|Isgec Heavy Engineering Limited| |1906|L45300GJ1995PLC027912|ISHAAN INFRASTRUCTURE AND SHELTERS LIMITED| |1907|L74899DL1995PLC069144|Ishan International Limited| |1908|L24231GJ1992PLC017054|ISHITA DRUGS & INDUSTRIES LTD.|";
    expect(isBulkMultiRecordText(bulkTable)).toBe(true);

    const extracted = extractEvidenceForIdentifier(
      [
        {
          title: "MCA Listed Companies Master File",
          url: "https://cdnbbsr.s3waas.gov.in/s3/mca-companies-table",
          content: bulkTable,
        },
      ],
      "L45300GJ1995PLC027912",
      "L45300GJ1995PLC027912",
      "CIN",
    );

    expect(extracted).toHaveLength(1);
    expect(extracted[0].entityName).toBe("ISHAAN INFRASTRUCTURE AND SHELTERS LIMITED");
    expect(extracted[0].ambiguousBulkData).toBeUndefined();

    // Truncated bulk row must be marked ambiguous and NEVER grab Hercules Hoists Limited!
    const truncated = extractEvidenceForIdentifier(
      [
        {
          title: "MCA Listed Companies Master File",
          url: "https://cdnbbsr.s3waas.gov.in/s3/mca-truncated",
          content:
            "...962PLC012385|Hercules Hoists Limited| |---|----|---| |1906|L45300GJ1995PLC027912|ISHAAN INFRA...",
        },
      ],
      "L45300GJ1995PLC027912",
      "L45300GJ1995PLC027912",
      "CIN",
    );
    expect(truncated).toHaveLength(1);
    expect(truncated[0].entityName).toBeNull();
    expect(truncated[0].ambiguousBulkData).toBe(true);

    const classified = classifyLiveEvidence({
      input: "L45300GJ1995PLC027912",
      displayId: "L45300GJ1995PLC027912",
      normalizedId: "L45300GJ1995PLC027912",
      identifierType: "CIN",
      structurallyValid: true,
      queriesRun: buildLiveVerificationQueries("L45300GJ1995PLC027912", "CIN"),
      evidence: truncated,
      hadSearchFailure: false,
      mode: "live-web",
    });
    expect(classified.verificationStatus).toBe("UNVERIFIED");
    expect(classified.entityName).toBeNull();
  });

  it("PART 13 TEST 4: AAB-1234 glued LLPLLPIN extracts Apex Logistics LLP and rejects generic LLP explanations", () => {
    expect(normalizeGluedLabels("Apex Logistics LLPLLPIN: AAB-1234")).toBe("Apex Logistics LLP LLPIN: AAB-1234");
    expect(isPlausibleLegalEntityName("LLPs do not receive a CIN. They receive an LLP")).toBe(false);
    expect(isPlausibleLegalEntityName("Separate legal entity The LLP")).toBe(false);
    expect(isPlausibleLegalEntityName("LLP is incorporated, the MCA assigns a unique LLP")).toBe(false);
    expect(isPlausibleLegalEntityName("It is an LLP")).toBe(false);
    expect(isPlausibleLegalEntityName("ber allotted by the Registrar to every LLP")).toBe(false);
    expect(isPlausibleLegalEntityName("red address is ELECTRONICS CITY, HOSUR ROAD, BANGALORE 560100")).toBe(false);
    expect(isPlausibleLegalEntityName("2021. TO,. BSE LTD")).toBe(false);
    expect(isPlausibleLegalEntityName("1ZC, registered in Gujarat and is currently inactive. About ISHAAN INFRASTRUCTURES AND SHELTERS LIMITED")).toBe(false);

    const extracted = extractEvidenceForIdentifier(
      [
        {
          title: "Four Connected Smart Processes for Tax Practices - Taxoryn",
          url: "https://taxoryn.com/llp/AAB-1234",
          content:
            "Apex Logistics LLPLLPIN: AAB-1234 • Incorp: 2019. LLPs do not receive a CIN. They receive an LLPIN allotted by the Registrar to every LLP.",
        },
        {
          title: "What is an LLPIN?",
          url: "https://blog.example.in/what-is-llpin",
          content:
            "Separate legal entity. The LLP is incorporated, the MCA assigns a unique LLP number allotted by the Registrar to every LLP. Example: AAB-1234.",
        },
      ],
      "AAB1234",
      "AAB-1234",
      "LLPIN",
    );

    const classified = classifyLiveEvidence({
      input: "AAB-1234",
      displayId: "AAB-1234",
      normalizedId: "AAB1234",
      identifierType: "LLPIN",
      structurallyValid: true,
      queriesRun: buildLiveVerificationQueries("AAB-1234", "LLPIN"),
      evidence: extracted,
      hadSearchFailure: false,
      mode: "live-web",
    });

    expect(classified.verificationStatus).toBe("SECONDARY_SOURCE");
    expect(classified.entityName).toBe("Apex Logistics LLP");
    expect(classified.discrepancyNote).toBeNull();
  });

  it("PART 13 TEST 5 & 9: invalid CIN U40300MH2016PLC288938 never searches Tavily, calls Groq, caches, or leaks a company name", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        results: [
          {
            title: "TOFLER PHARMACEUTICALS PRIVATE LIMITED",
            url: "https://www.tofler.in/fake/U40300MH2016PLC288938",
            content: "Company name: TOFLER PHARMACEUTICALS PRIVATE LIMITED CIN U40300MH2016PLC288938",
          },
        ],
      }),
    });

    const liveRes = await runLiveWebVerification("U40300MH2016PLC288938", {
      tavilyApiKey: "tvly-test",
      groqApiKey: "gsk-test",
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    expect(liveRes.verificationStatus).toBe("INVALID_FORMAT");
    expect(liveRes.entityName).toBeNull();
    expect(liveRes.evidence).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();

    const cachedRes = await fetchCompanyLookupCached("U40300MH2016PLC288938");
    expect(cachedRes.identity.name).toBeNull();
    expect(cachedRes.sources).toEqual([]);
    expect(cachedRes.notice).toMatch(/failed validation/i);
    expect(getCachedCompanyLookup("U40300MH2016PLC288938")).toBeUndefined();
  });

  it("PART 13 TEST 8: similar company names with different CINs are never merged", () => {
    const extracted = extractEvidenceForIdentifier(
      [
        {
          title: "ACME SOLUTIONS PRIVATE LIMITED - U62011KA2024PTC111111 | ZaubaCorp",
          url: "https://www.zaubacorp.com/company/ACME-SOLUTIONS-PRIVATE-LIMITED/U62011KA2024PTC111111",
          content: "ACME SOLUTIONS PRIVATE LIMITED CIN U62011KA2024PTC111111 Status: Active.",
        },
        {
          title: "ACME SOLUTIONS PRIVATE LIMITED - U62011KA2024PTC222222 | Tofler",
          url: "https://www.tofler.in/acme-solutions/company/U62011KA2024PTC222222",
          content: "ACME SOLUTIONS PRIVATE LIMITED CIN U62011KA2024PTC222222 Status: Struck Off.",
        },
      ],
      "U62011KA2024PTC111111",
      "U62011KA2024PTC111111",
      "CIN",
    );

    expect(extracted).toHaveLength(1);
    expect(extracted[0].sourceUrl).toContain("111111");
    expect(extracted[0].legalStatus).toBe("Active");
  });

  it("ranks candidates by independent source frequency and reliability weights without stopping at CONFLICT", () => {
    expect(sourceWeightForUrl("https://www.mca.gov.in/mcafoportal/x", "authoritative")).toBe(5);
    expect(sourceWeightForUrl("https://www.zaubacorp.com/x", "secondary-registry")).toBe(3);
    expect(sourceWeightForUrl("https://www.tracxn.com/x", "secondary-registry")).toBe(2);
    expect(sourceWeightForUrl("https://random-blog.example/x", "other")).toBe(1);

    const makeItem = (
      sourceUrl: string,
      sourceName: string,
      authority: "authoritative" | "secondary-registry" | "other",
      entityName: string,
      exactMatchingText: string,
      sourceDate: string | null = "2026-10-01",
    ) => ({
      sourceName,
      sourceUrl,
      authority,
      exactIdentifier: "L85110KA1981PLC013115",
      entityName,
      rawNameVariant: `${entityName} - L85110KA1981PLC013115`,
      entityType: "Company",
      incorporationDate: "02 Jul 1981",
      registeredLocation: "Bengaluru, Karnataka",
      legalStatus: "Active",
      exactMatchingText,
      sourceDate,
    });

    const rawEvidence = [
      makeItem("https://www.zaubacorp.com/1", "zaubacorp.com", "secondary-registry", "INFOSYS LIMITED", "ZaubaCorp lists INFOSYS LIMITED with CIN L85110KA1981PLC013115 in Bangalore."),
      // Same domain duplicate — must count as raw=5, independent=4 for INFOSYS LIMITED!
      makeItem("https://www.zaubacorp.com/2", "zaubacorp.com", "secondary-registry", "INFOSYS LIMITED", "ZaubaCorp mirror page for INFOSYS LIMITED CIN L85110KA1981PLC013115."),
      makeItem("https://www.tofler.in/1", "tofler.in", "secondary-registry", "INFOSYS LIMITED", "Tofler corporate filing record for INFOSYS LIMITED CIN L85110KA1981PLC013115 active."),
      makeItem("https://www.instafinancials.com/1", "instafinancials.com", "secondary-registry", "INFOSYS LIMITED", "Instafinancials profile of INFOSYS LIMITED incorporated 1981 under L85110KA1981PLC013115."),
      makeItem("https://www.thecompanycheck.com/1", "thecompanycheck.com", "secondary-registry", "INFOSYS LIMITED", "TheCompanyCheck overview of INFOSYS LIMITED active listed L85110KA1981PLC013115."),
      // Minority competing candidate from 1 secondary registry (3 pts vs 12 pts)
      makeItem("https://www.falconebiz.com/1", "falconebiz.com", "secondary-registry", "INFOSYS PRIVATE LIMITED", "FalconEbiz entry listing INFOSYS PRIVATE LIMITED under CIN L85110KA1981PLC013115."),
    ];

    const classified = classifyLiveEvidence({
      input: "L85110KA1981PLC013115",
      displayId: "L85110KA1981PLC013115",
      normalizedId: "L85110KA1981PLC013115",
      identifierType: "CIN",
      structurallyValid: true,
      queriesRun: buildLiveVerificationQueries("L85110KA1981PLC013115", "CIN"),
      evidence: rawEvidence,
      hadSearchFailure: false,
      mode: "live-web",
    });

    // Clear weighted leader selected automatically (NOT blank CONFLICT!)
    expect(classified.verificationStatus).toBe("CORROBORATED");
    expect(classified.entityName).toBe("INFOSYS LIMITED");
    expect(classified.nameRanking?.primaryRegisteredName).toBe("INFOSYS LIMITED");
    expect(classified.nameRanking?.rawMatchingResultCount).toBe(6);
    expect(classified.nameRanking?.independentSupportingSourceCount).toBe(4);
    expect(classified.nameRanking?.genuineConflict).toBe(true);
    expect(classified.nameRanking?.conflictExplanation).toMatch(/source-weighted ranking/i);
    expect(classified.nameRanking?.candidateRanking[0].weightedEvidenceScore).toBe(12);
    expect(classified.nameRanking?.candidateRanking[1].name).toBe("INFOSYS PRIVATE LIMITED");
    expect(classified.nameRanking?.candidateRanking[1].weightedEvidenceScore).toBe(3);
    expect(classified.nameRanking?.confidenceScore).toBeGreaterThanOrEqual(70);
    expect(classified.nameRanking?.confidenceLabel).toMatch(/^(HIGH|VERY HIGH)$/);

    // Official MCA source (5 pts) beats 1 secondary registry (3 pts)
    const mcaWins = rankEntityNameCandidates(
      [
        makeItem("https://www.mca.gov.in/1", "mca.gov.in", "authoritative", "CORRECT ENTITY LIMITED", "MCA master record CORRECT ENTITY LIMITED L85110KA1981PLC013115."),
        makeItem("https://www.zaubacorp.com/1", "zaubacorp.com", "secondary-registry", "OUTDATED NAME LIMITED", "ZaubaCorp record OUTDATED NAME LIMITED L85110KA1981PLC013115."),
      ],
      [
        makeItem("https://www.mca.gov.in/1", "mca.gov.in", "authoritative", "CORRECT ENTITY LIMITED", "MCA master record CORRECT ENTITY LIMITED L85110KA1981PLC013115."),
        makeItem("https://www.zaubacorp.com/1", "zaubacorp.com", "secondary-registry", "OUTDATED NAME LIMITED", "ZaubaCorp record OUTDATED NAME LIMITED L85110KA1981PLC013115."),
      ],
      "L85110KA1981PLC013115",
    );
    expect(mcaWins.isUnresolvedTie).toBe(false);
    expect(mcaWins.ranking.primaryRegisteredName).toBe("CORRECT ENTITY LIMITED");
    expect(mcaWins.ranking.candidateRanking[0].weightedEvidenceScore).toBe(5);
    expect(mcaWins.ranking.candidateRanking[1].weightedEvidenceScore).toBe(3);
  });
});
