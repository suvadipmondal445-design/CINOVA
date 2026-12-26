import { AlertTriangle, CheckCircle2, FileText, Hash, Landmark, ListChecks, XCircle, type LucideIcon } from "lucide-react";
import type { DecodeSummary } from "../../../types/corporate";
import { useCountUp } from "../../../hooks/useCountUp";

interface SummaryCardsProps {
  summary: DecodeSummary;
}

interface SummaryCardConfig {
  label: string;
  value: number;
  hint: string;
  icon: LucideIcon;
  tone: string;
}

function SummaryCard({ card, index }: { card: SummaryCardConfig; index: number }) {
  const value = useCountUp(card.value);
  return (
    <div
      className="cinova-lift cinova-enter flex flex-col border-3 border-ink bg-card shadow-panel"
      style={{ animationDelay: `${index * 70}ms` }}
    >
      <div className={`flex items-center justify-between border-b-3 border-ink px-3 py-1.5 ${card.tone}`}>
        <span className="font-body text-[10px] font-extrabold uppercase tracking-wider">{card.label}</span>
        <card.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      </div>
      <div className="px-3 py-3">
        <div className="font-display text-4xl leading-none sm:text-5xl">{value}</div>
        <p className="mt-2 font-body text-[11px] font-medium leading-snug text-muted-foreground">{card.hint}</p>
      </div>
    </div>
  );
}

/** Attractive comic-style result cards for the batch summary. */
export function SummaryCards({ summary }: SummaryCardsProps) {
  const cards: SummaryCardConfig[] = [
    {
      label: "Total identifiers",
      value: summary.total,
      hint: `${summary.unique} unique · ${summary.duplicates} duplicate row${summary.duplicates === 1 ? "" : "s"}`,
      icon: ListChecks,
      tone: "bg-hero-yellow text-[#0d0d0d]",
    },
    {
      label: "Valid formats",
      value: summary.valid,
      hint: "Structure passes every segment check",
      icon: CheckCircle2,
      tone: "bg-gamma-green text-white",
    },
    {
      label: "Invalid formats",
      value: summary.invalid,
      hint: "One or more segment errors",
      icon: XCircle,
      tone: "bg-hero-red text-white",
    },
    {
      label: "CIN count",
      value: summary.cinCount,
      hint: "21-character company identifiers",
      icon: FileText,
      tone: "bg-hero-blue text-white",
    },
    {
      label: "LLPIN count",
      value: summary.llpinCount,
      hint: "AAA-1234 structural format",
      icon: Landmark,
      tone: "bg-mutant-purple text-white",
    },
  ];

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((card, index) => (
          <SummaryCard key={`${card.label}-${summary.total}`} card={card} index={index} />
        ))}
      </div>
      {summary.unknownCount > 0 && (
        <p className="cinova-enter mt-3 flex items-center gap-2 border-2 border-ink bg-card px-3 py-2 font-body text-xs font-semibold shadow-panel">
          <AlertTriangle className="h-4 w-4 shrink-0 text-hero-red" aria-hidden="true" />
          {summary.unknownCount} value{summary.unknownCount === 1 ? " is" : "s are"} neither a CIN nor an LLPIN
          (included in invalid formats).
          <Hash className="ml-auto hidden h-3.5 w-3.5 sm:block" aria-hidden="true" />
        </p>
      )}
    </div>
  );
}
