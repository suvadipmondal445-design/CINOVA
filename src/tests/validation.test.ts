import { describe, expect, it } from "vitest";
import {
  batchToCsv,
  batchToText,
  decodeBatch,
  decodeIdentifier,
  detectIdentifierType,
  normalizeIdentifier,
  resultToText,
  sanitizeFilename,
  validateCin,
  validateLlpin,
  MAX_BATCH_IDENTIFIERS,
  CSV_HEADERS,
} from "../lib/validation";

/*
 * Test identifiers
 * ----------------
 * "L85110KA1981PLC013115" is the publicly documented CIN of Infosys Limited
 * (used here only as a documented example of a valid 21-character CIN).
 *
 * Every other identifier in this file is a synthetic illustration created for
 * testing the format rules. None of them is presented as a confirmed real
 * company or LLP.
 */
const DOCUMENTED_VALID_CIN = "L85110KA1981PLC013115"; // Infosys Limited (public CIN)
const ILLUSTRATIVE_VALID_CIN = "U62011KA2025PTC123456"; // synthetic
const ILLUSTRATIVE_VALID_LLPIN = "AAA-1234"; // synthetic format example

describe("normalisation", () => {
  it("upper-cases and trims leading/trailing whitespace", () => {
    expect(normalizeIdentifier("   l85110ka1981plc013115 \t")).toBe(DOCUMENTED_VALID_CIN);
  });

  it("decodes a lowercase CIN as valid", () => {
    const result = decodeIdentifier("l85110ka1981plc013115");
    expect(result.type).toBe("CIN");
    expect(result.normalized).toBe(DOCUMENTED_VALID_CIN);
    expect(result.valid).toBe(true);
    expect(result.issues).toHaveLength(0);
  });

  it("handles leading and trailing whitespace on a CIN", () => {
    const result = decodeIdentifier("   U62011KA2025PTC123456   ");
    expect(result.type).toBe("CIN");
    expect(result.valid).toBe(true);
    expect(result.input).toBe(ILLUSTRATIVE_VALID_CIN);
  });
});

