import { useTranslation } from "react-i18next";
import { Link } from "wouter";
import { PublicLayout } from "@/components/public-layout";
import { PageMeta } from "@/components/seo/page-meta";
import { AlertTriangle } from "lucide-react";

export default function TermsOfServicePage() {
  const { t } = useTranslation();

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

        <div className="space-y-8 text-foreground">

          <section>
            <h2 className="text-xl font-semibold mb-3">1. About This Service</h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Procura ESS™ (Business ID 3469684-3, "we", "us", "Procura") operates an independent
              battery energy storage system (BESS) procurement platform connecting property owners and
              commercial organisations in Finland with verified installation companies.
              We are a procurement platform — we facilitate quotations but we are not a party
              to any installation contract between a customer and an installer.
            </p>
            <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
              This service is currently in invite-only beta. These terms apply to beta participants during this period.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">2. Acceptance of Terms</h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              By submitting a quote request, creating an account, or accessing our services,
              you agree to be bound by these Terms of Service and our{" "}
              <Link href="/privacy-policy" className="text-primary underline">Privacy Policy</Link>.
              If you do not agree, please do not use this service.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">3. Services Provided</h2>
            <p className="text-muted-foreground text-sm leading-relaxed mb-2">Procura provides:</p>
            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
              <li>A platform for submitting battery storage installation enquiries</li>
              <li>Qualification and packaging of enquiries for presentation to verified installers</li>
              <li>A sealed-tender process for receiving and comparing competitive quotations</li>
              <li>An installer application and verification process</li>
              <li>Educational content and indicative financial calculators</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">4. Calculator Disclaimer</h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Our payback and savings calculators produce indicative estimates only, based on
              published Finnish market data. Results are not financial advice, investment advice,
              or a guarantee of savings. Actual savings depend on individual tariff, usage pattern,
              battery performance, aggregator terms, grid conditions, and future electricity market prices.
              You should seek independent professional advice before making any investment decision.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">5. Customer Obligations</h2>
            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
              <li>Provide accurate and complete information in your enquiry</li>
              <li>Respond promptly to requests for clarification from Procura or invited installers</li>
              <li>Not submit speculative enquiries with no genuine intention to proceed</li>
              <li>Not contact installers invited to tender outside the Procura platform during the tender period</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">6. Installer Obligations</h2>
            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
              <li>Maintain all required Finnish licences, registrations, and insurance throughout network membership</li>
              <li>Submit only accurate, good-faith quotations in response to tender invitations</li>
              <li>Not contact customers outside the Procura platform before a tender is awarded</li>
              <li>Not disclose the contents of sealed tenders to other installers</li>
              <li>Notify Procura promptly of any material change to company status, licence, or insurance</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">7. No Warranty on Installer Performance</h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Procura verifies installer credentials at the time of application but does not
              guarantee the quality, timeliness, or outcome of any installation carried out by
              a network installer. Any contract for installation works is solely between the
              customer and the installer. Procura is not a party to such contracts and accepts
              no liability for defects, delays, or disputes arising from installation works.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">8. Intellectual Property</h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              All content on this platform (excluding third-party market data credited to their
              respective sources) is the property of Procura ESS™ and may not be reproduced
              without written permission.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">9. Limitation of Liability</h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              To the maximum extent permitted by Finnish law, Procura's liability for any claim
              arising from use of this platform is limited. We are not liable for indirect,
              consequential, or economic loss arising from use of calculator estimates, installer
              performance, or service unavailability. The specific liability cap applicable to
              different user categories (consumers vs. businesses) will be confirmed with legal
              counsel and set out in the final public-launch version of these Terms.
            </p>
            <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
              A specific monetary liability cap is not stated in this beta preview. The final public-launch Terms will include a legally confirmed cap appropriate under Finnish consumer and commercial law.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">10. Governing Law and Jurisdiction</h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              These Terms are governed by the laws of Finland. Any dispute shall be subject to
              the exclusive jurisdiction of the courts of Finland, with Helsinki District Court
              (Helsingin käräjäoikeus) as the first instance court. The applicability of specific
              provisions to consumer users will be confirmed in the final public-launch version
              in accordance with Finnish consumer protection law.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">11. Changes to These Terms</h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              We may update these Terms from time to time. Continued use of the service after
              notification of changes constitutes acceptance of the revised Terms.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">12. Contact</h2>
            <p className="text-muted-foreground text-sm">
              Legal and general enquiries:{" "}
              <a href="mailto:hello@procuraess.fi" className="text-primary underline">
                hello@procuraess.fi
              </a>
            </p>
          </section>
        </div>

        <div className="mt-12 pt-8 border-t border-border flex gap-4 text-sm text-muted-foreground">
          <Link href="/privacy-policy" className="hover:text-foreground transition-colors">Privacy Policy</Link>
          <Link href="/cookie-policy" className="hover:text-foreground transition-colors">Cookie Policy</Link>
          <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
        </div>
      </div>
    </PublicLayout>
  );
}
