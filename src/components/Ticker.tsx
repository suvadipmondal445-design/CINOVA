import { Sparkles } from "lucide-react";

const TICKER_ITEMS = [
  "CIN & LLPIN decoder — works without AI",
  "Six segments validated independently",
  "Bulk CSV and PDF reports",
  "LLPIN structural checks",
  "Source-cited company research",
  "CINOVA Copilot",
  "Format validation is not MCA verification",
  "AI-assisted reports with clickable sources",
  "Decode. Discover. Understand.",
];

/** Slim scrolling feature strip under the header. Pauses on hover. */
export function Ticker() {
  const sequence = [...TICKER_ITEMS, ...TICKER_ITEMS];

  return (
    <>
      <p className="sr-only">CINOVA: {TICKER_ITEMS.join(". ")}.</p>
      <div className="cinova-ticker" aria-hidden="true">
        <div className="cinova-ticker-track">
          {sequence.map((item, index) => (
            <span key={`${item}-${index}`} className="cinova-ticker-item">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              {item}
              <span className="cinova-ticker-star" style={{ animationDelay: `${(index % 6) * 220}ms` }}>
                ✦
              </span>
            </span>
          ))}
        </div>
      </div>
    </>
  );
}
