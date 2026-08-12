import { ReactNode } from "react";
import { Link } from "wouter";
import { Battery } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-background font-sans">
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto h-16 max-w-6xl px-4 md:px-8 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group outline-none">
            <div className="bg-primary text-primary-foreground p-1.5 rounded-md">
              <Battery className="w-5 h-5" />
            </div>
            <span className="font-bold text-lg tracking-tight">Procura ESS™</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            <Link href="/#journeys" className="hover:text-foreground transition-colors">Solutions</Link>
            <Link href="/#process" className="hover:text-foreground transition-colors">How It Works</Link>
            <Link href="/knowledge" className="hover:text-foreground transition-colors">Learn</Link>
            <Link href="/calculators/residential" className="hover:text-foreground transition-colors">Calculate</Link>
            <Link href="/#network" className="hover:text-foreground transition-colors">For Installers</Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link href="/installer/portal"
              className="text-sm font-medium text-muted-foreground hover:text-foreground hidden sm:block transition-colors">
              Installer Login
            </Link>
            <Button asChild size="sm" className="font-semibold">
              <Link href="/quote-request">Get a Quote</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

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
                <li><Link href="/knowledge/ess-glossary" className="hover:text-foreground transition-colors">ESS Glossary</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4 text-foreground">Installers</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/installer/register" className="hover:text-foreground transition-colors">Register as an Installer</Link></li>
                <li><Link href="/installer/portal" className="hover:text-foreground transition-colors">Installer Portal Login</Link></li>
                <li><Link href="/sign-in" className="hover:text-foreground transition-colors">Admin Login</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-12 pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-muted-foreground">
            <p>© {new Date().getFullYear()} Procura ESS™ · Business ID 3469684-3. All rights reserved.</p>
            <div className="flex gap-4">
              <a href="#" className="hover:text-foreground transition-colors">Privacy Policy</a>
              <a href="#" className="hover:text-foreground transition-colors">Terms of Service</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
