import { useTranslation } from "react-i18next";
import { Link } from "wouter";
import { PublicLayout } from "@/components/public-layout";
import { PageMeta } from "@/components/seo/page-meta";
import { AlertTriangle } from "lucide-react";
import { PrivacyPolicyContent } from "./content/privacy-policy-content";

export default function PrivacyPolicyPage() {
  const { t, i18n } = useTranslation();

  return (
    <PublicLayout>
      <PageMeta title={t("meta.legal.privacy.title")} description={t("meta.legal.privacy.description")} />
      <div className="container mx-auto max-w-3xl px-4 md:px-8 py-12">

        {/* Beta preview notice */}
        <div className="mb-8 border border-amber-300 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-700 rounded-xl p-4 flex gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-amber-800 dark:text-amber-300">
            <strong>Beta Preview — Legal Review in Progress.</strong> This document reflects the
            platform's current data practices in good faith. Final legal entity details, data
            retention periods, and third-party transfer mechanisms are being confirmed with a
            qualified Finnish-law practitioner before public launch. This document does not
            constitute legal advice. Beta users accessing this service have been invited directly
            and are aware of its pre-launch status.
          </div>
        </div>

        <h1 className="text-3xl font-bold mb-2">Privacy Policy</h1>
        <p className="text-sm text-muted-foreground mb-8">
          Beta preview · effective date to be confirmed before public launch ·{" "}
          <span className="font-semibold text-amber-700">BETA PREVIEW</span>
        </p>

        {/* Locale-switched prose */}
        <PrivacyPolicyContent locale={i18n.language} />

        <div className="mt-12 pt-8 border-t border-border flex gap-4 text-sm text-muted-foreground">
          <Link href="/terms-of-service" className="hover:text-foreground transition-colors">Terms of Service</Link>
          <Link href="/cookie-policy" className="hover:text-foreground transition-colors">Cookie Policy</Link>
          <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
        </div>
      </div>
    </PublicLayout>
  );
}
