import { describe, expect, it } from "vitest";
import { zipSync, strToU8 } from "fflate";
import {
  buildRegistryIndex,
  classifyLegalStatus,
  verifyAiExtractedIdentifier,
  verifyIdentifier,
} from "../lib/verification/engine";
import { normalizeStrictIdentifier } from "../lib/verification/normalize";
import { extractIdentifierCandidates } from "../lib/verification/ocr-extract";
import type { RegistryMetadata, RegistryRecord } from "../lib/verification/schemas";
import { parseRegistryBuffer, parseRegistryCsvText, parseRegistryJsonText } from "../lib/registry/parser";

/*
 * TEST-ONLY SYNTHETIC GROUND-TRUTH BENCHMARK DATASET
 * ---------------------------------------------------
 * All identifiers below are generated deterministically inside this test file
 * solely to benchmark exact-match verification, normalization, conflict handling,
 * and zero false-positive rates. None of these synthetic fixture records is
 * included in production code or claimed to represent real registered entities.
 *
 * Snapshot date: 2026-12-01 (fresh relative to fixed test clock 2026-12-27)
 */

const FIXED_NOW_MS = Date.parse("2026-12-27T12:00:00Z");
const SNAPSHOT_DATE = "2026-12-01";
const STALE_SNAPSHOT_DATE = "2025-01-01";

function pad(n: number, len: number): string {
  return String(n).padStart(len, "0");
}

function makeCin(idx: number, listing: "L" | "U", state: string, year: number, cat: string, reg: number): string {
  return `${listing}${pad(62000 + (idx % 99), 5)}${state}${year}${cat}${pad(reg, 6)}`;
}

function makeLlpin(idx: number): string {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // 24 letters -> >13k combos
  const a = letters[Math.floor(idx / 576) % letters.length];
  const b = letters[Math.floor(idx / 24) % letters.length];
  const c = letters[idx % letters.length];
  return `${a}${b}${c}-${pad(1000 + idx, 4)}`;
}

