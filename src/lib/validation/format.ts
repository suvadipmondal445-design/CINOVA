import type { DecodeBatchResult, DecodedIdentifier } from "../../types/corporate";

export const FORMAT_DISCLAIMER =
  "Format validation only. CINOVA checks the structure of the identifier and does not confirm that the company or LLP is registered with the Ministry of Corporate Affairs (MCA).";

/** Convert one decoded identifier to a readable text block. */
export function resultToText(result: DecodedIdentifier): string {
  const lines: string[] = [];
  lines.push(`#${result.row} · ${result.type} · ${result.valid ? "VALID FORMAT" : "INVALID FORMAT"}`);
  lines.push(`Identifier: ${result.normalized || "(empty)"}`);

  if (result.cin) {
    const c = result.cin;
    lines.push(`Listing status: ${c.listingStatus.valid ? `${c.listingStatus.code} — ${c.listingStatus.label}` : c.listingStatus.raw || "—"}`);
    lines.push(
      `Industry code: ${c.industryCode.code || "—"}${c.industryCode.label ? ` — ${c.industryCode.label}` : c.industryCode.divisionLabel ? ` — ${c.industryCode.divisionLabel}` : ""}`,
    );
    lines.push(`State: ${c.stateCode.code || "—"}${c.stateCode.state ? ` — ${c.stateCode.state}` : ""}`);
    lines.push(`Incorporation year: ${c.incorporationYear.raw || "—"}`);
    lines.push(
      `Company category: ${c.ownershipCode.code || "—"}${c.ownershipCode.label ? ` — ${c.ownershipCode.label}` : ""}`,
    );
    lines.push(`Registration number: ${c.registrationNumber.raw || "—"}`);
  } else if (result.llpin) {
    lines.push(`LLPIN prefix: ${result.llpin.prefix || "—"}`);
    lines.push(`LLPIN serial: ${result.llpin.serial || "—"}`);
    lines.push(`Note: ${result.llpin.note}`);
  }

  if (result.duplicate) {
    lines.push(
      `Duplicate: appears ${result.duplicate.count} times (rows ${result.duplicate.rows.join(", ")}).`,
    );
  }

  if (result.issues.length > 0) {
    lines.push("Validation errors:");
    for (const issue of result.issues) lines.push(`- ${issue.message}`);
  }

  lines.push(`Summary: ${result.summary}`);
  return lines.join("\n");
}

/** Batch summary + every result as plain text (useful for "Copy summary"). */
export function batchToText(batch: DecodeBatchResult): string {
  const s = batch.summary;
  const lines: string[] = [
    "CINOVA — CIN & LLPIN Decode Report",
    `Generated: ${batch.generatedAt}`,
    "",
    `Total identifiers: ${s.total}`,
    `Valid formats: ${s.valid}`,
    `Invalid formats: ${s.invalid}`,
    `CIN count: ${s.cinCount}`,
    `LLPIN count: ${s.llpinCount}`,
    `Duplicate rows (beyond first occurrence): ${s.duplicates}`,
    "",
  ];
  for (const result of batch.results) {
    lines.push(resultToText(result));
    lines.push("");
  }
  lines.push(FORMAT_DISCLAIMER);
  return lines.join("\n");
}

function csvCell(value: string | number | boolean | null | undefined): string {
  const text = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export const CSV_HEADERS = [
  "Row",
  "Input",
  "Normalised",
  "Type",
  "Format status",
  "Valid",
  "Listing status",
  "Industry code",
  "Industry description",
  "State code",
  "State",
  "Incorporation year",
  "Company category code",
  "Company category",
  "Registration number",
  "LLPIN prefix",
  "LLPIN serial",
  "Errors",
  "Duplicate count",
  "Duplicate rows",
  "Summary",
] as const;

/** Build a CSV export for a batch. Always includes every row, valid or invalid. */
export function batchToCsv(batch: DecodeBatchResult): string {
  const rows: string[] = [CSV_HEADERS.map(csvCell).join(",")];

  for (const r of batch.results) {
    const c = r.cin;
    rows.push(
      [
        r.row,
        r.input,
        r.normalized,
        r.type,
        r.valid ? "Valid format" : "Invalid format",
        r.valid ? "Yes" : "No",
        c ? `${c.listingStatus.code}${c.listingStatus.valid ? ` - ${c.listingStatus.label}` : ""}` : "",
        c?.industryCode.code ?? "",
        c
          ? c.industryCode.label ?? c.industryCode.divisionLabel ?? ""
          : "",
        c?.stateCode.code ?? "",
        c?.stateCode.state ?? "",
        c?.incorporationYear.raw ?? "",
        c?.ownershipCode.code ?? "",
        c?.ownershipCode.label ?? "",
        c?.registrationNumber.raw ?? "",
        r.llpin?.prefix ?? "",
        r.llpin?.serial ?? "",
        r.issues.map((issue) => issue.message).join(" | "),
        r.duplicate?.count ?? "",
        r.duplicate ? r.duplicate.rows.join(" ") : "",
        r.summary,
      ]
        .map(csvCell)
        .join(","),
    );
  }

  return rows.join("\r\n");
}

/** Make a filename safe on Windows, macOS, Linux and mobile browsers. */
export function sanitizeFilename(name: string, fallback = "CINOVA_Report"): string {
  const cleaned = name
    .normalize("NFKD")
    .replace(/[^\w\s.-]/g, "")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^[._-]+|[._-]+$/g, "")
    .slice(0, 90);
  return cleaned || fallback;
}

/** ISO date (YYYY-MM-DD) used in report filenames. */
export function isoDateStamp(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Human-friendly date + time for report generation stamps. */
export function formatDateTime(iso: string | Date): string {
  const date = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(date.getTime())) return "Date not available";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
