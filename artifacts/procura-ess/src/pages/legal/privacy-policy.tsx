import { useTranslation } from "react-i18next";
import { Link } from "wouter";
import { PublicLayout } from "@/components/public-layout";
import { PageMeta } from "@/components/seo/page-meta";
import { AlertTriangle } from "lucide-react";

export default function PrivacyPolicyPage() {
  const { t } = useTranslation();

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

        <div className="prose prose-neutral max-w-none space-y-8 text-foreground">

          <section>
            <h2 className="text-xl font-semibold mb-3">1. Data Controller</h2>
            <p className="text-muted-foreground leading-relaxed">
              The data controller for personal data processed through this service is:
            </p>
            <div className="mt-3 bg-muted/40 rounded-lg p-4 text-sm space-y-1">
              <p><strong>Procura ESS™</strong></p>
              <p>Business ID: 3469684-3</p>
              <p>Finland</p>
              <p>Contact: <a href="mailto:hello@procuraess.fi" className="text-primary underline">hello@procuraess.fi</a></p>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">2. Personal Data We Collect</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">
              We collect the following categories of personal data when you use our services:
            </p>
            <ul className="list-disc list-inside space-y-2 text-muted-foreground text-sm">
              <li><strong>Contact information:</strong> Name, email address, telephone number</li>
              <li><strong>Location data:</strong> Postcode, municipality, property address</li>
              <li><strong>Property data:</strong> Property type, build decade, electrical configuration</li>
              <li><strong>Energy data:</strong> Annual electricity consumption, solar system details</li>
              <li><strong>Business data (commercial enquiries):</strong> Company name, Finnish Business ID (Y-tunnus), VAT number, contact person role</li>
              <li><strong>Account data:</strong> Email address and authentication credentials managed by Clerk Inc. (our authentication provider)</li>
              <li><strong>Uploaded documents:</strong> Electricity bills, site photographs, and other files you choose to attach to your enquiry</li>
              <li><strong>Communication records:</strong> Records of correspondence between you and Procura ESS™</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">3. Legal Basis for Processing</h2>
            <div className="space-y-3 text-sm text-muted-foreground">
              <div className="bg-muted/30 rounded-lg p-3">
                <p><strong>Contract performance (Article 6(1)(b) GDPR)</strong></p>
                <p className="mt-1">Processing your contact, property, and energy data is necessary to provide the quote-facilitation service you have requested.</p>
              </div>
              <div className="bg-muted/30 rounded-lg p-3">
                <p><strong>Legitimate interests (Article 6(1)(f) GDPR)</strong></p>
                <p className="mt-1">Improving our platform, preventing fraud, and managing our installer network on the basis of our legitimate business interests, where these do not override your fundamental rights.</p>
              </div>
              <div className="bg-muted/30 rounded-lg p-3">
                <p><strong>Legal obligation (Article 6(1)(c) GDPR)</strong></p>
                <p className="mt-1">Retaining business records as required by Finnish accounting and tax law.</p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">4. How We Use Your Data</h2>
            <ul className="list-disc list-inside space-y-2 text-muted-foreground text-sm">
              <li>Processing and managing your installation quote request</li>
              <li>Sharing your project details (but not your contact information without your consent) with verified installers invited to tender for your project</li>
              <li>Communicating with you about your project status</li>
              <li>Managing installer applications and network quality</li>
              <li>Improving and operating our platform</li>
              <li>Complying with legal and regulatory obligations</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">5. Data Sharing and Third Parties</h2>
            <p className="text-muted-foreground text-sm mb-3">We share personal data with the following categories of recipients:</p>
            <div className="space-y-3 text-sm text-muted-foreground">
              <div className="border border-border rounded-lg p-3">
                <p><strong>Verified installers (limited data):</strong> Project specification and location are shared with invited installers. Your direct contact details are shared only after you have selected an installer.</p>
              </div>
              <div className="border border-border rounded-lg p-3">
                <p><strong>Clerk Inc. (authentication):</strong> Manages your account credentials. Data processed under Clerk's own privacy policy and Data Processing Agreement.</p>
              </div>
              <div className="border border-border rounded-lg p-3">
                <p><strong>Google Cloud Platform (file storage):</strong> Uploaded documents are stored in Google Cloud Storage. Data processed under Google's Data Processing Agreement.</p>
              </div>
              <div className="border border-border rounded-lg p-3">
                <p><strong>Resend (transactional email):</strong> Confirmation and notification emails are sent via Resend. Data processed under Resend's Data Processing Agreement. The specific international transfer mechanism applicable to this provider will be confirmed before public launch.</p>
              </div>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">We do not sell your personal data to third parties. We do not share your data with unvetted parties.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">6. Data Retention</h2>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p><strong>Active enquiries and projects:</strong> Retained for the duration of the project and for a period thereafter to be confirmed before public launch, taking into account applicable Finnish law and our legitimate business interests.</p>
              <p><strong>Installer applications:</strong> Retained for a period to be confirmed before public launch, from the date of application or last activity.</p>
              <p><strong>Accounting and legal records:</strong> Retained for 6 years in accordance with Finnish Accounting Act (Kirjanpitolaki 1997/1336) requirements.</p>
              <p><strong>Account data:</strong> Retained until you close your account, subject to legal retention requirements.</p>
            </div>
            <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">Specific retention periods for each category will be confirmed with legal counsel before public launch.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">7. Your Rights</h2>
            <p className="text-muted-foreground text-sm mb-3">Under the GDPR and Finnish data protection law, you have the following rights:</p>
            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
              <li><strong>Right of access</strong> — to obtain a copy of your personal data</li>
              <li><strong>Right to rectification</strong> — to correct inaccurate data</li>
              <li><strong>Right to erasure</strong> — to request deletion of your data, subject to legal retention requirements</li>
              <li><strong>Right to restriction</strong> — to limit how we process your data in certain circumstances</li>
              <li><strong>Right to data portability</strong> — to receive your data in a structured, machine-readable format</li>
              <li><strong>Right to object</strong> — to object to processing based on legitimate interests</li>
            </ul>
            <p className="mt-3 text-sm text-muted-foreground">
              To exercise any of these rights, contact us at{" "}
              <a href="mailto:hello@procuraess.fi" className="text-primary underline">hello@procuraess.fi</a>.
              You also have the right to lodge a complaint with the Finnish Data Protection Ombudsman
              (Tietosuojavaltuutettu,{" "}
              <a href="https://tietosuoja.fi" target="_blank" rel="noopener noreferrer" className="text-primary underline">tietosuoja.fi</a>).
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">8. International Transfers</h2>
            <p className="text-muted-foreground text-sm">
              Some of our service providers (including Clerk Inc. and Resend) may process data
              outside the European Economic Area. Where this occurs, we rely on appropriate
              safeguards including Standard Contractual Clauses approved by the European Commission.
              The specific transfer mechanism applicable to each provider will be confirmed and
              documented before public launch.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">9. Security</h2>
            <p className="text-muted-foreground text-sm">
              We implement appropriate technical and organisational measures to protect your personal data,
              including encrypted transmission (TLS), access controls, and regular security reviews.
              Despite these measures, no internet transmission is completely secure.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">10. Changes to This Policy</h2>
            <p className="text-muted-foreground text-sm">
              We may update this Privacy Policy from time to time. Material changes will be
              communicated by email or by a prominent notice on this website. The date at the
              top of this page indicates when the policy was last updated.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">11. Contact</h2>
            <p className="text-muted-foreground text-sm">
              For any privacy-related questions or to exercise your rights, contact us at:{" "}
              <a href="mailto:hello@procuraess.fi" className="text-primary underline">
                hello@procuraess.fi
              </a>
            </p>
          </section>
        </div>

        <div className="mt-12 pt-8 border-t border-border flex gap-4 text-sm text-muted-foreground">
          <Link href="/terms-of-service" className="hover:text-foreground transition-colors">Terms of Service</Link>
          <Link href="/cookie-policy" className="hover:text-foreground transition-colors">Cookie Policy</Link>
          <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
        </div>
      </div>
    </PublicLayout>
  );
}