function buildFixtureDataset() {
  const activeCins: RegistryRecord[] = [];
  const activeLlpins: RegistryRecord[] = [];
  const inactiveRecords: RegistryRecord[] = [];

  const states = ["MH", "KA", "DL", "WB", "TN", "GJ", "TG", "HR", "UP", "RJ"];
  const inactiveStatuses = [
    "Strike Off",
    "Dissolved",
    "Under Process of Striking Off",
    "Inactive",
    "Dormant",
    "Amalgamated",
    "Liquidated",
    "Converted to LLP",
  ];

  // 200 active CIN records
  for (let i = 0; i < 200; i += 1) {
    const cin = makeCin(i, i % 4 === 0 ? "L" : "U", states[i % states.length], 2000 + (i % 25), i % 3 === 0 ? "PLC" : "PTC", 100000 + i);
    activeCins.push({
      identifier: cin,
      displayIdentifier: cin,
      registeredName: `Fixture Active Company ${i + 1} Limited`,
      entityType: "Company",
      legalStatus: i % 5 === 0 ? "Active Compliant" : "Active",
      incorporationDate: `${2000 + (i % 25)}-04-01`,
      registrationState: states[i % states.length],
      roc: "ROC Test",
      source: "Synthetic Test Snapshot",
      sourceRecordId: `SYN-CIN-${i + 1}`,
      sourceUpdatedAt: SNAPSHOT_DATE,
      datasetVersion: "bench-1.0",
    });
  }

  // 200 active LLPIN records
  for (let i = 0; i < 200; i += 1) {
    const display = makeLlpin(i);
    activeLlpins.push({
      identifier: display.replace("-", ""),
      displayIdentifier: display,
      registeredName: `Fixture Active LLP ${i + 1}`,
      entityType: "LLP",
      legalStatus: "Active",
      incorporationDate: "2019-06-15",
      registrationState: null,
      roc: "ROC Test",
      source: "Synthetic Test Snapshot",
      sourceRecordId: `SYN-LLP-${i + 1}`,
      sourceUpdatedAt: SNAPSHOT_DATE,
      datasetVersion: "bench-1.0",
    });
  }

  // 100 inactive / historical entities (50 CIN + 50 LLPIN)
  for (let i = 0; i < 100; i += 1) {
    if (i < 50) {
      const cin = makeCin(i, "U", states[i % states.length], 1995 + (i % 20), "PTC", 800000 + i);
      inactiveRecords.push({
        identifier: cin,
        displayIdentifier: cin,
        registeredName: `Fixture Historical Company ${i + 1} Private Limited`,
        entityType: "Company",
        legalStatus: inactiveStatuses[i % inactiveStatuses.length],
        incorporationDate: `${1995 + (i % 20)}-01-10`,
        registrationState: states[i % states.length],
        roc: "ROC Test",
        source: "Synthetic Test Snapshot",
        sourceRecordId: `SYN-INACT-${i + 1}`,
        sourceUpdatedAt: SNAPSHOT_DATE,
        datasetVersion: "bench-1.0",
      });
    } else {
      const display = makeLlpin(400 + i);
      inactiveRecords.push({
        identifier: display.replace("-", ""),
        displayIdentifier: display,
        registeredName: `Fixture Historical LLP ${i + 1}`,
        entityType: "LLP",
        legalStatus: inactiveStatuses[i % inactiveStatuses.length],
        incorporationDate: "2015-03-20",
        registrationState: null,
        roc: "ROC Test",
        source: "Synthetic Test Snapshot",
        sourceRecordId: `SYN-INACT-${i + 1}`,
        sourceUpdatedAt: SNAPSHOT_DATE,
        datasetVersion: "bench-1.0",
      });
    }
  }

  const allRecords = [...activeCins, ...activeLlpins, ...inactiveRecords];
  const built = buildRegistryIndex(allRecords);

  const metadata: RegistryMetadata = {
    datasetId: "bench_ds_1",
    datasetName: "Benchmark Synthetic Snapshot",
    datasetVersion: "bench-1.0",
    sourceName: "Synthetic Test Snapshot",
    sourceUpdatedAt: SNAPSHOT_DATE,
    importedAt: "2026-12-27T10:00:00Z",
    recordCount: built.index.size,
    activeCount: built.activeCount,
    inactiveCount: built.inactiveCount,
    conflictCount: built.conflictCount,
    rejectedCount: 0,
    isComplete: true,
    fileName: "benchmark.json",
    format: "json",
    storageBackend: "memory",
  };

  // 200 structurally valid nonexistent identifiers (100 CIN + 100 LLPIN)
  const nonexistent: string[] = [];
  for (let i = 0; i < 100; i += 1) {
    nonexistent.push(makeCin(i, "U", states[i % states.length], 2022, "PTC", 950000 + i));
  }
  for (let i = 0; i < 100; i += 1) {
    nonexistent.push(makeLlpin(900 + i));
  }

  // 150 malformed identifiers
  const malformed: string[] = [];
  for (let i = 0; i < 150; i += 1) {
    if (i < 50) malformed.push(`X62011MH2020PTC${pad(i, 6)}`); // bad listing char
    else if (i < 100) malformed.push(`U62011ZZ2020PTC${pad(i, 6)}`); // invalid state code
    else malformed.push(`AA-${pad(1000 + i, 4)}`); // short LLPIN prefix
  }

  // 150 visually similar identifiers (single-char / O↔0 / I↔1 / S↔5 / B↔8 perturbations)
  const similar: string[] = [];
  for (let i = 0; i < 150; i += 1) {
    if (i < 75) {
      const base = activeCins[i].identifier;
      // Swap last digit to a different digit (still structurally valid, NEVER an exact match!)
      const last = base[base.length - 1];
      const next = last === "9" ? "0" : String(Number(last) + 1);
      similar.push(`${base.slice(0, -1)}${next}`);
    } else if (i < 120) {
      // Single-digit OCR drift on LLPIN
      const base = activeLlpins[i - 75].displayIdentifier;
      const last = base[base.length - 1];
      const next = last === "9" ? "0" : String(Number(last) + 1);
      similar.push(`${base.slice(0, -1)}${next}`);
    } else {
      // O/0 or I/1/S/B substitution inside numeric segment -> INVALID_FORMAT (never auto-repaired!)
      const base = activeCins[i - 120].identifier;
      similar.push(`${base.slice(0, 15)}O${base.slice(16)}`);
    }
  }

  return { activeCins, activeLlpins, inactiveRecords, nonexistent, malformed, similar, index: built.index, metadata };
}

