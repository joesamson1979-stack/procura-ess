/**
 * Payment cancel page — /payment/cancel
 *
 * Shown when the customer abandons Stripe Checkout.
 * Their RFQ is already saved — they can return to complete payment.
 */

import { useEffect, useState } from "react";
import { Link } from "wouter";
import { PublicLayout } from "@/components/public-layout";
import { PageMeta } from "@/components/seo/page-meta";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import { XCircle, ArrowLeft, RefreshCw } from "lucide-react";

export default function PaymentCancelPage() {
  const { t } = useTranslation();
  const [rfqId, setRfqId]       = useState<string | null>(null);
  const [rfqNumber, setRfqNumber] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setRfqId(params.get("rfqId"));
    setRfqNumber(params.get("rfqNumber"));
  }, []);

  return (
    <PublicLayout>
      <PageMeta
        title={t("payment.cancel.pageTitle")}
        description={t("payment.cancel.pageDescription")}
        noindex
      />
      <div className="bg-muted/30 min-h-[calc(100vh-4rem)] py-12 md:py-16">
        <div className="container mx-auto max-w-lg px-4">
          <div className="bg-card border border-border shadow-sm rounded-2xl p-8 md:p-12 text-center">
            <div className="w-20 h-20 bg-amber-100 dark:bg-amber-950/40 rounded-full flex items-center justify-center mx-auto mb-6">
              <XCircle className="w-10 h-10 text-amber-600" />
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-foreground mb-3">
              {t("payment.cancel.heading")}
            </h1>
            <p className="text-muted-foreground leading-relaxed text-base max-w-sm mx-auto">
              {t("payment.cancel.body")}
            </p>

            {rfqNumber && (
              <div className="bg-muted border border-border rounded-xl px-5 py-3 mt-5 inline-block mx-auto">
                <p className="text-xs text-muted-foreground">
                  {t("payment.cancel.referenceLabel")}: <span className="font-mono font-semibold">{rfqNumber}</span>
                </p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 mt-8 max-w-sm mx-auto">
              {rfqId && (
                <Button asChild size="lg" className="font-semibold flex-1">
                  <Link href={`/checkout?rfqId=${rfqId}${rfqNumber ? `&rfqNumber=${encodeURIComponent(rfqNumber)}` : ""}`}>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    {t("payment.cancel.retryButton")}
                  </Link>
                </Button>
              )}
              <Button asChild variant="outline" size="lg" className="flex-1">
                <Link href="/">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  {t("payment.cancel.returnHome")}
                </Link>
              </Button>
            </div>

            <p className="text-xs text-muted-foreground mt-6">
              {t("payment.cancel.contactNote")}{" "}
              <a href="mailto:support@procuraess.fi" className="underline hover:text-foreground transition-colors">
                support@procuraess.fi
              </a>
            </p>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
