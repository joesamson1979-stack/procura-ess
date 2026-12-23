import { ReactNode, useState } from "react";
import { Link } from "wouter";
import { useAuth } from "@workspace/auth-web";
import { useTranslation } from "react-i18next";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ConsentBanner } from "@/components/consent-banner";
import { CookieSettingsModal } from "@/components/cookie-settings-modal";
import { ProcuraLogo } from "@/components/procura-logo";

export function PublicLayout({ children }: { children: ReactNode }) {
  const { isAuthenticated: isSignedIn, login } = useAuth();
  const { t } = useTranslation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const navLinks = [
    { href: "/#journeys", label: t("nav.solutions") },
    { href: "/#process",  label: t("nav.howItWorks") },
    { href: "/knowledge", label: t("nav.learn") },
    { href: "/professional-resources", label: "Professional resources" },
    { href: "/calculators/residential", label: t("nav.calculate") },
    { href: "/calculators/industrial",  label: t("nav.ciFeasibility") },
    { href: "/#network",  label: t("nav.forInstallers") },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background font-sans">
      {/* ── Header ─────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto h-16 max-w-6xl px-4 md:px-8 flex items-center justify-between">

          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group outline-none flex-shrink-0" aria-label={t("layout.ariaLabels.home")}>
            <ProcuraLogo className="hidden md:block w-[243px] h-auto" />
            <ProcuraLogo compact className="md:hidden w-[48.6px] h-[48.6px]" />
          </Link>

          {/* Desktop nav */}
          <nav aria-label={t("layout.ariaLabels.mainNav")} className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            {navLinks.map(({ href, label }) => (
              <Link key={href} href={href} className="hover:text-foreground transition-colors">
                {label}
              </Link>
            ))}
          </nav>

          {/* Desktop right actions */}
          <div className="hidden md:flex items-center gap-2">
            <LanguageSwitcher compact />
            {isSignedIn && (
              <Link
                href="/portal"
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-2"
              >
                {t("nav.myQuotes")}
              </Link>
            )}
            <Link
              href="/installer/portal"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-2"
            >
              {t("nav.installerLogin")}
            </Link>
            {/*
              The only route into /login from the UI. A button rather than a
              Link because login() carries the current page as returnTo and
              keeps the locale prefix — both of which a static href would drop.
            */}
            {!isSignedIn && (
              <button
                type="button"
                onClick={login}
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-2"
              >
                {t("nav.signIn")}
              </button>
            )}
            <Button asChild size="sm" className="font-semibold">
              <Link href="/quote-request">{t("nav.getAQuote")}</Link>
            </Button>
          </div>

          {/* Mobile: CTA + hamburger */}
          <div className="flex md:hidden items-center gap-2">
            <Button asChild size="sm" className="font-semibold text-xs">
              <Link href="/quote-request">{t("nav.getAQuote")}</Link>
            </Button>

            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <button
                  aria-label={t("layout.ariaLabels.openMenu")}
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
                      className="flex items-center"
                      onClick={() => setMobileOpen(false)}
                      aria-label={t("layout.ariaLabels.home")}
                    >
                      <ProcuraLogo className="w-[180px] h-auto" />
                    </Link>
                    <SheetClose asChild>
                      <button aria-label={t("layout.ariaLabels.closeMenu")} className="p-1 text-muted-foreground hover:text-foreground">
                        <X className="w-5 h-5" />
                      </button>
                    </SheetClose>
                  </div>

                  {/* Nav links */}
                  <nav aria-label={t("layout.ariaLabels.mobileNav")} className="flex flex-col p-4 gap-1 flex-1">
                    {navLinks.map(({ href, label }) => (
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
                        {t("nav.myQuotes")}
                      </Link>
                    )}
                    <Link
                      href="/installer/portal"
                      onClick={() => setMobileOpen(false)}
                      className="px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                    >
                      {t("nav.installerLogin")}
                    </Link>
                    {!isSignedIn && (
                      <button
                        type="button"
                        onClick={() => {
                          setMobileOpen(false);
                          login();
                        }}
                        className="px-3 py-2.5 rounded-lg text-left text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                      >
                        {t("nav.signIn")}
                      </button>
                    )}

                    {/* Language switcher in mobile sheet */}
                    <div className="px-3 py-1">
                      <LanguageSwitcher onSwitch={() => setMobileOpen(false)} />
                    </div>
                  </nav>

                  {/* Mobile CTA */}
                  <div className="p-4 border-t border-border">
                    <Button asChild className="w-full font-semibold">
                      <Link href="/quote-request" onClick={() => setMobileOpen(false)}>
                        {t("nav.getAQuote")}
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

      {/* ── GDPR consent banner (shown only while consent is undecided) ────── */}
      <ConsentBanner onSettings={() => setSettingsOpen(true)} />

      {/* ── Cookie preferences modal ──────────────────────────────────────── */}
      <CookieSettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {/* ── Footer ─────────────────────────────────────────────────── */}
      <footer className="border-t bg-muted/40 py-12 md:py-16" aria-label={t("layout.ariaLabels.footer")}>
        <div className="container mx-auto max-w-6xl px-4 md:px-8">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
            <div className="col-span-1 md:col-span-2">
              <Link href="/" className="flex items-center gap-2 mb-4" aria-label={t("layout.ariaLabels.home")}>
                <ProcuraLogo variant="black" className="w-[220px] h-auto" />
              </Link>
              <p className="text-sm text-muted-foreground max-w-xs leading-relaxed">
                {t("footer.tagline")}
              </p>
            </div>

            <div>
              <h2 className="font-semibold mb-4 text-foreground text-sm">{t("footer.getQuotes.heading")}</h2>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/quote-request" className="hover:text-foreground transition-colors">{t("footer.getQuotes.installation")}</Link></li>
                <li><Link href="/quote-request?type=commercial" className="hover:text-foreground transition-colors">{t("footer.getQuotes.bess")}</Link></li>
                <li><Link href="/#process" className="hover:text-foreground transition-colors">{t("footer.getQuotes.howItWorks")}</Link></li>
              </ul>
            </div>

            <div>
              <h2 className="font-semibold mb-4 text-foreground text-sm">{t("footer.learn.heading")}</h2>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/knowledge" className="hover:text-foreground transition-colors">{t("footer.learn.making")}</Link></li>
                <li><Link href="/professional-resources" className="hover:text-foreground transition-colors">Professional resources</Link></li>
                <li><Link href="/calculators/residential" className="hover:text-foreground transition-colors">{t("footer.learn.residential")}</Link></li>
                <li><Link href="/calculators/commercial" className="hover:text-foreground transition-colors">{t("footer.learn.commercial")}</Link></li>
                <li><Link href="/calculators/industrial" className="hover:text-foreground transition-colors">{t("footer.learn.ci")}</Link></li>
                <li><Link href="/knowledge/ess-glossary" className="hover:text-foreground transition-colors">{t("footer.learn.glossary")}</Link></li>
              </ul>
            </div>

            <div>
              <h2 className="font-semibold mb-4 text-foreground text-sm">{t("footer.installers.heading")}</h2>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/installer/register" className="hover:text-foreground transition-colors">{t("footer.installers.register")}</Link></li>
                <li><Link href="/installer/portal" className="hover:text-foreground transition-colors">{t("footer.installers.portal")}</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-muted-foreground">
            <p>{t("layout.footer.copyright", { year: new Date().getFullYear() }).replace("Procura ESS™", "PROCURA-ESS")}</p>
            <nav aria-label={t("layout.ariaLabels.legalNav")} className="flex flex-wrap gap-4 items-center">
              <Link href="/privacy-policy" className="hover:text-foreground transition-colors">{t("layout.footer.privacyPolicy")}</Link>
              <Link href="/terms-of-service" className="hover:text-foreground transition-colors">{t("layout.footer.termsOfService")}</Link>
              <Link href="/cookie-policy" className="hover:text-foreground transition-colors">{t("layout.footer.cookiePolicy")}</Link>
              {/* Cookie preferences entry point — always accessible */}
              <button
                onClick={() => setSettingsOpen(true)}
                className="hover:text-foreground transition-colors underline hover:no-underline"
              >
                {t("consent.manageLink")}
              </button>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