describe("1,000-identifier verification benchmark", () => {
  it("achieves zero false positives and 100% exact-match accuracy across all 1,000 labeled identifiers", () => {
    const f = buildFixtureDataset();
    expect(f.activeCins).toHaveLength(200);
    expect(f.activeLlpins).toHaveLength(200);
    expect(f.nonexistent).toHaveLength(200);
    expect(f.malformed).toHaveLength(150);
    expect(f.similar).toHaveLength(150);
    expect(f.inactiveRecords).toHaveLength(100);

    const start = performance.now();
    let falsePositives = 0;
    let falseNegatives = 0;
    let nameMatches = 0;
    let statusMatches = 0;

    // 200 active CINs -> VERIFIED
    for (const rec of f.activeCins) {
      const res = verifyIdentifier(rec.identifier.toLowerCase(), f.index, f.metadata, { nowMs: FIXED_NOW_MS });
      if (res.verificationStatus !== "VERIFIED") falseNegatives += 1;
      if (res.registeredName === rec.registeredName) nameMatches += 1;
      if (res.legalStatus === rec.legalStatus) statusMatches += 1;
    }

    // 200 active LLPINs (with hyphen and lowercase) -> VERIFIED
    for (const rec of f.activeLlpins) {
      const res = verifyIdentifier(`  ${rec.displayIdentifier.toLowerCase()}  `, f.index, f.metadata, { nowMs: FIXED_NOW_MS });
      if (res.verificationStatus !== "VERIFIED") falseNegatives += 1;
      if (res.normalizedIdentifier !== rec.identifier) falseNegatives += 1;
      if (res.registeredName === rec.registeredName) nameMatches += 1;
      if (res.legalStatus === rec.legalStatus) statusMatches += 1;
    }

    // 100 inactive/historical -> INACTIVE (NOT INVALID, NOT VERIFIED as active)
    for (const rec of f.inactiveRecords) {
      const res = verifyIdentifier(rec.displayIdentifier, f.index, f.metadata, { nowMs: FIXED_NOW_MS });
      if (res.verificationStatus !== "INACTIVE") falseNegatives += 1;
      if (res.registeredName === rec.registeredName) nameMatches += 1;
      if (res.legalStatus === rec.legalStatus) statusMatches += 1;
    }

    // 200 structurally valid nonexistent -> NOT_FOUND (never VERIFIED, registeredName === null)
    for (const id of f.nonexistent) {
      const res = verifyIdentifier(id, f.index, f.metadata, { nowMs: FIXED_NOW_MS });
      if (res.verificationStatus === "VERIFIED" || res.registeredName !== null) falsePositives += 1;
      expect(res.verificationStatus).toBe("NOT_FOUND");
    }

    // 150 malformed -> INVALID_FORMAT (never VERIFIED, never NOT_FOUND)
    for (const id of f.malformed) {
      const res = verifyIdentifier(id, f.index, f.metadata, { nowMs: FIXED_NOW_MS });
      if (res.verificationStatus === "VERIFIED" || res.registeredName !== null) falsePositives += 1;
      expect(res.verificationStatus).toBe("INVALID_FORMAT");
    }

    // 150 visually similar -> NEVER VERIFIED, NEVER substituted
    for (const id of f.similar) {
      const res = verifyIdentifier(id, f.index, f.metadata, { nowMs: FIXED_NOW_MS });
      if (res.verificationStatus === "VERIFIED" || res.registeredName !== null) falsePositives += 1;
      expect(["NOT_FOUND", "INVALID_FORMAT"]).toContain(res.verificationStatus);
    }

    const elapsedMs = performance.now() - start;

    expect(falsePositives).toBe(0);
    expect(falseNegatives).toBe(0);
    expect(nameMatches).toBe(500);
    expect(statusMatches).toBe(500);
    expect(elapsedMs).toBeLessThan(3000);
  });
});

