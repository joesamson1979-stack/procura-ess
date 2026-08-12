import { useEffect } from "react";
import { Link } from "wouter";
import { PublicLayout } from "@/components/public-layout";
import { AlertTriangle } from "lucide-react";

export default function CookiePolicyPage() {
  useEffect(() => {
    document.title = "Cookie Policy — Procura ESS™";
  }, []);

  return (
    <PublicLayout>
      <div className="container mx-auto max-w-3xl px-4 md:px-8 py-12">
        {/* DRAFT NOTICE */}
        <div className="mb-8 border border-amber-300 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-700 rounded-xl p-4 flex gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-amber-800 dark:text-amber-300">
            <strong>DRAFT — Pending legal review.</strong> This document requires review by a
            qualified Finnish-law practitioner to confirm the legal basis for each cookie set by
            this service, particularly the classification of authentication cookies under the
            ePrivacy Directive. It does not constitute legal advice.
          </div>
        </div>

        <h1 className="text-3xl font-bold mb-2">Cookie Policy</h1>
        <p className="text-sm text-muted-foreground mb-8">
          Last updated: [DATE — to be confirmed upon legal approval] ·{" "}
          <span className="font-semibold text-amber-700">DRAFT VERSION</span>
        </p>

        <div className="space-y-8 text-foreground">

          <section>
            <h2 className="text-xl font-semibold mb-3">1. What Are Cookies?</h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Cookies are small text files stored on your device when you visit a website.
              They help websites remember your preferences and maintain your session between pages.
              Some cookies are set by us; others are set by third-party services we use.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">2. Cookies We Set</h2>
            <p className="text-muted-foreground text-sm mb-4">
              The following cookies are currently set by this service. No third-party advertising,
              analytics tracking, or marketing cookies are present.
            </p>

            <div className="space-y-4">
              <div className="border border-border rounded-xl overflow-hidden">
                <div className="bg-muted/40 px-4 py-2 border-b border-border">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Authentication Cookies (Clerk)</span>
                </div>
                <div className="p-4 space-y-3 text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                    <div>
                      <p className="font-medium font-mono text-xs">__session</p>
                      <p className="text-muted-foreground text-xs mt-0.5">Session authentication token</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs"><strong>Duration:</strong> Session</p>
                      <p className="text-muted-foreground text-xs"><strong>Provider:</strong> Clerk Inc.</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">
                        <strong>Purpose:</strong> Maintains your signed-in session when you access
                        the customer or installer portal.
                      </p>
                    </div>
                  </div>
                  <div className="border-t border-border/50 pt-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                    <div>
                      <p className="font-medium font-mono text-xs">__client_uat</p>
                      <p className="text-muted-foreground text-xs mt-0.5">Client update token</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs"><strong>Duration:</strong> 1 year</p>
                      <p className="text-muted-foreground text-xs"><strong>Provider:</strong> Clerk Inc.</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">
                        <strong>Purpose:</strong> Synchronises authentication state across browser
                        tabs and after session changes.
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3 text-xs text-blue-800 dark:text-blue-300">
                    <strong>Legal basis [DRAFT — to be confirmed]:</strong> These authentication cookies
                    are considered strictly necessary for the operation of the signed-in portal features
                    of this service. Under the Finnish Act on Electronic Communications Services
                    (917/2014, implementing ePrivacy Directive 2002/58/EC), strictly necessary cookies
                    do not require prior consent. This classification requires legal confirmation.
                  </div>
                </div>
              </div>

              <div className="border border-border rounded-xl overflow-hidden">
                <div className="bg-muted/40 px-4 py-2 border-b border-border">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">UI State Cookies</span>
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
                        <strong>Purpose:</strong> Remembers whether the admin sidebar is open or
                        closed. Only set for authenticated admin users.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">3. Local Storage</h2>
            <p className="text-muted-foreground text-sm leading-relaxed mb-3">
              In addition to cookies, we use browser local storage for the following purposes.
              Local storage items are not transmitted to servers and are not cookies under the
              ePrivacy Directive:
            </p>
            <div className="border border-border rounded-xl overflow-hidden">
              <div className="p-4 text-sm space-y-3">
                <div>
                  <p className="font-medium font-mono text-xs">procura_draft_residential</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Stores your unfinished residential quote request form data locally so you can
                    resume it later. Cleared when you submit your quote.
                  </p>
                </div>
                <div className="border-t border-border/50 pt-3">
                  <p className="font-medium font-mono text-xs">procura_draft_commercial</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Stores your unfinished commercial quote request form data locally.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">4. Cookies We Do Not Set</h2>
            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
              <li>No advertising or retargeting cookies</li>
              <li>No third-party analytics cookies (e.g. Google Analytics)</li>
              <li>No social media tracking pixels</li>
              <li>No marketing or profiling cookies</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">5. Managing Cookies</h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              You can control cookies through your browser settings. Note that disabling
              authentication cookies will prevent you from signing in to your portal account.
              Instructions for managing cookies in common browsers:
            </p>
            <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
              <li><a href="https://support.google.com/chrome/answer/95647" target="_blank" rel="noopener noreferrer" className="text-primary underline">Google Chrome</a></li>
              <li><a href="https://support.mozilla.org/en-US/kb/cookies-information-websites-store-on-your-computer" target="_blank" rel="noopener noreferrer" className="text-primary underline">Mozilla Firefox</a></li>
              <li><a href="https://support.apple.com/en-gb/guide/safari/sfri11471/mac" target="_blank" rel="noopener noreferrer" className="text-primary underline">Apple Safari</a></li>
              <li><a href="https://support.microsoft.com/en-us/microsoft-edge/delete-cookies-in-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09" target="_blank" rel="noopener noreferrer" className="text-primary underline">Microsoft Edge</a></li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">6. Changes to This Policy</h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              If we add new cookies or change how we use cookies, we will update this page and,
              where required by law, seek your consent before setting new non-essential cookies.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">7. Contact</h2>
            <p className="text-muted-foreground text-sm">
              Cookie and privacy questions:{" "}
              <a href="mailto:privacy@procuraess.fi" className="text-primary underline">
                privacy@procuraess.fi
              </a>{" "}
              [to be confirmed].
            </p>
          </section>
        </div>

        <div className="mt-12 pt-8 border-t border-border flex gap-4 text-sm text-muted-foreground">
          <Link href="/privacy-policy" className="hover:text-foreground transition-colors">Privacy Policy</Link>
          <Link href="/terms-of-service" className="hover:text-foreground transition-colors">Terms of Service</Link>
          <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
        </div>
      </div>
    </PublicLayout>
  );
}
