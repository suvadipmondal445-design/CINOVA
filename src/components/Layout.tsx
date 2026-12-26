import { NavLink, Outlet, Link, useLocation } from "react-router-dom";
import { Menu, Moon, Sun, ScanSearch, Building2, Info, Home, ArrowUpRight } from "lucide-react";
import {
  Button,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
  Toaster,
} from "@devbrock/comic-ui";
import { Brand } from "./Brand";
import { Ticker } from "./Ticker";
import { useTheme } from "../hooks/useTheme";
import { useState } from "react";

const NAV_ITEMS = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/decoder", label: "CIN Decoder", icon: ScanSearch, end: false },
  { to: "/intelligence", label: "Company Intelligence", icon: Building2, end: false },
  { to: "/about", label: "About", icon: Info, end: false },
];

function navClass({ isActive }: { isActive: boolean }): string {
  const base =
    "inline-flex items-center gap-1.5 border-2 px-3 py-1.5 font-display text-lg uppercase tracking-wide transition-all duration-200 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none";
  if (isActive) {
    return `${base} border-ink bg-hero-yellow text-[#0d0d0d] shadow-panel`;
  }
  return `${base} border-transparent text-foreground hover:border-ink hover:bg-card hover:shadow-panel`;
}

export function Layout() {
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:border-3 focus:border-ink focus:bg-hero-yellow focus:px-4 focus:py-2 focus:font-bold focus:text-[#0d0d0d]"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 border-b-4 border-ink bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
        <div className="mx-auto flex h-[72px] w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Brand />

          <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
                <item.icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              title={theme === "dark" ? "Light theme" : "Dark theme"}
            >
              {theme === "dark" ? (
                <Sun className="h-5 w-5 transition-transform duration-300 hover:rotate-90" />
              ) : (
                <Moon className="h-5 w-5 transition-transform duration-300 hover:-rotate-12" />
              )}
            </Button>

            <Button asChild variant="hero" size="sm" className="hidden sm:inline-flex">
              <Link to="/decoder">
                <ScanSearch className="h-4 w-4" aria-hidden="true" />
                Decode now
              </Link>
            </Button>

            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="lg:hidden"
                  aria-label="Open navigation menu"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[86vw] max-w-sm border-l-4 border-ink bg-background p-0">
                <SheetHeader className="border-b-4 border-ink bg-hero-yellow px-5 py-4">
                  <SheetTitle className="font-display text-3xl tracking-wide text-[#0d0d0d]">CINOVA</SheetTitle>
                  <p className="font-body text-xs font-bold uppercase tracking-[0.18em] text-[#0d0d0d]/80">
                    Decode. Discover. Understand.
                  </p>
                </SheetHeader>
                <nav aria-label="Mobile navigation" className="flex flex-col gap-2 p-5">
                  {NAV_ITEMS.map((item) => (
                    <SheetClose asChild key={item.to}>
                      <NavLink to={item.to} end={item.end} className={navClass} onClick={() => setMobileOpen(false)}>
                        <item.icon className="h-4 w-4" aria-hidden="true" />
                        {item.label}
                      </NavLink>
                    </SheetClose>
                  ))}
                  <div className="mt-3 border-t-2 border-dashed border-ink pt-3 text-sm text-muted-foreground">
                    CIN &amp; LLPIN decoding works fully without AI. Company research needs a server-side
                    Gemini API key.
                  </div>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <Ticker />

      <main id="main-content" className="flex-1">
        <div key={location.pathname} className="cinova-page-enter">
          <Outlet />
        </div>
      </main>

      <footer className="mt-16 border-t-4 border-ink bg-card">
        <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
          <div>
            <Brand compact />
            <p className="mt-3 max-w-xs font-body text-sm text-muted-foreground">
              Decode Indian corporate identities, validate CINs and LLPINs, and research companies with
              source-cited intelligence.
            </p>
          </div>
          <div>
            <h3 className="font-display text-xl uppercase tracking-wide">Explore</h3>
            <ul className="mt-3 space-y-1.5 font-body text-sm">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="inline-block font-medium underline-offset-4 transition-transform duration-200 hover:translate-x-1 hover:underline"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-display text-xl uppercase tracking-wide">Trust notes</h3>
            <p className="mt-3 font-body text-sm text-muted-foreground">
              Format validation is not official MCA registration verification. Company research is
              AI-assisted from cited public sources. Always check official MCA master data.
            </p>
            <a
              href="https://github.com/devbrock/comic-ui"
              target="_blank"
              rel="noreferrer noopener"
              className="mt-3 inline-flex items-center gap-1 font-body text-sm font-semibold underline underline-offset-4"
            >
              Built with Comic UI <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
        <div className="border-t-2 border-ink">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-1 px-4 py-4 font-body text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <span>© {new Date().getFullYear()} CINOVA. Decode. Discover. Understand.</span>
            <span>Independent tool. Not affiliated with the Ministry of Corporate Affairs.</span>
          </div>
        </div>
      </footer>

      <Toaster />
    </div>
  );
}
