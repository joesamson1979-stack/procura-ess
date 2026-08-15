import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "wouter";
import { PublicLayout } from "@/components/public-layout";
import { PageMeta } from "@/components/seo/page-meta";
import { CookieSettingsModal } from "@/components/cookie-settings-modal";
import { getConsentState } from "@/lib/analytics";
import { AlertTriangle, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function CookiePolicyPage() {
  const { t } = useTranslation();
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

        <div className="space-y-8 text-foreground">

          <section>
            <h2 className="text-xl font-semibold mb-3">1. What Are Cookies?</h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Cookies are small text files stored on your device when you visit a website.
              They help websites remember your preferences and maintain your session.
              Some are set by us; others by third-party services we integrate.
              We also use browser <strong>localStorage</strong> for some preferences — these
              are never transmitted to a server.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">2. Cookies We Always Set (Necessary)</h2>
            <p className="text-muted-foreground text-sm mb-4">
              The following cookies are strictly necessary for the service to function. They
              do not require your consent under the Finnish Act on Electronic Communications
              Services (917/2014, implementing the ePrivacy Directive 2002/58/EC).
            </p>

            <div className="space-y-4">
              <div className="border border-border rounded-xl overflow-hidden">
                <div className="bg-muted/40 px-4 py-2 border-b border-border">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Authentication Cookies (Replit Auth / session)</span>
                </div>
                <div className="p-4 space-y-3 text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                    <div>
                      <p className="font-medium font-mono text-xs">session</p>
                      <p className="text-muted-foreground text-xs mt-0.5">Signed session token (HttpOnly)</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs"><strong>Duration:</strong> Session</p>
                      <p className="text-muted-foreground text-xs"><strong>Provider:</strong> Procura ESS™</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">
                        <strong>Purpose:</strong> Maintains your signed-in state when you
                        access the customer or installer portal.
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3 text-xs text-blue-800 dark:text-blue-300">
                    <strong>Legal basis:</strong> Strictly necessary for the portal features.
                    Will be confirmed with legal counsel before public launch.
                  </div>
                </div>
              </div>

              <div className="border border-border rounded-xl overflow-hidden">
                <div className="bg-muted/40 px-4 py-2 border-b border-border">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">UI State</span>
                </div>
                <div className="p-4 text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                    <div>
                      <p className="font-medium font-mono text-xs">sidebar:state</p>
                      <p className="text-muted-foreground text-xs mt-0.5">Admin sidebar preference</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs"><strong>Duration:</strong> 7 days</p>
                      <p className="text-muted-foreground text-xs"><strong>Provider:</strong> Procura ESS™</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">
                        <strong>Purpose:</strong> Remembers admin sidebar open/closed state.
                        Only set for authenticated admin users.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">3. Analytics Cookies — Google Analytics 4 (Consent Required)</h2>
            <p className="text-muted-foreground text-sm mb-4 leading-relaxed">
              With your explicit consent, we use <strong>Google Analytics 4 (GA4)</strong>{" "}
              with measurement ID <code className="font-mono text-xs bg-muted px-1 rounded">G-HQN9RQ0RBW</code> to
              understand how visitors use Procura ESS — which pages are visited, how users
              navigate between sections, and which calculator or tool features are used most.
              This helps us improve the platform.
            </p>
            <p className="text-muted-foreground text-sm mb-4 leading-relaxed">
              <strong>Google Analytics 4 is NOT loaded or activated until you explicitly accept analytics.</strong>{" "}
              We implement Google's <em>Consent Mode v2</em>, which starts with all
              analytics storage signals denied and only activates them after you grant consent.
            </p>

            <div className="border border-border rounded-xl overflow-hidden">
              <div className="bg-muted/40 px-4 py-2 border-b border-border">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Google Analytics 4 (only set after consent)</span>
              </div>
              <div className="p-4 space-y-3 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <div>
                    <p className="font-medium font-mono text-xs">_ga</p>
                    <p className="text-muted-foreground text-xs mt-0.5">GA4 client identifier</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs"><strong>Duration:</strong> 2 years</p>
                    <p className="text-muted-foreground text-xs"><strong>Provider:</strong> Google LLC</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs">
                      <strong>Purpose:</strong> Distinguishes unique visitors to aggregate
                      usage statistics. Does not identify individuals.
                    </p>
                  </div>
                </div>
                <div className="border-t border-border/50 pt-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <div>
                    <p className="font-medium font-mono text-xs">_ga_HQN9RQ0RBW</p>
                    <p className="text-muted-foreground text-xs mt-0.5">GA4 session state</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs"><strong>Duration:</strong> 2 years</p>
                    <p className="text-muted-foreground text-xs"><strong>Provider:</strong> Google LLC</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs">
                      <strong>Purpose:</strong> Maintains session state and page-view counts
                      for the GA4 property.
                    </p>
                  </div>
                </div>

                <div className="mt-3 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg p-3 text-xs text-green-800 dark:text-green-300 space-y-1.5">
                  <p><strong>Legal basis:</strong> Consent (GDPR Art. 6(1)(a) / ePrivacy Directive Art. 5(3)).</p>
                  <p><strong>What we collect:</strong> Page URLs (no query strings containing personal data), browser/device type, country-level location, session duration, and non-PII funnel events such as <em>calculator_view</em>, <em>rfq_started</em>, <em>rfq_submitted</em>, <em>language_changed</em>.</p>
                  <p><strong>What we never send:</strong> Email addresses, names, company names, form field content, uploaded file names, or any other personal data.</p>
                  <p><strong>Data processor:</strong> Google LLC, headquartered in the United States. Data is processed under Google's EU Standard Contractual Clauses. See{" "}
                    <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="underline">Google's Privacy Policy</a>.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">4. Local Storage (Not Cookies)</h2>
            <p className="text-muted-foreground text-sm leading-relaxed mb-3">
              We use browser localStorage for the following purposes. These are not cookies
              and are never transmitted to our servers or to Google.
            </p>
            <div className="border border-border rounded-xl overflow-hidden">
              <div className="p-4 text-sm space-y-3">
                <div>
                  <p className="font-medium font-mono text-xs">procura_analytics_consent</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Stores your analytics consent choice ("granted" or "rejected") so we do
                    not ask again on subsequent visits. Cleared if you use your browser's
                    "clear site data" function.
                  </p>
                </div>
                <div className="border-t border-border/50 pt-3">
                  <p className="font-medium font-mono text-xs">procura_draft_residential / procura_draft_commercial</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Stores your unfinished quote request form data locally so you can resume
                    it later. Cleared when you submit your quote.
                  </p>
                </div>
                <div className="border-t border-border/50 pt-3">
                  <p className="font-medium font-mono text-xs">procura_calc_snap</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Stores calculator results temporarily to pre-fill a connected quote
                    request form. Cleared once used.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">5. Cookies We Do Not Set</h2>
            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
              <li>No Google Ads, remarketing, or conversion tracking cookies</li>
              <li>No ad personalisation or audience targeting</li>
              <li>No social media tracking pixels (Facebook, LinkedIn, etc.)</li>
              <li>No third-party marketing or profiling cookies</li>
              <li>No cross-site tracking cookies</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">6. Your Rights &amp; How to Manage Consent</h2>
            <p className="text-muted-foreground text-sm leading-relaxed mb-3">
              You can accept or reject analytics at any time:
            </p>
            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground mb-4">
              <li>Use the <strong>cookie consent banner</strong> that appears on your first visit.</li>
              <li>Use the <strong>Manage preferences</strong> link in the footer at any time.</li>
              <li>Use the button below on this page.</li>
              <li>Clear your browser's localStorage / cookies to reset to undecided.</li>
            </ul>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => setSettingsOpen(true)}
            >
              <Settings className="w-3.5 h-3.5" />
              Open cookie preferences
            </Button>
            <p className="text-muted-foreground text-xs mt-3 leading-relaxed">
              If you withdraw consent, analytics storage is denied via Google Consent Mode v2.
              GA4 will not store or process further measurement data for your browser.
              Previously collected aggregate statistics are not deleted from Google's servers
              (they are anonymised and not linked to you individually).
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">7. Browser-Level Controls</h2>
            <p className="text-muted-foreground text-sm leading-relaxed mb-2">
              You can also manage cookies through your browser settings. Disabling
              authentication cookies will prevent sign-in to portal features.
            </p>
            <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
              <li><a href="https://support.google.com/chrome/answer/95647" target="_blank" rel="noopener noreferrer" className="text-primary underline">Google Chrome</a></li>
              <li><a href="https://support.mozilla.org/en-US/kb/cookies-information-websites-store-on-your-computer" target="_blank" rel="noopener noreferrer" className="text-primary underline">Mozilla Firefox</a></li>
              <li><a href="https://support.apple.com/en-gb/guide/safari/sfri11471/mac" target="_blank" rel="noopener noreferrer" className="text-primary underline">Apple Safari</a></li>
              <li><a href="https://support.microsoft.com/en-us/microsoft-edge/delete-cookies-in-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09" target="_blank" rel="noopener noreferrer" className="text-primary underline">Microsoft Edge</a></li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">8. Changes to This Policy</h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              If we add new analytics tools or change how we use cookies, we will update this
              page. Where required by law, we will seek fresh consent before activating any new
              non-essential cookies.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">9. Contact</h2>
            <p className="text-muted-foreground text-sm">
              Cookie and privacy questions:{" "}
              <a href="mailto:hello@procuraess.fi" className="text-primary underline">
                hello@procuraess.fi
              </a>
            </p>
          </section>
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
