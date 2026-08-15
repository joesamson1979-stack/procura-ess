import { useTranslation } from "react-i18next";
import { Link } from "wouter";
import { PublicLayout } from "@/components/public-layout";
import { PageMeta } from "@/components/seo/page-meta";
import { AlertTriangle } from "lucide-react";
import { TermsOfServiceContent } from "./content/terms-of-service-content";

export default function TermsOfServicePage() {
  const { t, i18n } = useTranslation();

  return (
    <PublicLayout>
      <PageMeta title={t("meta.legal.terms.title")} description={t("meta.legal.terms.description")} />
      <div className="container mx-auto max-w-3xl px-4 md:px-8 py-12">

        {/* Beta preview notice */}
        <div className="mb-8 border border-amber-300 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-700 rounded-xl p-4 flex gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-amber-800 dark:text-amber-300">
            <strong>Beta Preview — Legal Review in Progress.</strong> These Terms of Service
            reflect the platform's intended operating rules in good faith. Specific liability
            limits, governing-law details, and other provisions requiring legal sign-off will
            be finalised with a qualified Finnish-law practitioner before public launch. This
            document does not constitute legal advice. Beta users accessing this service have
            been invited directly and are aware of its pre-launch status.
          </div>
        </div>

        <h1 className="text-3xl font-bold mb-2">Terms of Service</h1>
        <p className="text-sm text-muted-foreground mb-8">
          Beta preview · effective date to be confirmed before public launch ·{" "}
          <span className="font-semibold text-amber-700">BETA PREVIEW</span>
        </p>

        {/* Locale-switched prose */}
        <TermsOfServiceContent locale={i18n.language} />

        <div className="mt-12 pt-8 border-t border-border flex gap-4 text-sm text-muted-foreground">
          <Link href="/privacy-policy" className="hover:text-foreground transition-colors">Privacy Policy</Link>
          <Link href="/cookie-policy" className="hover:text-foreground transition-colors">Cookie Policy</Link>
          <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
        </div>
      </div>
    </PublicLayout>
  );
}
