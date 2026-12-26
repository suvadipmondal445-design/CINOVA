import { jsPDF } from "jspdf";

export type RGB = [number, number, number];

export const PDF_COLORS: Record<string, RGB> = {
  ink: [13, 13, 13],
  red: [229, 26, 26],
  yellow: [255, 212, 0],
  blue: [26, 92, 255],
  cream: [255, 248, 230],
  gray: [105, 105, 105],
  light: [244, 240, 230],
  white: [255, 255, 255],
  green: [22, 163, 74],
  purple: [124, 58, 237],
  softRed: [253, 232, 232],
  softYellow: [255, 246, 204],
  softBlue: [232, 240, 255],
};

export interface PdfBuilderOptions {
  title: string;
  subject: string;
  filename: string;
  headerLabel?: string;
}

export interface CoverMetaRow {
  label: string;
  value: string;
}

export interface CoverOptions {
  kicker: string;
  title: string;
  subtitle: string;
  meta: CoverMetaRow[];
  note?: string;
}

interface ParagraphOptions {
  size?: number;
  color?: RGB;
  style?: "normal" | "bold" | "italic" | "bolditalic";
  indent?: number;
  mono?: boolean;
  after?: number;
}

interface KeyValueOptions {
  labelWidth?: number;
  emptyText?: string;
}

interface TableOptions {
  fontSize?: number;
  emptyText?: string;
  widths?: number[];
}

function formatPdfDate(date: Date): string {
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatCompactNumber(value: number): string {
  try {
    return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2, notation: "compact" }).format(value);
  } catch {
    return String(value);
  }
}

export function formatIndianNumber(value: number): string {
  try {
    return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(value);
  } catch {
    return String(value);
  }
}

/**
 * Small PDF builder used for every CINOVA report. It uses jsPDF's built-in
 * fonts (no network fonts needed), supports automatic page breaks, running
 * headers and numbered footers, and stays readable in black-and-white print.
 */
export class PdfBuilder {
  readonly doc: jsPDF;
  readonly pageWidth: number;
  readonly pageHeight: number;
  readonly margin = 46;
  readonly footerSpace = 34;
  readonly options: PdfBuilderOptions;
  y: number;
  readonly generatedAt = new Date();

  constructor(options: PdfBuilderOptions) {
    this.options = options;
    this.doc = new jsPDF({ unit: "pt", format: "a4", orientation: "portrait", compress: true });
    this.pageWidth = this.doc.internal.pageSize.getWidth();
    this.pageHeight = this.doc.internal.pageSize.getHeight();
    this.y = this.margin;
    this.doc.setProperties({
      title: options.title,
      subject: options.subject,
      author: "CINOVA",
      creator: "CINOVA — Decode. Discover. Understand.",
    });
  }

  get contentWidth(): number {
    return this.pageWidth - this.margin * 2;
  }

  get contentBottom(): number {
    return this.pageHeight - this.margin - this.footerSpace;
  }

  setFill(color: RGB): void {
    this.doc.setFillColor(color[0], color[1], color[2]);
  }

  setDraw(color: RGB): void {
    this.doc.setDrawColor(color[0], color[1], color[2]);
  }

  setText(color: RGB): void {
    this.doc.setTextColor(color[0], color[1], color[2]);
  }

  setFont(style: ParagraphOptions["style"] = "normal", size = 9.5, family: "helvetica" | "courier" = "helvetica"): void {
    this.doc.setFont(family, style ?? "normal");
    this.doc.setFontSize(size);
    this.doc.setCharSpace(0);
  }

  // -------------------------------------------------------------------------
  // Pages
  // -------------------------------------------------------------------------

  addPage(): void {
    this.doc.addPage();
    this.y = this.margin;
    this.drawRunningHeader();
  }

