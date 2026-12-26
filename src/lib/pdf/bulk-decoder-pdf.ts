import type { DecodeBatchResult, DecodedIdentifier } from "../../types/corporate";
import { FORMAT_DISCLAIMER, formatDateTime, isoDateStamp, sanitizeFilename } from "../validation";
import { PdfBuilder, PDF_COLORS } from "./pdf-kit";

const SEGMENT_LABELS: Array<{ key: keyof NonNullable<DecodedIdentifier["cin"]>; label: string }> = [
  { key: "listingStatus", label: "Listing status (char 1)" },
  { key: "industryCode", label: "Industry code (chars 2–6)" },
  { key: "stateCode", label: "State / jurisdiction (chars 7–8)" },
  { key: "incorporationYear", label: "Incorporation year (chars 9–12)" },
  { key: "ownershipCode", label: "Company category (chars 13–15)" },
  { key: "registrationNumber", label: "Registration number (chars 16–21)" },
];

function cinSegmentRows(result: DecodedIdentifier): string[][] {
  if (!result.cin) return [];
  const c = result.cin;
  const decodedText = {
    listingStatus: c.listingStatus.valid ? `${c.listingStatus.code} — ${c.listingStatus.label}` : `Invalid: ${c.listingStatus.raw || "blank"}`,
    industryCode: c.industryCode.valid
      ? `${c.industryCode.code} — ${c.industryCode.label ?? c.industryCode.divisionLabel ?? "NIC division"}${c.industryCode.matchedCurated ? "" : " (division level)"}`
      : `Invalid: ${c.industryCode.raw || "blank"}`,
    stateCode: c.stateCode.valid
      ? `${c.stateCode.code} — ${c.stateCode.state}${c.stateCode.alias && c.stateCode.canonicalCode ? ` (alias; canonical ${c.stateCode.canonicalCode})` : ""}`
      : `Invalid: ${c.stateCode.raw || "blank"}`,
    incorporationYear: c.incorporationYear.valid ? `${c.incorporationYear.year}` : `Invalid: ${c.incorporationYear.raw || "blank"}`,
    ownershipCode: c.ownershipCode.valid
      ? `${c.ownershipCode.code} — ${c.ownershipCode.label ?? "recognised code"}`
      : `Invalid: ${c.ownershipCode.raw || "blank"}`,
    registrationNumber: c.registrationNumber.valid ? `${c.registrationNumber.number}` : `Invalid: ${c.registrationNumber.raw || "blank"}`,
  };
  return SEGMENT_LABELS.map(({ key, label }) => {
    const segment = c[key];
    return [label, segment.raw || "—", decodedText[key], segment.valid ? "Valid" : "Invalid"];
  });
}

