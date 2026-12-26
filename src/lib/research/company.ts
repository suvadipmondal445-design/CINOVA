import type { CompanyResearch } from "../../types/research";

/**
 * Stable key that ties a report and a Copilot conversation to one company.
 * Conversations are stored per key so different companies never mix.
 */
export function companyKeyForReport(report: CompanyResearch): string {
  const cin =
    report.identity.cin ??
    (report.decode?.valid && report.decode.type === "CIN" ? report.decode.normalized : null);
  if (cin) return `cin:${cin.toLowerCase()}`;

  const llpin =
    report.identity.llpin ??
    (report.decode?.valid && report.decode.type === "LLPIN" ? report.decode.normalized : null);
  if (llpin) return `llpin:${llpin.toLowerCase()}`;

  const name = (report.identity.name ?? report.query).trim().toLowerCase().slice(0, 100);
  return `name:${name || "unknown"}`;
}

/** Name shown in headers, chat and PDF filenames. */
export function reportDisplayName(report: CompanyResearch): string {
  if (report.identity.name) return report.identity.name;
  if (report.identity.cin) return `Company ${report.identity.cin}`;
  if (report.identity.llpin) return `LLP ${report.identity.llpin}`;
  if (report.decode?.normalized) return report.decode.normalized;
  return report.query || "Company research";
}

/** True when the report contains no research content at all (no match). */
export function isEmptyResearch(report: CompanyResearch): boolean {
  return (
    report.mode === "web" &&
    !report.identity.name &&
    !report.overview &&
    !report.whatItDoes &&
    report.sources.length === 0 &&
    report.history.length === 0 &&
    report.financials.years.length === 0 &&
    report.directors.length === 0
  );
}

export function modeLabel(mode: CompanyResearch["mode"]): string {
  if (mode === "web") return "Web research + AI";
  if (mode === "supplied") return "Supplied documents + AI";
  return "Fallback (no AI research)";
}
