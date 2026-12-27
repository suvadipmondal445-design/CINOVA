import type { CompanyResearch, FinancialPoint, ResearchSource } from "../../types/research";
import type { CopilotReportEntry } from "../../types/chat";
import { formatDateTime, sanitizeFilename } from "../validation";
import { modeLabel, reportDisplayName } from "../research/company";
import { PdfBuilder, PDF_COLORS, formatIndianNumber } from "./pdf-kit";

export const NOT_AVAILABLE = "Not publicly disclosed";
export const NOT_IN_SOURCES = "Not publicly disclosed in retrieved web sources. Check MCA master data or supply company documents.";

const SOURCE_KIND_LABELS: Record<string, string> = {
  mca: "MCA / official registry",
  "annual-report": "Annual report / financial statements",
  "company-website": "Company website",
  "stock-exchange": "Stock exchange disclosure",
  "financial-news": "Financial news",
  "company-database": "Company database",
  "user-document": "User-supplied document",
  other: "Public source",
};

function sourceIdsLabel(ids: string[]): string {
  return ids.length > 0 ? `Sources: ${ids.map((id) => `[${id}]`).join(" ")}` : "";
}

export function companyReportFilename(report: CompanyResearch): string {
  const name =
    report.identity.name ??
    report.identity.cin ??
    report.identity.llpin ??
    report.query ??
    "Company";
  return `CINOVA_${sanitizeFilename(name, "Company")}_Company_Report.pdf`;
}