describe("CIN detection and parsing", () => {
  it("accepts a correct-length documented CIN and decodes all six segments", () => {
    const result = decodeIdentifier(DOCUMENTED_VALID_CIN);
    expect(result.type).toBe("CIN");
    expect(result.valid).toBe(true);
    expect(result.cin).toBeDefined();
    const c = result.cin!;
    expect(c.listingStatus).toMatchObject({ code: "L", label: "Listed", valid: true });
    expect(c.industryCode.code).toBe("85110");
    expect(c.industryCode.divisionCode).toBe("85");
    expect(c.industryCode.divisionLabel).toContain("Education");
    expect(c.industryCode.valid).toBe(true);
    expect(c.stateCode).toMatchObject({ code: "KA", state: "Karnataka", valid: true });
    expect(c.incorporationYear).toMatchObject({ year: 1981, valid: true });
    expect(c.ownershipCode).toMatchObject({ code: "PLC", label: "Public Limited Company", valid: true });
    expect(c.registrationNumber).toMatchObject({ number: "013115", valid: true });
  });

  it("recognises curated 5-digit industry codes and falls back to NIC divisions", () => {
    const software = decodeIdentifier("U62011KA2025PTC123456").cin!.industryCode;
    expect(software.label).toContain("Computer programming");
    expect(software.matchedCurated).toBe(true);

    const other = decodeIdentifier("U43110MH2020PLC999999").cin!.industryCode;
    expect(other.valid).toBe(true);
    expect(other.divisionCode).toBe("43");
    expect(other.divisionLabel).toMatch(/construction/i);
    expect(other.label).toBeNull();
  });

  it("accepts researched state aliases and newer registrar codes with a note", () => {
    const ts = decodeIdentifier("U62011TS2025PTC123456").cin!.stateCode;
    expect(ts.valid).toBe(true);
    expect(ts.state).toBe("Telangana");
    expect(ts.canonicalCode).toBe("TG");
    expect(ts.alias).toBe(true);
    expect(ts.note).toBeTruthy();

    const dc = decodeIdentifier("U62011DC2026PTC123456").cin!.stateCode;
    expect(dc.valid).toBe(true);
    expect(dc.state).toContain("Delhi");
  });

  it("recognises One Person Company and other category codes", () => {
    const opc = decodeIdentifier("U62011KA2025OPC123456");
    expect(opc.valid).toBe(true);
    expect(opc.cin!.ownershipCode.label).toBe("One Person Company");
  });

  it("rejects a CIN with incorrect length and reports the identifier segment", () => {
    const short = decodeIdentifier("U62011KA2025PTC12345"); // 20 characters
    expect(short.type).toBe("CIN");
    expect(short.valid).toBe(false);
    expect(short.issues[0]).toMatchObject({ segment: "identifier", code: "invalid_cin_length" });
    expect(short.issues[0].message).toContain("exactly 21 characters");
  });

  it("rejects an invalid listing status at the listing segment", () => {
    const result = decodeIdentifier("X62011KA2025PTC123456");
    expect(result.valid).toBe(false);
    expect(result.issues.map((i) => i.segment)).toEqual(["listingStatus"]);
    expect(result.issues[0].message).toContain("L (listed) or U (unlisted)");
    expect(result.cin!.listingStatus.valid).toBe(false);
  });

  it("rejects non-digit industry characters at the industry segment", () => {
    const result = decodeIdentifier("U62A11KA2025PTC123456");
    expect(result.valid).toBe(false);
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0]).toMatchObject({ segment: "industryCode", code: "invalid_industry_format" });
    expect(result.issues[0].message).toContain("five digits");
  });

  it("rejects an industry code whose first two digits are not a known NIC division", () => {
    const result = decodeIdentifier("U00000KA2025PTC123456");
    expect(result.valid).toBe(false);
    expect(result.issues[0]).toMatchObject({ segment: "industryCode", code: "unknown_industry_division" });
  });

  it("rejects an unknown state code at the state segment", () => {
    const result = decodeIdentifier("U62011ZZ2025PTC123456");
    expect(result.valid).toBe(false);
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0]).toMatchObject({ segment: "stateCode", code: "unknown_state_code" });
    expect(result.issues[0].message).toContain("ZZ");
  });

  it("rejects an invalid incorporation year (future year)", () => {
    const result = decodeIdentifier("U62011KA2099PTC123456");
    expect(result.valid).toBe(false);
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0]).toMatchObject({ segment: "incorporationYear", code: "invalid_year_range" });
  });

  it("rejects a non-numeric incorporation year", () => {
    const result = decodeIdentifier("U62011KA20X5PTC123456");
    expect(result.valid).toBe(false);
    expect(result.issues[0]).toMatchObject({ segment: "incorporationYear", code: "invalid_year_format" });
  });

  it("rejects an unknown company category code at the ownership segment", () => {
    const result = decodeIdentifier("U62011KA2025XYZ123456");
    expect(result.valid).toBe(false);
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0]).toMatchObject({ segment: "ownershipCode", code: "unknown_ownership_code" });
    expect(result.issues[0].message).toContain("XYZ");
  });

  it("rejects a registration number that is not six digits", () => {
    const result = decodeIdentifier("U62011KA2025PTC12345A");
    expect(result.valid).toBe(false);
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0]).toMatchObject({ segment: "registrationNumber", code: "invalid_registration_number" });
  });

  it("reports multiple segment problems independently", () => {
    const result = decodeIdentifier("X62011ZZ2025XYZ12345A");
    expect(result.valid).toBe(false);
    const segments = result.issues.map((i) => i.segment).sort();
    expect(segments).toEqual(["listingStatus", "ownershipCode", "registrationNumber", "stateCode"]);
  });

  it("validateCin does not mistake a wrong-length value for a valid CIN", () => {
    expect(validateCin("U62011KA2025PTC1234567").valid).toBe(false); // 22 chars
    expect(validateCin("").valid).toBe(false);
  });
});

