import { Link } from "react-router-dom";

interface BrandProps {
  compact?: boolean;
  className?: string;
}

/** CINOVA wordmark with a comic-book "issue badge" mark. */
export function Brand({ compact = false, className = "" }: BrandProps) {
  return (
    <Link
      to="/"
      aria-label="CINOVA — home"
      className={`group inline-flex items-center gap-2.5 ${className}`}
    >
      <span className="cinova-brand-mark relative inline-flex h-10 w-10 rotate-[-5deg] items-center justify-center border-3 border-ink bg-hero-yellow shadow-panel transition-transform group-hover:rotate-0">
        <span className="font-display text-2xl leading-none text-[#0d0d0d]">C</span>
        <span className="cinova-brand-dot absolute -right-1.5 -top-1.5 h-3.5 w-3.5 rounded-full border-2 border-ink bg-hero-blue" />
      </span>
      <span className="flex flex-col justify-center leading-none">
        <span className="font-display text-[2rem] leading-[0.9] tracking-wide text-foreground">
          CINOVA
          <span className="ml-1 inline-block h-2 w-2 -translate-y-2 rounded-full bg-primary" aria-hidden="true" />
        </span>
        {!compact && (
          <span className="mt-1 whitespace-nowrap font-body text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
            Decode. Discover. Understand.
          </span>
        )}
      </span>
    </Link>
  );
}