function pickChartPoints(series: FinancialPoint[], metric: "revenue" | "profit"): { unit: string; points: FinancialPoint[] } | null {
  const metricPoints = series.filter((point) => point.metric === metric);
  if (metricPoints.length === 0) return null;
  const crorePoints = metricPoints.filter((point) => /crore/i.test(point.unit));
  const pool = crorePoints.length > 0 ? crorePoints : metricPoints;
  const unit = pool[0].unit;
  const sameUnit = pool.filter((point) => point.unit === unit);
  const seen = new Set<string>();
  const points = sameUnit.filter((point) => {
    const key = `${point.period}|${point.basis}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return points.length > 0 ? { unit, points } : null;
}

function basisNote(points: FinancialPoint[]): string {
  const parts: string[] = [];
  for (const point of points) {
    const tag = point.basis === "not specified" ? "basis not specified" : point.basis;
    const label = `${point.period}: ${tag}`;
    if (!parts.includes(label)) parts.push(label);
  }
  return `Reported basis — ${parts.join("; ")}.`;
}

function financialRows(report: CompanyResearch): string[][] {
  const { years, series } = report.financials;
  if (years.length > 0) {
    return years.map((year) => [
      year.period,
      year.revenue ?? NOT_AVAILABLE,
      year.profit ?? NOT_AVAILABLE,
      year.basis ?? "Not stated",
      year.sourceIds.join(", "),
    ]);
  }
  if (series.length > 0) {
    const groups = new Map<string, { period: string; basis: string; revenue: string | null; profit: string | null; ids: Set<string> }>();
    for (const point of series) {
      const key = `${point.period}|${point.basis}`;
      const existing = groups.get(key) ?? { period: point.period, basis: point.basis, revenue: null, profit: null, ids: new Set<string>() };
      const formatted = `${formatIndianNumber(point.value)} ${point.unit}`;
      if (point.metric === "revenue") existing.revenue = formatted;
      else existing.profit = formatted;
      for (const id of point.sourceIds) existing.ids.add(id);
      groups.set(key, existing);
    }
    return Array.from(groups.values()).map((group) => [
      group.period,
      group.revenue ?? NOT_AVAILABLE,
      group.profit ?? NOT_AVAILABLE,
      group.basis === "not specified" ? "Not stated" : group.basis,
      Array.from(group.ids).join(", "),
    ]);
  }
  return [];
}

export function buildCompanyReportPdf(report: CompanyResearch, copilotEntries: CopilotReportEntry[] = []): PdfBuilder {
  const displayName = reportDisplayName(report);
  const filename = companyReportFilename(report);
  const sourceById = new Map<string, ResearchSource>(report.sources.map((source) => [source.id, source]));

  const builder = new PdfBuilder({
    title: `CINOVA Company Report — ${displayName}`,
    subject: "Company intelligence report",
    filename,
    headerLabel: `Company Report · ${displayName}`,
  });

  builder.drawCover({
    kicker: "Company Intelligence Report",
    title: displayName,
    subtitle: "A source-cited company research report compiled from publicly available records and the documents supplied by the user.",
    meta: [
      { label: "Company", value: displayName },
      { label: "CIN / LLPIN", value: [report.identity.cin, report.identity.llpin].filter(Boolean).join(" · ") || NOT_AVAILABLE },
      { label: "Report type", value: modeLabel(report.mode) },
      { label: "Research date", value: report.researchDate },
      { label: "Report generated", value: formatDateTime(report.generatedAt) },
    ],
    note: "Generated locally in your browser by CINOVA. Format validation is not official MCA registration verification. AI summaries and interpretations are labelled separately from facts cited to sources.",
  });

  builder.addPage();

  // -------------------------------------------------------------------------
  // 1. Company identity
  // -------------------------------------------------------------------------
  builder.heading("1. Company identity", 1);
  builder.keyValue(
    [
      ["Registered / known name", report.identity.name],
      ["CIN", report.identity.cin],
      ["LLPIN", report.identity.llpin],
      ["Incorporation date", report.identity.incorporationDate],
      ["Registrar of Companies (ROC)", report.identity.roc],
      ["Registered state", report.identity.state],
      ["Company category", report.identity.category],
      ["Listing status", report.identity.listingStatus],
      ["Company status", report.identity.companyStatus],
      ["Industry", report.identity.industry],
      ["Official website", report.identity.website],
      ["Registered address", report.identity.registeredAddress],
    ],
    { labelWidth: 160, emptyText: NOT_AVAILABLE },
  );

  // 2. Identifier decode
  builder.heading("2. Identifier validation and breakdown", 1);
  const decode = report.decode;
  if (!decode) {
    builder.paragraph("No CIN or LLPIN was supplied for structural validation.", {
      style: "italic",
      color: PDF_COLORS.gray,
    });
  } else {
    builder.keyValue(
      [
        ["Identifier checked", decode.normalized],
        ["Identifier type", decode.type === "UNKNOWN" ? "Not a recognised CIN or LLPIN" : decode.type],
        ["Format status", decode.valid ? "Valid format (structural check only)" : "Invalid format"],
        ["Summary", decode.summary],
      ],
      { labelWidth: 160 },
    );

    if (decode.cin) {
      const c = decode.cin;
      builder.heading("CIN segment-by-segment breakdown", 2);
      builder.table(
        ["Segment", "Value", "Decoded meaning", "Status"],
        [
          ["Listing status (char 1)", c.listingStatus.raw, c.listingStatus.valid ? `${c.listingStatus.label} — ${c.listingStatus.description}` : "Invalid listing status", c.listingStatus.valid ? "Valid" : "Invalid"],
          [
            "Industry code (chars 2–6)",
            c.industryCode.raw,
            c.industryCode.valid
              ? `${c.industryCode.label ?? c.industryCode.divisionLabel ?? "Recognised NIC division"}${c.industryCode.matchedCurated ? "" : " (division level only)"}`
              : "Invalid industry code",
            c.industryCode.valid ? "Valid" : "Invalid",
          ],
          [
            "State / jurisdiction (chars 7–8)",
            c.stateCode.raw,
            c.stateCode.valid ? `${c.stateCode.state}${c.stateCode.alias && c.stateCode.canonicalCode ? ` (alias; canonical ${c.stateCode.canonicalCode})` : ""}` : "Unrecognised state code",
            c.stateCode.valid ? "Valid" : "Invalid",
          ],
          ["Incorporation year (chars 9–12)", c.incorporationYear.raw, c.incorporationYear.description, c.incorporationYear.valid ? "Valid" : "Invalid"],
          [
            "Company category (chars 13–15)",
            c.ownershipCode.raw,
            c.ownershipCode.valid ? c.ownershipCode.label ?? "Recognised category code" : "Unrecognised company category code",
            c.ownershipCode.valid ? "Valid" : "Invalid",
          ],
          ["Registration number (chars 16–21)", c.registrationNumber.raw, c.registrationNumber.valid ? "Six-digit ROC registration number" : "Invalid registration number", c.registrationNumber.valid ? "Valid" : "Invalid"],
        ],
        { widths: [0.27, 0.14, 0.48, 0.11], fontSize: 7.8 },
      );
      builder.paragraph(
        "The industry code reflects the NIC activity recorded at incorporation under the classification in use at that time. It does not fully describe the company's current business activity.",
        { size: 7.8, style: "italic", color: PDF_COLORS.gray, after: 5 },
      );
    }

    if (decode.llpin) {
      builder.heading("LLPIN structural breakdown", 2);
      builder.table(
        ["Part", "Value", "Note"],
        [
          ["Letter prefix", decode.llpin.prefix || "—", "Three letters (positions 1–3)"],
          ["Separator", "-", "Hyphen (position 4)"],
          ["Serial", decode.llpin.serial || "—", "Four digits (positions 5–8)"],
        ],
        { widths: [0.25, 0.2, 0.55], fontSize: 8 },
      );
      builder.paragraph(decode.llpin.note, { size: 8, style: "italic", color: PDF_COLORS.gray, after: 5 });
    }

    if (decode.issues.length > 0) {
      builder.heading("Validation errors", 2);
      builder.bullets(
        decode.issues.map((issue) => `[${issue.segment}] ${issue.message}`),
        "No validation errors.",
        { size: 8.6 },
      );
    }
  }
  builder.noticeBox("Verification status", report.verification.mcaVerification, "warning");

  // -------------------------------------------------------------------------
  // 3. Overview and business
  // -------------------------------------------------------------------------
  builder.heading("3. Company overview and business", 1);
  builder.heading("Company overview", 2);
  if (report.overview) {
    builder.paragraph(report.overview);
    builder.paragraph("Interpretation: this overview is an AI-generated summary based on the cited sources.", {
      size: 7.6,
      style: "italic",
      color: PDF_COLORS.gray,
      after: 5,
    });
  } else {
    builder.paragraph(NOT_IN_SOURCES, { style: "italic", color: PDF_COLORS.gray });
  }

  builder.heading("What the company does", 2);
  if (report.whatItDoes) builder.paragraph(report.whatItDoes);
  else builder.paragraph(NOT_IN_SOURCES, { style: "italic", color: PDF_COLORS.gray });

  builder.heading("Main business activities", 2);
  builder.bullets(report.businessActivities, NOT_IN_SOURCES);

  builder.heading("Products and services", 2);
  builder.bullets(report.productsAndServices, NOT_IN_SOURCES);

  builder.heading("Industry and business model", 2);
  builder.keyValue(
    [
      ["Industry", report.industry],
      ["Business model", report.businessModel],
    ],
    { labelWidth: 140, emptyText: NOT_IN_SOURCES },
  );

  // -------------------------------------------------------------------------
  // 4. Historical developments
  // -------------------------------------------------------------------------
  builder.heading("4. Historical developments (previous 3–5 years where available)", 1);
  if (report.history.length === 0) {
    builder.paragraph(NOT_IN_SOURCES, { style: "italic", color: PDF_COLORS.gray });
  } else {
    for (const event of report.history) {
      builder.ensureSpace(48);
      builder.heading(`${event.period || "Undated"} — ${event.title}`, 3);
      builder.paragraph(event.description || NOT_IN_SOURCES, { after: 2 });
      builder.paragraph(sourceIdsLabel(event.sourceIds), { size: 7.6, color: PDF_COLORS.gray, after: 6 });
    }
  }

  // -------------------------------------------------------------------------
  // 5. Financial information
  // -------------------------------------------------------------------------
  builder.heading("5. Financial information", 1);
  const financials = report.financials;
  if (financials.summary) {
    builder.paragraph(financials.summary);
    builder.paragraph("Interpretation: this financial summary is an AI-generated explanation of the cited figures.", {
      size: 7.6,
      style: "italic",
      color: PDF_COLORS.gray,
      after: 4,
    });
  }
  const rows = financialRows(report);
  if (rows.length > 0) {
    builder.table(["Period", "Revenue", "Profit", "Basis", "Sources"], rows, {
      widths: [0.14, 0.25, 0.25, 0.16, 0.2],
      fontSize: 8,
      emptyText: NOT_IN_SOURCES,
    });
  } else {
    builder.noticeBox(
      "No financial information",
      "No financial figures were available from the retrieved sources. No estimates or illustrative numbers have been added.",
    );
  }
  if (financials.dataNote) {
    builder.paragraph(`Financial note: ${financials.dataNote}`, { size: 8.4, color: PDF_COLORS.gray });
  }

  const revenueChart = pickChartPoints(financials.series, "revenue");
  if (revenueChart) {
    builder.barChart({
      title: "Revenue — reported figures",
      labels: revenueChart.points.map((point) => point.period),
      values: revenueChart.points.map((point) => point.value),
      unit: revenueChart.unit,
      color: PDF_COLORS.yellow,
      basisNote: basisNote(revenueChart.points),
    });
  }
  const profitChart = pickChartPoints(financials.series, "profit");
  if (profitChart) {
    builder.barChart({
      title: "Profit — reported figures",
      labels: profitChart.points.map((point) => point.period),
      values: profitChart.points.map((point) => point.value),
      unit: profitChart.unit,
      color: PDF_COLORS.blue,
      basisNote: basisNote(profitChart.points),
    });
  }
  if (revenueChart || profitChart) {
    builder.paragraph("Charts use only the figures reported in the cited sources. No projected or invented values are drawn.", {
      size: 7.6,
      style: "italic",
      color: PDF_COLORS.gray,
      after: 6,
    });
  }

  // -------------------------------------------------------------------------
  // 6. Directors and management
  // -------------------------------------------------------------------------
  builder.heading("6. Directors and management", 1);
  builder.table(
    ["Name", "Role", "Period", "Sources"],
    report.directors.map((director) => [
      director.name,
      director.role ?? NOT_AVAILABLE,
      director.period ?? NOT_AVAILABLE,
      director.sourceIds.join(", "),
    ]),
    { widths: [0.3, 0.28, 0.2, 0.22], fontSize: 8, emptyText: NOT_IN_SOURCES },
  );

  // -------------------------------------------------------------------------
  // 7. Corporate filings
  // -------------------------------------------------------------------------
  builder.heading("7. Important corporate filings", 1);
  if (report.filings.length === 0) {
    builder.paragraph(NOT_IN_SOURCES, { style: "italic", color: PDF_COLORS.gray });
  } else {
    for (const filing of report.filings) {
      builder.ensureSpace(42);
      builder.heading(`${filing.date ?? "Date not stated"} — ${filing.title}`, 3);
      if (filing.description) builder.paragraph(filing.description, { after: 2 });
      builder.paragraph(sourceIdsLabel(filing.sourceIds), { size: 7.6, color: PDF_COLORS.gray, after: 6 });
    }
  }

  // -------------------------------------------------------------------------
  // 8. Business developments
  // -------------------------------------------------------------------------
  builder.heading("8. Relevant business developments", 1);
  if (report.developments.length === 0) {
    builder.paragraph(NOT_IN_SOURCES, { style: "italic", color: PDF_COLORS.gray });
  } else {
    for (const development of report.developments) {
      builder.ensureSpace(42);
      builder.heading(`${development.date ?? "Date not stated"} — ${development.title}`, 3);
      if (development.description) builder.paragraph(development.description, { after: 2 });
      builder.paragraph(sourceIdsLabel(development.sourceIds), { size: 7.6, color: PDF_COLORS.gray, after: 6 });
    }
  }

  // -------------------------------------------------------------------------
  // 9. Risks and observations
  // -------------------------------------------------------------------------
  builder.heading("9. Research observations and risks", 1);
  builder.heading("Research observations (AI interpretation)", 2);
  builder.bullets(report.observations, NOT_IN_SOURCES);

  builder.heading("Risks", 2);
  if (report.risks.length === 0) {
    builder.paragraph(NOT_IN_SOURCES, { style: "italic", color: PDF_COLORS.gray });
  } else {
    for (const risk of report.risks) {
      builder.ensureSpace(44);
      const label = risk.basis === "evidence" ? "[Evidence-based]" : "[Interpretation]";
      builder.heading(`${label} ${risk.title}`, 3);
      if (risk.description) builder.paragraph(risk.description, { after: 2 });
      const refs = sourceIdsLabel(risk.sourceIds);
      if (refs) builder.paragraph(refs, { size: 7.6, color: PDF_COLORS.gray, after: 6 });
      else builder.y += 4;
    }
  }

  // -------------------------------------------------------------------------
  // 10. Copilot answers (user-selected)
  // -------------------------------------------------------------------------
  if (copilotEntries.length > 0) {
    builder.heading("10. CINOVA Copilot questions added to this report", 1);
    builder.paragraph(
      "These answers were generated in conversation with CINOVA Copilot and added by the user. They are grounded in the sources listed under each answer.",
      { size: 8.2, style: "italic", color: PDF_COLORS.gray },
    );
    copilotEntries.forEach((entry, index) => {
      builder.ensureSpace(70);
      builder.heading(`Question ${index + 1}: ${entry.question}`, 3);
      builder.paragraph(entry.answer, { after: 3 });
      if (entry.sources.length > 0) {
        const refs = entry.sources
          .map((source) => `[${source.id}] ${source.title}${source.url ? ` — ${source.url}` : ""}`)
          .join("; ");
        builder.paragraph(`Sources: ${refs}`, { size: 7.6, color: PDF_COLORS.gray, after: 2 });
      }
      builder.paragraph(`Added on ${formatDateTime(entry.createdAt)}`, { size: 7.4, style: "italic", color: PDF_COLORS.gray, after: 6 });
    });
  }

  // -------------------------------------------------------------------------
  // 11. User-supplied information
  // -------------------------------------------------------------------------
  if (report.suppliedText) {
    builder.heading("11. User-supplied information (not AI-verified)", 1);
    builder.paragraph(
      "The following text was supplied by the user and is shown as provided. It was not verified against official records.",
      { size: 8.4, style: "italic", color: PDF_COLORS.gray },
    );
    builder.paragraph(report.suppliedText.slice(0, 8000), { size: 8.6 });
  }

  // -------------------------------------------------------------------------
  // 12. Sources
  // -------------------------------------------------------------------------
  builder.heading("12. Sources, dates and links", 1);
  if (report.sources.length === 0) {
    builder.paragraph("No external sources were recorded for this report.", { style: "italic", color: PDF_COLORS.gray });
  } else {
    for (const source of report.sources) {
      builder.ensureSpace(56);
      builder.paragraph(`[${source.id}] ${source.title}`, { style: "bold", size: 9, after: 1 });
      const meta = [
        SOURCE_KIND_LABELS[source.kind] ?? "Public source",
        source.publisher ? `Publisher: ${source.publisher}` : null,
        `Published: ${source.date ?? "date not stated in retrieved metadata"}`,
        `Accessed: ${source.accessedAt}`,
      ]
        .filter(Boolean)
        .join(" · ");
      builder.paragraph(meta, { size: 7.6, color: PDF_COLORS.gray, after: source.url ? 1 : 6 });
      if (source.url) {
        builder.ensureSpace(14);
        builder.addTextLink(source.url, source.url, builder.margin + 8, builder.y + 8, builder.contentWidth - 12);
        builder.y += 18;
      }
      builder.y += 4;
    }
  }
  if (sourceById.size === 0) builder.y += 2;

  // -------------------------------------------------------------------------
  // 13. Limitations and verification
  // -------------------------------------------------------------------------
  builder.heading("13. Data limitations and verification status", 1);
  builder.keyValue(
    [
      ["Structural validation", report.verification.structuralValidation],
      ["MCA verification", report.verification.mcaVerification],
      ["Data status", report.verification.dataStatus],
    ],
    { labelWidth: 140 },
  );
  builder.heading("Data limitations", 2);
  builder.bullets(report.limitations, "No additional limitations were recorded.");
  if (report.notices.length > 0) {
    builder.heading("Notices", 2);
    builder.bullets(report.notices, "None.");
  }

  builder.noticeBox(
    "Report generation",
    `Report generated on ${formatDateTime(report.generatedAt)} (research date: ${report.researchDate}). AI-generated summaries and interpretations are not verified facts. Always confirm identity, status, directors and financial figures from official MCA records and original filings.`,
  );

  return builder;
}

/** Generate and download the complete company PDF report. Throws when data is missing. */
export function downloadCompanyReportPdf(report: CompanyResearch, copilotEntries: CopilotReportEntry[] = []): { filename: string; pages: number } {
  if (!report) throw new Error("No company report is available to download.");
  const builder = buildCompanyReportPdf(report, copilotEntries);
  builder.save();
  return { filename: builder.options.filename, pages: builder.getPageCount() };
}