  private drawRunningHeader(): void {
    const { doc, pageWidth } = this;
    this.setFill(PDF_COLORS.ink);
    doc.rect(0, 0, pageWidth, 22, "F");
    this.setFont("bold", 8.5);
    this.setText(PDF_COLORS.yellow);
    doc.text("CINOVA", this.margin, 14.5);
    this.setFont("normal", 8);
    this.setText(PDF_COLORS.white);
    doc.text(this.options.headerLabel ?? this.options.title, pageWidth - this.margin, 14.5, { align: "right" });
    this.y = this.margin + 10;
  }

  ensureSpace(height: number): boolean {
    if (this.y + height > this.contentBottom) {
      this.addPage();
      return true;
    }
    return false;
  }

  // -------------------------------------------------------------------------
  // Cover
  // -------------------------------------------------------------------------

  drawCover(cover: CoverOptions): void {
    const { doc, pageWidth, pageHeight, margin, contentWidth } = this;

    this.setFill(PDF_COLORS.cream);
    doc.rect(0, 0, pageWidth, pageHeight, "F");

    // Decorative halftone dots (subtle, print-safe).
    this.setFill(PDF_COLORS.light);
    for (let row = 0; row < 10; row += 1) {
      for (let col = 0; col < 14; col += 1) {
        doc.circle(pageWidth - 130 + col * 12, pageHeight - 190 + row * 12, 1.4, "F");
      }
    }

    // Outer comic frame
    this.setDraw(PDF_COLORS.ink);
    doc.setLineWidth(3);
    doc.rect(18, 18, pageWidth - 36, pageHeight - 36);
    doc.setLineWidth(0.8);
    doc.rect(24, 24, pageWidth - 48, pageHeight - 48);

    // Masthead
    this.setFill(PDF_COLORS.red);
    doc.rect(18, 18, pageWidth - 36, 100, "F");
    this.setDraw(PDF_COLORS.ink);
    doc.setLineWidth(3);
    doc.line(18, 118, pageWidth - 18, 118);
    this.setFont("bold", 46);
    this.setText(PDF_COLORS.white);
    doc.text("CINOVA", 40, 82);
    this.setFont("bold", 9.5);
    doc.text("DECODE. DISCOVER. UNDERSTAND.", 42, 103);
    doc.setDrawColor(255, 255, 255);
    doc.setLineWidth(1.5);
    doc.rect(pageWidth - 132, 36, 94, 30);
    this.setFont("bold", 10);
    doc.text("REPORT", pageWidth - 85, 56, { align: "center" });

    let y = 162;

    // Kicker block
    this.setFont("bold", 10);
    const kickerWidth = Math.min(contentWidth - 8, doc.getTextWidth(cover.kicker.toUpperCase()) + 24);
    this.setFill(PDF_COLORS.yellow);
    doc.rect(margin, y, kickerWidth, 26, "F");
    this.setDraw(PDF_COLORS.ink);
    doc.setLineWidth(1.6);
    doc.rect(margin, y, kickerWidth, 26);
    this.setText(PDF_COLORS.ink);
    doc.text(cover.kicker.toUpperCase(), margin + 12, y + 17.5);
    y += 52;

    // Title
    this.setFont("bold", 27);
    this.setText(PDF_COLORS.ink);
    const titleLines = doc.splitTextToSize(cover.title, contentWidth - 10) as string[];
    const shownTitle = titleLines.slice(0, 3);
    for (const line of shownTitle) {
      doc.text(line, margin, y);
      y += 33;
    }
    y += 4;

    // Subtitle
    this.setFont("normal", 12);
    this.setText(PDF_COLORS.gray);
    const subtitleLines = doc.splitTextToSize(cover.subtitle, contentWidth - 10) as string[];
    for (const line of subtitleLines.slice(0, 3)) {
      doc.text(line, margin, y);
      y += 16;
    }
    y += 22;

    // Meta panel
    const rows = cover.meta.filter((row) => row.value);
    const panelHeight = 28 + rows.length * 30 + 8;
    this.setFill(PDF_COLORS.white);
    doc.rect(margin, y, contentWidth, panelHeight, "F");
    this.setDraw(PDF_COLORS.ink);
    doc.setLineWidth(3);
    doc.rect(margin, y, contentWidth, panelHeight);
    this.setFill(PDF_COLORS.ink);
    doc.rect(margin, y, contentWidth, 5, "F");
    let rowY = y + 30;
    for (const row of rows) {
      this.setFont("bold", 8);
      this.setText(PDF_COLORS.gray);
      doc.text(row.label.toUpperCase(), margin + 14, rowY);
      this.setFont("bold", 11);
      this.setText(PDF_COLORS.ink);
      const value = doc.splitTextToSize(row.value, contentWidth - 28)[0] as string;
      doc.text(value, margin + 14, rowY + 14);
      this.setDraw(PDF_COLORS.light);
      doc.setLineWidth(0.6);
      doc.line(margin + 14, rowY + 21, margin + contentWidth - 14, rowY + 21);
      rowY += 30;
    }
    y += panelHeight + 20;

    if (cover.note) {
      this.setFont("italic", 8.5);
      this.setText(PDF_COLORS.gray);
      const noteLines = doc.splitTextToSize(cover.note, contentWidth - 8) as string[];
      for (const line of noteLines.slice(0, 4)) {
        doc.text(line, margin, y);
        y += 12;
      }
    }
  }

