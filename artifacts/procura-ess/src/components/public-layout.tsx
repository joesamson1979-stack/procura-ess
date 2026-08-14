import { ReactNode, useState, useEffect } from "react";
import { Link } from "wouter";
import { useAuth } from "@workspace/replit-auth-web";
import { Battery, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet";

const NAV_LINKS = [
  { href: "/#journeys", label: "Solutions" },
  { href: "/#process", label: "How It Works" },
  { href: "/knowledge", label: "Learn" },
  { href: "/calculators/residential", label: "Calculate" },
  { href: "/calculators/industrial", label: "C&I Feasibility" },
  { href: "/#network", label: "For Installers" },
];

const COOKIE_NOTICE_KEY = "procura_cookie_notice_dismissed";

export function PublicLayout({ children }: { children: ReactNode }) {
  const { isAuthenticated: isSignedIn } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cookieNoticeDismissed, setCookieNoticeDismissed] = useState(true); // start hidden to avoid flash

  useEffect(() => {
    try {
      setCookieNoticeDismissed(!!localStorage.getItem(COOKIE_NOTICE_KEY));
    } catch {
      setCookieNoticeDismissed(true); // if storage is blocked, suppress the notice
    }
  }, []);

  function dismissCookieNotice() {
    try { localStorage.setItem(COOKIE_NOTICE_KEY, "1"); } catch {}
    setCookieNoticeDismissed(true);
  }

  return (
    <div className="min-h-screen flex flex-col bg-background font-sans">
      {/* ── Header ─────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto h-16 max-w-6xl px-4 md:px-8 flex items-center justify-between">

          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group outline-none flex-shrink-0">
            <div className="bg-primary text-primary-foreground p-1.5 rounded-md">
              <Battery className="w-5 h-5" />
            </div>
            <span className="font-bold text-lg tracking-tight">Procura ESS™</span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            {NAV_LINKS.map(({ href, label }) => (
              <Link key={href} href={href} className="hover:text-foreground transition-colors">
                {label}
              </Link>
            ))}
          </nav>

          {/* Desktop right actions */}
          <div className="hidden md:flex items-center gap-3">
            {isSignedIn && (
              <Link
                href="/portal"
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                My Quotes
              </Link>
            )}
            <Link
              href="/installer/portal"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Installer Login
            </Link>
            <Button asChild size="sm" className="font-semibold">
              <Link href="/quote-request">Get a Quote</Link>
            </Button>
          </div>

          {/* Mobile: CTA + hamburger */}
          <div className="flex md:hidden items-center gap-2">
            <Button asChild size="sm" className="font-semibold text-xs">
              <Link href="/quote-request">Get a Quote</Link>
            </Button>

            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <button
                  aria-label="Open navigation menu"
                  className="p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                >
                  <Menu className="w-5 h-5" />
                </button>
              </SheetTrigger>

              <SheetContent side="right" className="w-72 p-0">
                <div className="flex flex-col h-full">
                  {/* Sheet header */}
                  <div className="flex items-center justify-between px-5 py-4 border-b border-border">
                    <Link
                      href="/"
                      className="flex items-center gap-2"
                      onClick={() => setMobileOpen(false)}
                    >
                      <div className="bg-primary text-primary-foreground p-1.5 rounded-md">
                        <Battery className="w-4 h-4" />
                      </div>
                      <span className="font-bold tracking-tight">Procura ESS™</span>
                    </Link>
                    <SheetClose asChild>
                      <button aria-label="Close menu" className="p-1 text-muted-foreground hover:text-foreground">
                        <X className="w-5 h-5" />
                      </button>
                    </SheetClose>
                  </div>

                  {/* Nav links */}
                  <nav className="flex flex-col p-4 gap-1 flex-1">
                    {NAV_LINKS.map(({ href, label }) => (
                      <Link
                        key={href}
                        href={href}
                        onClick={() => setMobileOpen(false)}
                        className="px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                      >
                        {label}
                      </Link>
                    ))}

                    <div className="my-2 border-t border-border" />

                    {isSignedIn && (
                      <Link
                        href="/portal"
                        onClick={() => setMobileOpen(false)}
                        className="px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                      >
                        My Quotes
                      </Link>
                    )}
                    <Link
                      href="/installer/portal"
                      onClick={() => setMobileOpen(false)}
                      className="px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                    >
                      Installer Login
                    </Link>
                  </nav>

                  {/* Mobile CTA */}
                  <div className="p-4 border-t border-border">
                    <Button asChild className="w-full font-semibold">
                      <Link href="/quote-request" onClick={() => setMobileOpen(false)}>
                        Get a Quote
                      </Link>
                    </Button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      {/* ── Cookie / session notice ───────────────────────────────── */}
      {!cookieNoticeDismissed && (
        <div className="border-t border-border bg-muted/50 py-3 px-4">
          <div className="container mx-auto max-w-6xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground leading-relaxed">
              This site uses essential session cookies for authentication and core
              functionality. No analytics or marketing cookies are used.{" "}
              <Link href="/cookie-policy" className="text-primary underline hover:no-underline">
                Cookie Policy
              </Link>
            </p>
            <Button
              variant="outline"
              size="sm"
              className="shrink-0 h-7 text-xs"
              onClick={dismissCookieNotice}
            >
              OK
            </Button>
          </div>
        </div>
      )}

      {/* ── Footer ─────────────────────────────────────────────────── */}
      <footer className="border-t bg-muted/40 py-12 md:py-16">
        <div className="container mx-auto max-w-6xl px-4 md:px-8">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
            <div className="col-span-1 md:col-span-2">
              <Link href="/" className="flex items-center gap-2 mb-4">
                <div className="bg-foreground text-background p-1.5 rounded-md">
                  <Battery className="w-5 h-5" />
                </div>
                <span className="font-bold text-lg">Procura ESS™</span>
              </Link>
              <p className="text-sm text-muted-foreground max-w-xs leading-relaxed">
                Finland's independent battery storage marketplace. Compare energy storage solutions and
                qualified installation quotes — for homeowners, businesses, and commercial sites.
              </p>
            </div>

            <div>
              <h4 className="font-semibold mb-4 text-foreground">Get Quotes</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/quote-request" className="hover:text-foreground transition-colors">Get Installation Quotes</Link></li>
                <li><Link href="/quote-request?type=commercial" className="hover:text-foreground transition-colors">Request a BESS Proposal</Link></li>
                <li><Link href="/#process" className="hover:text-foreground transition-colors">How It Works</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4 text-foreground">Learn &amp; Calculate</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/knowledge" className="hover:text-foreground transition-colors">Making Sense of ESS</Link></li>
                <li><Link href="/calculators/residential" className="hover:text-foreground transition-colors">Residential Payback Calculator</Link></li>
                <li><Link href="/calculators/commercial" className="hover:text-foreground transition-colors">Commercial Payback Calculator</Link></li>
                <li><Link href="/calculators/industrial" className="hover:text-foreground transition-colors">C&amp;I Feasibility Screening</Link></li>
                <li><Link href="/knowledge/ess-glossary" className="hover:text-foreground transition-colors">ESS Glossary</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4 text-foreground">Installers</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/installer/register" className="hover:text-foreground transition-colors">Register as an Installer</Link></li>
                <li><Link href="/installer/portal" className="hover:text-foreground transition-colors">Installer Portal Login</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-muted-foreground">
            <p>© {new Date().getFullYear()} Procura ESS™ · Business ID 3469684-3. All rights reserved.</p>
            <div className="flex gap-4">
              <Link href="/privacy-policy" className="hover:text-foreground transition-colors">Privacy Policy</Link>
              <Link href="/terms-of-service" className="hover:text-foreground transition-colors">Terms of Service</Link>
              <Link href="/cookie-policy" className="hover:text-foreground transition-colors">Cookie Policy</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