describe("strict verification edge cases", () => {
  it("normalizes separators strictly while flagging O/0, I/1, S/5, B/8 without mutation", () => {
    const llpinNorm = normalizeStrictIdentifier("  aab-1234 ");
    expect(llpinNorm.originalInput).toBe("  aab-1234 ");
    expect(llpinNorm.normalizedIdentifier).toBe("AAB1234");
    expect(llpinNorm.ambiguousCharacters).toHaveLength(0);

    const confused = normalizeStrictIdentifier("U62O11KA2O21PTC123456");
    expect(confused.normalizedIdentifier).toBe("U62O11KA2O21PTC123456"); // NEVER replaced with 0!
    expect(confused.ambiguousCharacters.length).toBeGreaterThan(0);
  });

  it("classifies missing, incomplete, and stale datasets as UNVERIFIED (never NOT_FOUND or VERIFIED)", () => {
    const f = buildFixtureDataset();
    const realCin = f.activeCins[0].identifier;
    const missingCin = f.nonexistent[0];

    // Missing dataset
    const noDs = verifyIdentifier(realCin, null, null, { nowMs: FIXED_NOW_MS });
    expect(noDs.verificationStatus).toBe("UNVERIFIED");
    expect(noDs.registeredName).toBeNull();

    // Incomplete dataset
    const partialMeta: RegistryMetadata = { ...f.metadata, isComplete: false };
    const partialMiss = verifyIdentifier(missingCin, f.index, partialMeta, { nowMs: FIXED_NOW_MS });
    expect(partialMiss.verificationStatus).toBe("UNVERIFIED");

    // Stale dataset
    const staleMeta: RegistryMetadata = { ...f.metadata, sourceUpdatedAt: STALE_SNAPSHOT_DATE };
    const staleHit = verifyIdentifier(realCin, f.index, staleMeta, { nowMs: FIXED_NOW_MS });
    expect(staleHit.verificationStatus).toBe("UNVERIFIED");
    expect(staleHit.registeredName).toBeNull();
  });

  it("flags conflicting duplicate records as CONFLICT and collapses identical duplicates", () => {
    const base: RegistryRecord = {
      identifier: "AAB1234",
      displayIdentifier: "AAB-1234",
      registeredName: "Alpha Advisory LLP",
      entityType: "LLP",
      legalStatus: "Active",
      incorporationDate: null,
      registrationState: null,
      roc: null,
      source: "Source A",
      sourceRecordId: "1",
      sourceUpdatedAt: SNAPSHOT_DATE,
      datasetVersion: "v1",
    };

    // Identical duplicate -> clean VERIFIED
    const cleanBuilt = buildRegistryIndex([base, { ...base }]);
    expect(cleanBuilt.conflictCount).toBe(0);

    // Conflicting duplicate -> CONFLICT with registeredName: null
    const conflictBuilt = buildRegistryIndex([base, { ...base, registeredName: "Different Name LLP", source: "Source B" }]);
    expect(conflictBuilt.conflictCount).toBe(1);
    const meta: RegistryMetadata = {
      datasetId: "ds",
      datasetName: "Test",
      datasetVersion: "v1",
      sourceName: "Test",
      sourceUpdatedAt: SNAPSHOT_DATE,
      importedAt: "2026-12-27T10:00:00Z",
      recordCount: conflictBuilt.index.size,
      activeCount: conflictBuilt.activeCount,
      inactiveCount: conflictBuilt.inactiveCount,
      conflictCount: conflictBuilt.conflictCount,
      rejectedCount: 0,
      isComplete: true,
      fileName: "test.json",
      format: "json",
      storageBackend: "memory",
    };
    const res = verifyIdentifier("AAB-1234", conflictBuilt.index, meta, { nowMs: FIXED_NOW_MS });
    expect(res.verificationStatus).toBe("CONFLICT");
    expect(res.registeredName).toBeNull();
    expect(res.conflictDetails?.length).toBe(2);
  });

  it("rejects Groq hallucination attempts and enforces Zod schema on AI extraction", () => {
    const f = buildFixtureDataset();
    // AI supplies a fake/malformed payload -> rejected cleanly
    const bad = verifyAiExtractedIdentifier({ company: "Invented Corp Ltd" }, f.index, f.metadata, { nowMs: FIXED_NOW_MS });
    expect(bad.extractionValid).toBe(false);
    expect(bad.needsManualReview).toBe(true);
    expect(bad.result).toBeNull();

    // AI claims 0.99 extraction confidence for a nonexistent LLPIN -> still NOT_FOUND, registeredName null!
    const hallucination = verifyAiExtractedIdentifier(
      {
        extracted_identifier: "ZZZ-9999",
        identifier_type: "LLPIN",
        extraction_confidence: 0.99,
        needs_manual_review: false,
      },
      f.index,
      f.metadata,
      { nowMs: FIXED_NOW_MS },
    );
    expect(hallucination.extractionValid).toBe(true);
    expect(hallucination.result?.verificationStatus).toBe("NOT_FOUND");
    expect(hallucination.result?.registeredName).toBeNull();
  });

  it("extracts OCR identifier candidates and flags ambiguous characters for manual review", () => {
    const text = "Check CIN U62O11KA2O21PTC123456 and LLPIN AAB-1234, ignore FY-2025.";
    const candidates = extractIdentifierCandidates(text);
    expect(candidates.map((c) => c.normalizedIdentifier)).toEqual(["U62O11KA2O21PTC123456", "AAB1234"]);
    expect(candidates[0].needsManualReview).toBe(true);
    expect(candidates[0].ambiguousCharacters.length).toBeGreaterThan(0);
    expect(candidates[1].needsManualReview).toBe(false);
  });

  it("parses CSV, JSON, and ZIP registry files and rejects malformed rows", () => {
    const opts = {
      datasetName: "Test",
      datasetVersion: "1.0",
      sourceName: "Authorized Test CSV",
      sourceUpdatedAt: SNAPSHOT_DATE,
      isComplete: true,
    };

    const csv = [
      "CIN,CompanyName,CompanyStatus,State",
      'L85110KA1981PLC013115,"Example Corp, Limited",Active,Karnataka',
      "BAD-ROW-123,Broken Co,Active,Delhi",
      "U62011MH2020PTC123456,,Active,Maharashtra",
    ].join("\n");
    const csvRes = parseRegistryCsvText(csv, "test.csv", opts);
    expect(csvRes.records).toHaveLength(1);
    expect(csvRes.records[0].registeredName).toBe("Example Corp, Limited");
    expect(csvRes.rejectedCount).toBe(2);

    const jsonText = JSON.stringify([
      { llpin: "AAB-1234", entity_name: "Sample Advisory LLP", status: "Strike Off" },
      { llpin: "12-34", entity_name: "Bad LLP", status: "Active" },
    ]);
    const jsonRes = parseRegistryJsonText(jsonText, "test.json", opts);
    expect(jsonRes.records).toHaveLength(1);
    expect(classifyLegalStatus(jsonRes.records[0].legalStatus)).toBe("inactive");
    expect(jsonRes.rejectedCount).toBe(1);

    const zipped = zipSync({ "data.csv": strToU8(csv), "llps.json": strToU8(jsonText) });
    const zipBuffer = zipped.buffer.slice(zipped.byteOffset, zipped.byteOffset + zipped.byteLength) as ArrayBuffer;
    const zipRes = parseRegistryBuffer(zipBuffer, "bundle.zip", opts);
    expect(zipRes.format).toBe("zip");
    expect(zipRes.records).toHaveLength(2);
    expect(zipRes.rejectedCount).toBe(3);
  });
});