  // -------------------------------------------------------------------------
  // Content elements
  // -------------------------------------------------------------------------

  heading(text: string, level: 1 | 2 | 3 = 1): void {
    const size = level === 1 ? 17 : level === 2 ? 12 : 10.5;
    const gap = level === 1 ? 26 : level === 2 ? 24 : 18;
    this.ensureSpace(size + gap);

    if (level === 1) {
      this.setFill(PDF_COLORS.ink);
      this.doc.rect(this.margin, this.y - 2, 6, size + 4, "F");
      this.setFont("bold", size);
      this.setText(PDF_COLORS.ink);
      this.doc.text(text, this.margin + 14, this.y + size - 2);
      this.y += size + 12;
    } else if (level === 2) {
      this.setFont("bold", size);
      const width = Math.min(this.contentWidth - 4, this.doc.getTextWidth(text) + 16);
      this.setFill(PDF_COLORS.yellow);
      this.doc.rect(this.margin, this.y - 3, width, size + 10, "F");
      this.setDraw(PDF_COLORS.ink);
      this.doc.setLineWidth(1.2);
      this.doc.rect(this.margin, this.y - 3, width, size + 10);
      this.setText(PDF_COLORS.ink);
      this.doc.text(text, this.margin + 8, this.y + size - 1);
      this.y += size + 16;
    } else {
      this.setFont("bold", size);
      this.setText(PDF_COLORS.ink);
      this.doc.text(text, this.margin, this.y + size - 1);
      this.y += size + 8;
    }
  }

  paragraph(text: string, options: ParagraphOptions = {}): void {
    const size = options.size ?? 9.5;
    const indent = options.indent ?? 0;
    const family = options.mono ? "courier" : "helvetica";
    const lineHeight = size * 1.42;
    this.setFont(options.style ?? "normal", size, family);
    this.setText(options.color ?? PDF_COLORS.ink);

    const paragraphs = text.replace(/\r\n/g, "\n").split(/\n/);
    for (const part of paragraphs) {
      if (!part.trim()) {
        this.y += lineHeight * 0.6;
        continue;
      }
      const lines = this.doc.splitTextToSize(part, this.contentWidth - indent) as string[];
      for (const line of lines) {
        this.ensureSpace(lineHeight);
        this.doc.text(line, this.margin + indent, this.y + size);
        this.y += lineHeight;
      }
    }
    this.y += options.after ?? 7;
  }

