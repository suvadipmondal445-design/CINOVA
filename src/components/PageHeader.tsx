import type { ReactNode } from "react";
import { HalftoneBackground, ComicBadge } from "@devbrock/comic-ui";

interface PageHeaderProps {
  badge: string;
  title: string;
  subtitle: string;
  icon?: ReactNode;
  accent?: "yellow" | "blue" | "red";
  children?: ReactNode;
}

const ACCENTS: Record<NonNullable<PageHeaderProps["accent"]>, string> = {
  yellow: "bg-hero-yellow/25",
  blue: "bg-hero-blue/12",
  red: "bg-hero-red/10",
};

/** Comic panel page banner shared by the decoder, intelligence and about pages. */
export function PageHeader({ badge, title, subtitle, icon, accent = "yellow", children }: PageHeaderProps) {
  return (
    <header className="cinova-enter relative border-4 border-ink bg-card shadow-impact">
      <div className={`border-b-4 border-ink ${ACCENTS[accent]} px-5 py-3 sm:px-7`}>
        <HalftoneBackground variant="dots" color="ink" opacity={0.07}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ComicBadge variant="burst" color={accent === "blue" ? "secondary" : accent === "red" ? "primary" : "accent"}>
              {badge}
            </ComicBadge>
            {icon && (
              <span className="cinova-float-soft flex h-11 w-11 items-center justify-center border-3 border-ink bg-card shadow-panel">
                {icon}
              </span>
            )}
          </div>
          <h1 className="mt-3 font-display text-4xl leading-none tracking-wide sm:text-6xl">{title}</h1>
          <p className="mt-2 max-w-3xl font-body text-sm text-foreground/80 sm:text-base">{subtitle}</p>
        </HalftoneBackground>
      </div>
      {children && <div className="px-5 py-4 sm:px-7">{children}</div>}
    </header>
  );
}