describe("LLPIN validation", () => {
  it("accepts a valid-format LLPIN and returns structural breakdown only", () => {
    const result = decodeIdentifier(ILLUSTRATIVE_VALID_LLPIN);
    expect(result.type).toBe("LLPIN");
    expect(result.valid).toBe(true);
    expect(result.issues).toHaveLength(0);
    expect(result.cin).toBeUndefined();
    expect(result.llpin).toMatchObject({ prefix: "AAA", serial: "1234", formatted: ILLUSTRATIVE_VALID_LLPIN });
    expect(result.llpin!.note).toContain("does not encode state");
  });

  it("normalises lowercase LLPIN input", () => {
    const result = decodeIdentifier("  aab-9032 ");
    expect(result.type).toBe("LLPIN");
    expect(result.valid).toBe(true);
    expect(result.llpin!.formatted).toBe("AAB-9032");
  });

  it("rejects an LLPIN without a hyphen", () => {
    const result = decodeIdentifier("AAA1234");
    expect(result.type).toBe("LLPIN");
    expect(result.valid).toBe(false);
    expect(result.issues.map((i) => i.segment)).toContain("separator");
  });

  it("rejects an LLPIN with a non-letter prefix", () => {
    const result = decodeIdentifier("AA1-1234");
    expect(result.valid).toBe(false);
    expect(result.issues.map((i) => i.segment)).toEqual(["prefix"]);
  });

  it("rejects an LLPIN whose serial is not four digits", () => {
    const result = decodeIdentifier("AAA-12B4");
    expect(result.valid).toBe(false);
    expect(result.issues.map((i) => i.segment)).toEqual(["serial"]);
  });

  it("rejects an over-long LLPIN", () => {
    const result = decodeIdentifier("AAA-12345");
    expect(result.valid).toBe(false);
    expect(result.issues.map((i) => i.segment)).toContain("format");
    expect(result.issues.map((i) => i.segment)).toContain("serial");
  });

  it("never parses an LLPIN as a CIN", () => {
    const result = decodeIdentifier("AAB-9032");
    expect(result.type).toBe("LLPIN");
    expect(result.cin).toBeUndefined();
    expect(result.llpin).toBeDefined();
  });

  it("validateLlpin rejects empty input", () => {
    expect(validateLlpin("").valid).toBe(false);
  });
});

describe("type detection", () => {
  it("distinguishes CIN, LLPIN and unknown values", () => {
    expect(detectIdentifierType(DOCUMENTED_VALID_CIN)).toBe("CIN");
    expect(detectIdentifierType("AAA-1234")).toBe("LLPIN");
    expect(detectIdentifierType("NOT-AN-ID")).toBe("UNKNOWN");
    expect(detectIdentifierType("")).toBe("UNKNOWN");
  });

  it("flags values that are neither CIN nor LLPIN as unknown", () => {
    const result = decodeIdentifier("hello world");
    expect(result.type).toBe("UNKNOWN");
    expect(result.valid).toBe(false);
    expect(result.issues[0].code).toBe("unrecognised_identifier");
    expect(result.cin).toBeUndefined();
    expect(result.llpin).toBeUndefined();
  });
});