function buildPdf(batch: DecodeBatchResult): PdfBuilder {
  const s = batch.summary;
  const dateStamp = isoDateStamp(new Date());
  const filename = `CINOVA_Bulk_Decoder_Report_${sanitizeFilename(dateStamp)}.pdf`;

  const builder = new PdfBuilder({
    title: "CINOVA Bulk Decoder Report",
    subject: "CIN and LLPIN structural decode report",
    filename,
    headerLabel: `Bulk Decoder Report · ${dateStamp}`,
  });

  builder.drawCover({
    kicker: "Bulk Decoder Report",
    title: "CIN & LLPIN Decode Report",
    subtitle: "A complete segment-by-segment decode of every identifier in the batch, including invalid entries and duplicates.",
    meta: [
      { label: "Total identifiers checked", value: String(s.total) },
      { label: "Valid / invalid formats", value: `${s.valid} valid · ${s.invalid} invalid` },
      { label: "CIN / LLPIN count", value: `${s.cinCount} CIN · ${s.llpinCount} LLPIN${s.unknownCount ? ` · ${s.unknownCount} unrecognised` : ""}` },
      { label: "Unique identifiers / duplicates", value: `${s.unique} unique · ${s.duplicates} duplicate row(s)` },
      { label: "Report generated", value: formatDateTime(batch.generatedAt) },
    ],
    note: FORMAT_DISCLAIMER,
  });

  builder.addPage();

  builder.heading("Report summary", 1);
  builder.table(
    ["Metric", "Count"],
    [
      ["Total identifiers checked", String(s.total)],
      ["Unique identifiers", String(s.unique)],
      ["Duplicate rows (beyond first occurrence)", String(s.duplicates)],
      ["Valid formats", String(s.valid)],
      ["Invalid formats", String(s.invalid)],
      ["CIN identifiers", String(s.cinCount)],
      ["LLPIN identifiers", String(s.llpinCount)],
      ["Unrecognised identifiers", String(s.unknownCount)],
    ],
    { widths: [0.7, 0.3], fontSize: 9 },
  );

  builder.noticeBox(
    "Important: format validation only",
    `${FORMAT_DISCLAIMER} A format-valid CIN or LLPIN is not proof that the company or LLP exists, is active, or has the details shown. Check official MCA master data for registration details.`,
  );

  builder.noticeBox(
    "How to read this report",
    "Each entry shows the identifier, type, format status and exact validation errors. For a CIN, all six segments are decoded. For an LLPIN, only the structural breakdown is shown: an LLPIN is a serial number and does not encode state, year, listing status or ownership type. Duplicate rows are kept in the report and marked with their row numbers.",
  );

  builder.heading(`Detailed results (${batch.results.length})`, 1);

  for (const result of batch.results) {
    // Keep each entry together where possible.
    builder.ensureSpace(result.cin ? 190 : 130);

    builder.heading(`#${result.row} · ${result.normalized || "(empty)"} — ${result.type} · ${result.valid ? "VALID FORMAT" : "INVALID FORMAT"}`, 2);

    builder.keyValue(
      [
        ["Identifier as entered", result.input],
        ["Normalised value", result.normalized],
        ["Identifier type", result.type === "UNKNOWN" ? "Not a recognised CIN or LLPIN" : result.type],
        ["Format status", result.valid ? "Valid format" : "Invalid format"],
        ["Summary", result.summary],
        [
          "Duplicate entry",
          result.duplicate
            ? `Appears ${result.duplicate.count} times (rows ${result.duplicate.rows.join(", ")}). First occurrence: row ${result.duplicate.firstRow}.`
            : "No duplicate",
        ],
      ],
      { labelWidth: 140, emptyText: "Not available" },
    );

    if (result.cin) {
      builder.heading("CIN segment breakdown", 3);
      builder.table(["Segment", "Value", "Decoded meaning", "Status"], cinSegmentRows(result), {
        widths: [0.3, 0.16, 0.44, 0.1],
        fontSize: 8,
      });
      builder.paragraph(
        "The industry code is the NIC activity recorded at incorporation under the classification in use at that time. It is not a complete description of current business activity.",
        { size: 7.8, style: "italic", color: PDF_COLORS.gray, after: 4 },
      );
    } else if (result.llpin) {
      builder.heading("LLPIN structural breakdown", 3);
      builder.table(
        ["Part", "Value", "Note"],
        [
          ["Letter prefix (chars 1–3)", result.llpin.prefix || "—", "Three letters"],
          ["Separator (char 4)", "-", "Hyphen required between prefix and serial"],
          ["Serial (chars 5–8)", result.llpin.serial || "—", "Four digits"],
        ],
        { widths: [0.3, 0.2, 0.5], fontSize: 8 },
      );
      builder.paragraph(result.llpin.note, { size: 8, style: "italic", color: PDF_COLORS.gray, after: 4 });
    }

    if (result.issues.length > 0) {
      builder.heading("Validation errors", 3);
      builder.bullets(
        result.issues.map((issue) => `[${issue.segment}] ${issue.message}`),
        "No validation errors.",
        { size: 8.6 },
      );
    }

    builder.divider();
  }

  builder.heading("Data limitations", 1);
  builder.bullets([
    "CINOVA validates identifier structure and decodes documented segments. It does not perform MCA registration verification.",
    "State aliases and newer registrar-jurisdiction codes are accepted with a note, based on CINOVA's reference tables.",
    "Company category codes are based on published references. Rare or newly introduced codes may not be listed.",
    "NIC industry codes describe the activity recorded at incorporation and may follow older NIC versions.",
    "Official status, directors, charges and filings must be checked on the MCA master data portal: https://www.mca.gov.in/content/mca/global/en/mca/master-data.html",
  ]);

  return builder;
}

/** Generate and download the bulk decoder PDF. Throws on missing data. */
export function downloadBulkDecoderPdf(batch: DecodeBatchResult): { filename: string; pages: number } {
  if (!batch || batch.results.length === 0) {
    throw new Error("There are no decoded results to export. Decode at least one identifier first.");
  }
  const builder = buildPdf(batch);
  builder.save();
  return { filename: builder.options.filename, pages: builder.getPageCount() };
}

export function getBulkDecoderPdfFilename(): string {
  return `CINOVA_Bulk_Decoder_Report_${isoDateStamp(new Date())}.pdf`;
}
