/**
 * Checkout page — /checkout
 *
 * Shown after an authenticated C&I RFQ submission.
 * Displays what the customer is buying, the price, VAT treatment, disclaimer,
 * and a ToS acceptance checkbox before redirecting to Stripe Checkout.
 *
 * Payment status is NEVER marked here — that is done exclusively by the
 * Stripe webhook handler on the server.
 */

import { useState, useEffect, useCallback } from "react";
import { useLocation, Link } from "wouter";
import { PublicLayout } from "@/components/public-layout";
import { PageMeta } from "@/components/seo/page-meta";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import { useAuth } from "@workspace/replit-auth-web";
import {
  ShieldCheck, CheckCircle2, ArrowRight, AlertCircle, RefreshCw,
  FileText, BarChart2, ClipboardList, Lock,
} from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface StripeConfig {
  productKey:         string;
  productName:        string;
  productDescription: string;
  priceEurCents:      number;
  currency:           string;
  vatRatePct:         number;
  termsVersion:       string;
  isActive:           boolean;
}

function centsToEur(cents: number): string {
  return `€${(cents / 100).toFixed(2)}`;
}

export default function CheckoutPage() {
  const { t } = useTranslation();
  const { isAuthenticated, isLoading: authLoading, login } = useAuth();
  const [, navigate] = useLocation();

  const [rfqId, setRfqId]         = useState<number | null>(null);
  const [rfqNumber, setRfqNumber] = useState<string | null>(null);
  const [config, setConfig]       = useState<StripeConfig | null>(null);
  const [configLoading, setConfigLoading] = useState(true);
  const [configError, setConfigError]     = useState<string | null>(null);
  const [tosAccepted, setTosAccepted] = useState(false);
  const [submitting, setSubmitting]   = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Parse query params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = parseInt(params.get("rfqId") ?? "", 10);
    if (!isNaN(id)) setRfqId(id);
    setRfqNumber(params.get("rfqNumber"));
  }, []);

  // Redirect unauthenticated users to login
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      login();
    }
  }, [authLoading, isAuthenticated, login]);

  // Load Stripe config from the public (unauthenticated) endpoint
  const loadConfig = useCallback(async () => {
    setConfigLoading(true);
    setConfigError(null);
    try {
      const r = await fetch(`${BASE}/api/payments/config`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      setConfig(await r.json());
    } catch {
      setConfigError(t("payment.checkout.configError"));
    } finally {
      setConfigLoading(false);
    }
  }, [t]);

  useEffect(() => { void loadConfig(); }, [loadConfig]);

  const handleProceed = async () => {
    if (!rfqId || !tosAccepted || submitting) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const r = await fetch(`${BASE}/api/payments/checkout`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        // tosAccepted is validated and persisted server-side
        body: JSON.stringify({ rfqId, tosAccepted: true }),
      });

      if (!r.ok) {
        const body = await r.json().catch(() => ({}));
        throw new Error((body as { error?: string }).error ?? `HTTP ${r.status}`);
      }

      const { sessionUrl } = await r.json() as { sessionUrl: string };
      // Hard redirect to Stripe Checkout (external URL)
      window.location.href = sessionUrl;
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : t("payment.checkout.genericError"));
      setSubmitting(false);
    }
  };

  if (authLoading) return null;

  const priceExVat = config?.priceEurCents ?? 0;
  const vatAmount  = Math.round(priceExVat * ((config?.vatRatePct ?? 0) / 100));
  const priceIncVat = priceExVat + vatAmount;
  const hasVat = (config?.vatRatePct ?? 0) > 0;

  return (
    <PublicLayout>
      <PageMeta
        title={t("payment.checkout.pageTitle")}
        description={t("payment.checkout.pageDescription")}
        noindex
      />

      <div className="bg-muted/30 min-h-[calc(100vh-4rem)] py-12 md:py-16">
        <div className="container mx-auto max-w-2xl px-4 space-y-6">

          {/* Header */}
          <div className="text-center">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {t("payment.checkout.heading")}
            </h1>
            {rfqNumber && (
              <p className="text-muted-foreground text-sm mt-1">
                {t("payment.checkout.referenceLabel")}: <span className="font-mono font-semibold">{rfqNumber}</span>
              </p>
            )}
          </div>

          {/* Config loading / error */}
          {configLoading && (
            <div className="bg-card border border-border rounded-2xl p-8 text-center">
              <RefreshCw className="w-6 h-6 animate-spin text-primary mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">{t("payment.checkout.loading")}</p>
            </div>
          )}

          {configError && (
            <div className="bg-destructive/10 border border-destructive/30 rounded-2xl p-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-destructive text-sm">{t("payment.checkout.configErrorTitle")}</p>
                  <p className="text-sm text-muted-foreground mt-1">{configError}</p>
                  <Button variant="outline" size="sm" className="mt-3" onClick={loadConfig}>
                    {t("payment.checkout.retry")}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Not active */}
          {config && !config.isActive && (
            <div className="bg-card border border-border rounded-2xl p-8 text-center">
              <ShieldCheck className="w-10 h-10 text-muted-foreground mx-auto mb-4" />
              <h2 className="text-lg font-semibold mb-2">{t("payment.checkout.notActiveTitle")}</h2>
              <p className="text-muted-foreground text-sm max-w-sm mx-auto mb-4">
                {t("payment.checkout.notActiveBody")}
              </p>
              <a
                href="mailto:support@procuraess.fi"
                className="text-sm text-primary underline hover:no-underline"
              >
                support@procuraess.fi
              </a>
            </div>
          )}

          {/* Product + payment card */}
          {config && config.isActive && !configLoading && (
            <div className="bg-card border border-border shadow-sm rounded-2xl overflow-hidden">
              {/* Product header */}
              <div className="bg-primary/5 border-b border-border px-8 py-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <FileText className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                      {t("payment.checkout.productLabel")}
                    </p>
                    <h2 className="text-xl font-bold text-foreground">{config.productName}</h2>
                    <p className="text-muted-foreground text-sm mt-1 leading-relaxed">
                      {config.productDescription}
                    </p>
                  </div>
                </div>
              </div>

              {/* What's included */}
              <div className="px-8 py-5 border-b border-border">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
                  {t("payment.checkout.whatsIncluded")}
                </p>
                <ul className="space-y-2">
                  {[
                    { icon: BarChart2,    text: t("payment.checkout.bullet1") },
                    { icon: ClipboardList, text: t("payment.checkout.bullet2") },
                    { icon: ShieldCheck,  text: t("payment.checkout.bullet3") },
                  ].map(({ icon: Icon, text }, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <Icon className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                      <span className="text-sm text-foreground">{text}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Pricing */}
              <div className="px-8 py-5 border-b border-border">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {hasVat
                        ? t("payment.checkout.priceExVat")
                        : t("payment.checkout.priceLabel")}
                    </p>
                    {hasVat && (
                      <p className="text-xs text-muted-foreground">
                        {t("payment.checkout.vatLine", { vatPct: config.vatRatePct, vatAmount: centsToEur(vatAmount) })}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-bold tabular-nums">
                      {centsToEur(hasVat ? priceIncVat : priceExVat)}
                    </p>
                    {hasVat && (
                      <p className="text-xs text-muted-foreground">
                        {t("payment.checkout.exVatNote", { amount: centsToEur(priceExVat) })}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Disclaimer */}
              <div className="px-8 py-4 bg-amber-50 dark:bg-amber-950/20 border-b border-border">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                    {t("payment.checkout.disclaimer")}
                  </p>
                </div>
              </div>

              {/* ToS acceptance + CTA */}
              <div className="px-8 py-6 space-y-4">
                <label className="flex items-start gap-3 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={tosAccepted}
                    onChange={e => setTosAccepted(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-border text-primary cursor-pointer"
                  />
                  <span className="text-sm text-foreground leading-relaxed select-none">
                    {t("payment.checkout.tosLabel")}{" "}
                    <Link
                      href="/terms-of-service"
                      className="text-primary underline hover:no-underline"
                      target="_blank"
                    >
                      {t("payment.checkout.tosLink")}
                    </Link>{" "}
                    ({config.termsVersion})
                  </span>
                </label>

                {submitError && (
                  <div className="flex items-center gap-2 text-sm text-destructive">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    {submitError}
                  </div>
                )}

                <Button
                  size="lg"
                  className="w-full font-semibold"
                  disabled={!tosAccepted || submitting || !rfqId}
                  onClick={handleProceed}
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      {t("payment.checkout.redirecting")}
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4 mr-2" />
                      {t("payment.checkout.cta")}
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </>
                  )}
                </Button>

                <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {t("payment.checkout.securedBy")}
                </div>

                <p className="text-xs text-muted-foreground text-center leading-relaxed">
                  {t("payment.checkout.refundNote")}{" "}
                  <a href="mailto:support@procuraess.fi" className="underline hover:text-foreground">
                    support@procuraess.fi
                  </a>
                </p>
              </div>
            </div>
          )}

          {/* Cancel link */}
          {!configLoading && (
            <p className="text-center text-sm text-muted-foreground">
              <Link href="/rfq/success" className="underline hover:text-foreground transition-colors">
                {t("payment.checkout.cancel")}
              </Link>
            </p>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