  bullets(items: string[], emptyText = "Not available.", options: ParagraphOptions = {}): void {
    if (items.length === 0) {
      this.paragraph(emptyText, { style: "italic", color: PDF_COLORS.gray, ...options });
      return;
    }
    for (const item of items) {
      const size = options.size ?? 9.5;
      const lineHeight = size * 1.42;
      this.setFont("bold", size);
      this.setText(PDF_COLORS.ink);
      this.ensureSpace(lineHeight);
      this.doc.text("•", this.margin + 2, this.y + size);
      const lines = this.doc.splitTextToSize(item, this.contentWidth - 16) as string[];
      this.setFont(options.style ?? "normal", size);
      this.setText(options.color ?? PDF_COLORS.ink);
      for (const line of lines) {
        this.ensureSpace(lineHeight);
        this.doc.text(line, this.margin + 14, this.y + size);
        this.y += lineHeight;
      }
      this.y += 2;
    }
    this.y += options.after ?? 7;
  }

  keyValue(rows: Array<[string, string | null | undefined]>, options: KeyValueOptions = {}): void {
    const labelWidth = options.labelWidth ?? 155;
    const emptyText = options.emptyText ?? "Not available";
    const valueWidth = this.contentWidth - labelWidth;
    const size = 9;
    const lineHeight = 12.6;

    for (const [label, rawValue] of rows) {
      const value = (rawValue ?? "").trim();
      this.setFont("normal", size);
      const showEmpty = !value;
      const display = showEmpty ? emptyText : value;
      const lines = this.doc.splitTextToSize(display, valueWidth - 10) as string[];
      const rowHeight = Math.max(20, lines.length * lineHeight + 8);
      this.ensureSpace(rowHeight);

      this.setFont("bold", 8.5);
      this.setText(PDF_COLORS.gray);
      this.doc.text(label, this.margin, this.y + 12);

      this.setFont(showEmpty ? "italic" : "normal", size);
      this.setText(showEmpty ? PDF_COLORS.gray : PDF_COLORS.ink);
      let lineY = this.y + 12;
      for (const line of lines) {
        this.doc.text(line, this.margin + labelWidth, lineY);
        lineY += lineHeight;
      }

      this.setDraw(PDF_COLORS.light);
      this.doc.setLineWidth(0.7);
      this.doc.line(this.margin, this.y + rowHeight - 2, this.margin + this.contentWidth, this.y + rowHeight - 2);
      this.y += rowHeight;
    }
    this.y += 8;
  }

  table(headers: string[], rows: string[][], options: TableOptions = {}): void {
    if (rows.length === 0) {
      this.paragraph(options.emptyText ?? "Not available.", { style: "italic", color: PDF_COLORS.gray });
      return;
    }
    const widths = options.widths && options.widths.length === headers.length
      ? options.widths
      : headers.map(() => 1 / headers.length);
    const totalWeight = widths.reduce((sum, w) => sum + w, 0);
    const colWidths = widths.map((w) => (w / totalWeight) * this.contentWidth);
    const size = options.fontSize ?? 8.3;
    const lineHeight = size * 1.35;

    const drawHeader = () => {
      this.ensureSpace(24);
      const headerHeight = 21;
      this.setFill(PDF_COLORS.ink);
      this.doc.rect(this.margin, this.y, this.contentWidth, headerHeight, "F");
      this.setFont("bold", size);
      this.setText(PDF_COLORS.white);
      let x = this.margin;
      headers.forEach((header, index) => {
        this.doc.text(header, x + 5, this.y + 14);
        x += colWidths[index];
      });
      this.y += headerHeight;
    };

    drawHeader();

    rows.forEach((row, rowIndex) => {
      const wrapped = row.map((cell, colIndex) =>
        this.doc.splitTextToSize((cell ?? "").trim() || "—", colWidths[colIndex] - 10) as string[],
      );
      const maxLines = Math.max(1, ...wrapped.map((lines) => lines.length));
      const rowHeight = maxLines * lineHeight + 9;

      if (this.y + rowHeight > this.contentBottom) {
        this.addPage();
        drawHeader();
      }

      if (rowIndex % 2 === 1) {
        this.setFill(PDF_COLORS.light);
        this.doc.rect(this.margin, this.y, this.contentWidth, rowHeight, "F");
      }

      this.setFont("normal", size);
      this.setText(PDF_COLORS.ink);
      let x = this.margin;
      wrapped.forEach((lines, colIndex) => {
        let lineY = this.y + size + 1;
        for (const line of lines) {
          this.doc.text(line, x + 5, lineY);
          lineY += lineHeight;
        }
        x += colWidths[colIndex];
      });
      this.setDraw(PDF_COLORS.gray);
      this.doc.setLineWidth(0.5);
      this.doc.rect(this.margin, this.y, this.contentWidth, rowHeight);
      this.y += rowHeight;
    });
    this.y += 10;
  }

