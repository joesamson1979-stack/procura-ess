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
            <span className="font-bold text-lg tracking-tight">Procura ESS</span>
          </Link>
          
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            <Link href="/#solutions" className="hover:text-foreground transition-colors">Solutions</Link>
            <Link href="/#process" className="hover:text-foreground transition-colors">Process</Link>
            <Link href="/#network" className="hover:text-foreground transition-colors">Installer Network</Link>
          </nav>

          <div className="flex items-center gap-4">
            <Link href="/sign-in" className="text-sm font-medium text-muted-foreground hover:text-foreground hidden sm:block">
              Partner Login
            </Link>
            <Button asChild size="sm" className="font-semibold">
              <Link href="/rfq">Request Trade Pricing</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {children}
      </main>

      <footer className="border-t bg-muted/40 py-12 md:py-16">
        <div className="container mx-auto max-w-6xl px-4 md:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="col-span-1 md:col-span-2">
              <Link href="/" className="flex items-center gap-2 mb-4">
                <div className="bg-foreground text-background p-1.5 rounded-md">
                  <Battery className="w-5 h-5" />
                </div>
                <span className="font-bold text-lg">Procura ESS</span>
              </Link>
              <p className="text-sm text-muted-foreground max-w-xs leading-relaxed">
                Smarter energy storage procurement. We source battery storage, hybrid inverters, and energy technology for installers and commercial customers across Finland.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4 text-foreground">Services</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/rfq" className="hover:text-foreground transition-colors">Request Quotation</Link></li>
                <li><Link href="/" className="hover:text-foreground transition-colors">Residential ESS</Link></li>
                <li><Link href="/" className="hover:text-foreground transition-colors">C&I Solutions</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4 text-foreground">Company</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/sign-in" className="hover:text-foreground transition-colors">Partner Portal</Link></li>
                <li><a href="#" className="hover:text-foreground transition-colors">About Us</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Contact</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-12 pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-muted-foreground">
            <p>© {new Date().getFullYear()} Procura ESS Oy. All rights reserved.</p>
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