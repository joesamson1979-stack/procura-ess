import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "wouter";
import { PublicLayout } from "@/components/public-layout";
import { PageMeta } from "@/components/seo/page-meta";
import { CookieSettingsModal } from "@/components/cookie-settings-modal";
import { getConsentState } from "@/lib/analytics";
import { AlertTriangle, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CookiePolicyContent } from "./content/cookie-policy-content";

export default function CookiePolicyPage() {
  const { t, i18n } = useTranslation();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const currentConsent = getConsentState();

  return (
    <PublicLayout>
      <PageMeta title={t("meta.legal.cookie.title")} description={t("meta.legal.cookie.description")} />
      <div className="container mx-auto max-w-3xl px-4 md:px-8 py-12">

        {/* Beta notice */}
        <div className="mb-8 border border-amber-300 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-700 rounded-xl p-4 flex gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-amber-800 dark:text-amber-300">
            <strong>Beta Preview — Legal Review in Progress.</strong> The formal legal-basis
            classification for authentication cookies under the Finnish Act on Electronic
            Communications Services (917/2014) will be confirmed with a qualified
            Finnish-law practitioner before public launch.
          </div>
        </div>

        <h1 className="text-3xl font-bold mb-2">Cookie &amp; Analytics Policy</h1>
        <p className="text-sm text-muted-foreground mb-8">
          Beta preview · effective date confirmed at public launch ·{" "}
          <span className="font-semibold text-amber-700">BETA PREVIEW</span>
        </p>

        {/* Current consent status + change link */}
        <div className="mb-8 flex items-center justify-between gap-4 p-4 border border-border rounded-xl bg-muted/30">
          <div className="text-sm">
            <p className="font-medium text-foreground">Your current analytics preference</p>
            <p className="text-muted-foreground text-xs mt-0.5">
              {currentConsent === "granted"
                ? "✅ Analytics accepted — Google Analytics 4 is active."
                : currentConsent === "rejected"
                ? "❌ Analytics rejected — Google Analytics 4 is not active."
                : "⬜ Not yet decided — Google Analytics 4 is not active."}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="shrink-0 gap-1.5"
            onClick={() => setSettingsOpen(true)}
          >
            <Settings className="w-3.5 h-3.5" />
            Change preference
          </Button>
        </div>

        {/* Locale-switched prose */}
        <CookiePolicyContent locale={i18n.language} />

        {/* Manage consent button (kept in wrapper) */}
        <div className="mt-8">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => setSettingsOpen(true)}
          >
            <Settings className="w-3.5 h-3.5" />
            Open cookie preferences
          </Button>
        </div>

        <div className="mt-12 pt-8 border-t border-border flex gap-4 text-sm text-muted-foreground">
          <Link href="/privacy-policy" className="hover:text-foreground transition-colors">Privacy Policy</Link>
          <Link href="/terms-of-service" className="hover:text-foreground transition-colors">Terms of Service</Link>
          <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
        </div>
      </div>

      <CookieSettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </PublicLayout>
  );
}