  noticeBox(title: string, text: string, tone: "info" | "warning" = "info"): void {
    const fill = tone === "warning" ? PDF_COLORS.softRed : PDF_COLORS.softYellow;
    const bar = tone === "warning" ? PDF_COLORS.red : PDF_COLORS.ink;
    this.setFont("normal", 8.8);
    const lines = this.doc.splitTextToSize(text, this.contentWidth - 28) as string[];
    const height = 22 + lines.length * 12.2 + 8;
    this.ensureSpace(height + 6);
    this.setFill(fill);
    this.doc.rect(this.margin, this.y, this.contentWidth, height, "F");
    this.setDraw(PDF_COLORS.ink);
    this.doc.setLineWidth(1);
    this.doc.rect(this.margin, this.y, this.contentWidth, height);
    this.setFill(bar);
    this.doc.rect(this.margin, this.y, 5, height, "F");
    this.setFont("bold", 9);
    this.setText(PDF_COLORS.ink);
    this.doc.text(title, this.margin + 14, this.y + 14);
    this.setFont("normal", 8.8);
    let lineY = this.y + 27;
    for (const line of lines) {
      this.doc.text(line, this.margin + 14, lineY);
      lineY += 12.2;
    }
    this.y += height + 10;
  }

  divider(): void {
    this.ensureSpace(12);
    this.setDraw(PDF_COLORS.ink);
    this.doc.setLineWidth(0.8);
    this.doc.setLineDashPattern([3, 3], 0);
    this.doc.line(this.margin, this.y, this.margin + this.contentWidth, this.y);
    this.doc.setLineDashPattern([], 0);
    this.y += 12;
  }