describe("batch decoding", () => {
  it("handles empty input with a zero summary", async () => {
    const empty = await decodeBatch("");
    expect(empty.results).toEqual([]);
    expect(empty.summary).toMatchObject({
      total: 0,
      valid: 0,
      invalid: 0,
      cinCount: 0,
      llpinCount: 0,
      duplicates: 0,
      unique: 0,
    });

    const blanks = await decodeBatch("   \n\n\t\n   ");
    expect(blanks.summary.total).toBe(0);
  });

  it("ignores blank lines and counts mixed CIN and LLPIN input correctly", async () => {
    const batch = await decodeBatch(
      [
        DOCUMENTED_VALID_CIN,
        "",
        "  aaa-1234  ",
        "   ",
        "U62011ZZ2025PTC123456",
        "not an identifier",
      ].join("\n"),
    );
    expect(batch.summary).toMatchObject({
      total: 4,
      valid: 2,
      invalid: 2,
      cinCount: 2,
      llpinCount: 1,
      unknownCount: 1,
    });
    expect(batch.results.map((r) => r.row)).toEqual([1, 2, 3, 4]);
    expect(batch.results[1].input).toBe("aaa-1234");
    expect(batch.results[1].normalized).toBe("AAA-1234");
  });

  it("detects duplicate entries (case-insensitive) and records their rows", async () => {
    const batch = await decodeBatch(
      [ILLUSTRATIVE_VALID_CIN, "  u62011ka2025ptc123456 ", ILLUSTRATIVE_VALID_LLPIN, "AAA-1234", "AAB-9032"].join("\n"),
    );
    expect(batch.summary.total).toBe(5);
    expect(batch.summary.unique).toBe(3);
    expect(batch.summary.duplicates).toBe(2);
    expect(batch.summary.valid).toBe(5);

    const first = batch.results[0];
    expect(first.duplicate).toEqual({ count: 2, firstRow: 1, rows: [1, 2] });
    expect(batch.results[1].duplicate?.rows).toEqual([1, 2]);

    const llpin = batch.results[2];
    expect(llpin.duplicate).toEqual({ count: 2, firstRow: 3, rows: [3, 4] });

    const unique = batch.results[4];
    expect(unique.duplicate).toBeUndefined();
  });

  it("handles a large batch (1000 identifiers) with progress callbacks", async () => {
    const lines: string[] = [];
    for (let i = 0; i < 500; i += 1) {
      lines.push(ILLUSTRATIVE_VALID_CIN);
      lines.push(ILLUSTRATIVE_VALID_LLPIN);
    }
    const progress: Array<[number, number]> = [];
    const batch = await decodeBatch(lines.join("\n"), {
      chunkSize: 100,
      onProgress: (processed, total) => progress.push([processed, total]),
    });

    expect(batch.summary.total).toBe(1000);
    expect(batch.results).toHaveLength(1000);
    expect(batch.summary.valid).toBe(1000);
    expect(batch.summary.cinCount).toBe(500);
    expect(batch.summary.llpinCount).toBe(500);
    expect(batch.summary.unique).toBe(2);
    expect(batch.summary.duplicates).toBe(998);
    expect(progress[0]).toEqual([0, 1000]);
    expect(progress[progress.length - 1]).toEqual([1000, 1000]);
    expect(progress.length).toBeGreaterThan(2);
  });

  it("handles hundreds of malformed identifiers without losing rows", async () => {
    const lines = Array.from({ length: 300 }, (_, i) => `BAD-IDENTIFIER-${i}`);
    const batch = await decodeBatch(lines.join("\n"), { chunkSize: 50 });
    expect(batch.summary.total).toBe(300);
    expect(batch.summary.invalid).toBe(300);
    expect(batch.results.every((r) => r.issues.length > 0)).toBe(true);
  });

  it("rejects batches above the maximum limit with a clear error", async () => {
    const lines = Array.from({ length: MAX_BATCH_IDENTIFIERS + 1 }, () => "AAA-1234");
    await expect(decodeBatch(lines.join("\n"))).rejects.toThrow(/limit is 5000/i);
  });
});

describe("result formatting and exports", () => {
  it("formats one CIN result as readable text", () => {
    const text = resultToText(decodeIdentifier(DOCUMENTED_VALID_CIN));
    expect(text).toContain("VALID FORMAT");
    expect(text).toContain("Karnataka");
    expect(text).toContain("Public Limited Company");
    expect(text).toContain("1981");
  });

  it("includes validation errors in the text summary", () => {
    const text = resultToText(decodeIdentifier("U62011ZZ2025PTC123456"));
    expect(text).toContain("INVALID FORMAT");
    expect(text).toContain("Unrecognised state code");
  });

  it("exports CSV with a header and one row per identifier", async () => {
    const batch = await decodeBatch(
      [DOCUMENTED_VALID_CIN, "AAA-1234", "U62011ZZ2025PTC123456", "AAA-1234"].join("\n"),
    );
    const csv = batchToCsv(batch);
    const rows = csv.split("\r\n");
    expect(rows[0]).toBe(CSV_HEADERS.join(","));
    expect(rows).toHaveLength(1 + 4);
    expect(rows[1]).toContain(DOCUMENTED_VALID_CIN);
    expect(rows[1]).toContain("Valid format");
    expect(rows[3]).toContain("Unrecognised state code");
    expect(rows[0]).toContain("Duplicate count");
    expect(rows[4]).toContain(",2,2 4,");
  });

  it("builds a plain-text batch report containing every result", async () => {
    const batch = await decodeBatch([DOCUMENTED_VALID_CIN, "BROKEN"].join("\n"));
    const text = batchToText(batch);
    expect(text).toContain(`Total identifiers: 2`);
    expect(text).toContain(DOCUMENTED_VALID_CIN);
    expect(text).toContain("BROKEN");
    expect(text).toContain("Format validation only");
  });

  it("sanitises filenames safely", () => {
    expect(sanitizeFilename("Tata Consultancy Services: Report/2026? *")).toBe("Tata_Consultancy_Services_Report2026");
    expect(sanitizeFilename("   ")).toBe("CINOVA_Report");
  });
});