  /** Bar chart drawn from real reported figures only. */
  barChart(options: { title: string; labels: string[]; values: number[]; unit: string; color: RGB; basisNote?: string }): void {
    const { title, labels, values, unit, color, basisNote } = options;
    const count = Math.min(labels.length, values.length);
    if (count === 0) return;
    const boxHeight = 196;
    this.ensureSpace(boxHeight + 12);

    const boxX = this.margin;
    const boxY = this.y;
    const boxW = this.contentWidth;

    this.setFill(PDF_COLORS.white);
    this.doc.rect(boxX, boxY, boxW, boxHeight, "F");
    this.setDraw(PDF_COLORS.ink);
    this.doc.setLineWidth(1.2);
    this.doc.rect(boxX, boxY, boxW, boxHeight);

    this.setFont("bold", 10.5);
    this.setText(PDF_COLORS.ink);
    this.doc.text(title, boxX + 10, boxY + 19);
    this.setFont("normal", 7.8);
    this.setText(PDF_COLORS.gray);
    this.doc.text(`Unit: ${unit} · reported values only`, boxX + boxW - 10, boxY + 19, { align: "right" });

    const chartLeft = boxX + 48;
    const chartRight = boxX + boxW - 14;
    const chartTop = boxY + 36;
    const chartBottom = boxY + boxHeight - 38;
    const chartHeight = chartBottom - chartTop;
    const maxValue = Math.max(...values.slice(0, count), 0) || 1;

    // Axes + grid
    this.setDraw(PDF_COLORS.gray);
    this.doc.setLineWidth(0.6);
    for (let tick = 0; tick <= 2; tick += 1) {
      const value = (maxValue * tick) / 2;
      const tickY = chartBottom - (chartHeight * tick) / 2;
      this.doc.line(chartLeft, tickY, chartRight, tickY);
      this.setFont("normal", 7);
      this.setText(PDF_COLORS.gray);
      this.doc.text(formatCompactNumber(value), chartLeft - 5, tickY + 2.5, { align: "right" });
    }
    this.setDraw(PDF_COLORS.ink);
    this.doc.setLineWidth(1);
    this.doc.line(chartLeft, chartBottom, chartRight, chartBottom);
    this.doc.line(chartLeft, chartTop, chartLeft, chartBottom);

    const slot = (chartRight - chartLeft) / count;
    const barWidth = Math.min(46, slot * 0.58);

    for (let i = 0; i < count; i += 1) {
      const value = values[i];
      const height = Math.max(1.5, (value / maxValue) * (chartHeight - 14));
      const centerX = chartLeft + slot * i + slot / 2;
      const barX = centerX - barWidth / 2;
      const barY = chartBottom - height;

      this.setFill(color);
      this.doc.rect(barX, barY, barWidth, height, "F");
      this.setDraw(PDF_COLORS.ink);
      this.doc.setLineWidth(1);
      this.doc.rect(barX, barY, barWidth, height);

      this.setFont("bold", 7.6);
      this.setText(PDF_COLORS.ink);
      this.doc.text(formatCompactNumber(value), centerX, barY - 4, { align: "center" });

      this.setFont("normal", 7.6);
      const label = labels[i].length > 16 ? `${labels[i].slice(0, 15)}…` : labels[i];
      this.doc.text(label, centerX, chartBottom + 13, { align: "center" });
    }

    if (basisNote) {
      this.setFont("italic", 7.2);
      this.setText(PDF_COLORS.gray);
      const note = this.doc.splitTextToSize(basisNote, boxW - 20)[0] as string;
      this.doc.text(note, boxX + 10, boxY + boxHeight - 8);
    }

    this.y = boxY + boxHeight + 10;
  }

  addTextLink(label: string, url: string, x: number, y: number, maxWidth: number): void {
    const lines = this.doc.splitTextToSize(label, maxWidth) as string[];
    this.setFont("normal", 8.3);
    this.setText(PDF_COLORS.ink);
    let lineY = y;
    for (const line of lines) {
      this.doc.text(line, x, lineY);
      lineY += 11;
    }
    this.doc.textWithLink(url, x, lineY, { url, maxWidth });
  }

  // -------------------------------------------------------------------------
  // Finalisation
  // -------------------------------------------------------------------------

  finalize(): void {
    const total = this.doc.getNumberOfPages();
    const generatedLabel = formatPdfDate(this.generatedAt);
    for (let page = 1; page <= total; page += 1) {
      this.doc.setPage(page);
      this.setDraw(PDF_COLORS.ink);
      this.doc.setLineWidth(0.9);
      this.doc.line(this.margin, this.pageHeight - 36, this.pageWidth - this.margin, this.pageHeight - 36);
      this.setFont("normal", 7.4);
      this.setText(PDF_COLORS.gray);
      this.doc.text(`CINOVA · ${this.options.headerLabel ?? this.options.title}`, this.margin, this.pageHeight - 24);
      this.doc.text(`Generated ${generatedLabel}`, this.margin, this.pageHeight - 15);
      this.doc.text(`Page ${page} of ${total}`, this.pageWidth - this.margin, this.pageHeight - 24, { align: "right" });
      this.doc.text("Format validation is not official MCA verification.", this.pageWidth - this.margin, this.pageHeight - 15, { align: "right" });
    }
  }

  save(): void {
    this.finalize();
    this.doc.save(this.options.filename);
  }

  getPageCount(): number {
    return this.doc.getNumberOfPages();
  }
}
