/**
 * Payment success page — /payment/success
 *
 * Shown after Stripe redirects the customer back post-payment.
 *
 * IMPORTANT: This page does NOT mark the payment as paid.
 * Payment status is authoritative only via Stripe webhook events.
 * This page only provides user-facing confirmation messaging.
 */

import { useEffect, useState } from "react";
import { Link } from "wouter";
import { PublicLayout } from "@/components/public-layout";
import { PageMeta } from "@/components/seo/page-meta";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import { CheckCircle2, ArrowRight, Clock, Search, Send, MailCheck, BarChart2 } from "lucide-react";

const STEP_META = [
  { icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-100 dark:bg-emerald-950/40" },
  { icon: Search,       color: "text-blue-600",    bg: "bg-blue-100 dark:bg-blue-950/40"       },
  { icon: Send,         color: "text-violet-600",  bg: "bg-violet-100 dark:bg-violet-950/40"   },
  { icon: MailCheck,    color: "text-amber-600",   bg: "bg-amber-100 dark:bg-amber-950/40"     },
  { icon: BarChart2,    color: "text-primary",     bg: "bg-primary/10"                         },
];

export default function PaymentSuccessPage() {
  const { t } = useTranslation();
  const [rfqNumber, setRfqNumber] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setRfqNumber(params.get("rfqNumber"));
  }, []);

  const steps = t("payment.success.steps", { returnObjects: true }) as Array<{
    title: string;
    desc: string;
    timing: string;
  }>;

  return (
    <PublicLayout>
      <PageMeta
        title={t("payment.success.pageTitle")}
        description={t("payment.success.pageDescription")}
        noindex
      />
      <div className="bg-muted/30 min-h-[calc(100vh-4rem)] py-12 md:py-16">
        <div className="container mx-auto max-w-2xl px-4">
          {/* Success header */}
          <div className="bg-card border border-border shadow-sm rounded-2xl p-8 md:p-12 text-center mb-6">
            <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-950/40 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-10 h-10 text-emerald-600" />
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-foreground mb-3">
              {t("payment.success.heading")}
            </h1>
            <p className="text-muted-foreground leading-relaxed text-base max-w-md mx-auto">
              {t("payment.success.body")}
            </p>

            {rfqNumber && (
              <div className="bg-muted border border-border rounded-xl px-6 py-4 mt-6 inline-block mx-auto">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1.5">
                  {t("payment.success.referenceLabel")}
                </p>
                <p className="text-2xl font-mono font-bold text-foreground tracking-tight">
                  {rfqNumber}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {t("payment.success.referenceNote")}
                </p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 mt-8 max-w-sm mx-auto">
              <Button asChild size="lg" className="font-semibold flex-1">
                <Link href="/portal">
                  {t("payment.success.viewPortal")}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>
            </div>
          </div>

          {/* What happens next */}
          {Array.isArray(steps) && steps.length > 0 && (
            <div className="bg-card border border-border shadow-sm rounded-2xl p-8 md:p-10">
              <h2 className="text-lg font-bold mb-6">{t("payment.success.whatsNext")}</h2>
              <div className="space-y-0">
                {steps.map((step, i) => {
                  const meta = STEP_META[i % STEP_META.length];
                  const Icon = meta.icon;
                  const isLast = i === steps.length - 1;
                  return (
                    <div key={i} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${meta.bg}`}>
                          <Icon className={`w-5 h-5 ${meta.color}`} />
                        </div>
                        {!isLast && <div className="w-px flex-1 bg-border mt-1 mb-1" />}
                      </div>
                      <div className="pb-6 flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3 mb-0.5">
                          <p className="font-semibold text-sm text-foreground">{step.title}</p>
                          <span className="text-xs text-muted-foreground flex-shrink-0 flex items-center gap-1 mt-0.5">
                            <Clock className="w-3 h-3" />
                            {step.timing}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <p className="text-center text-xs text-muted-foreground mt-6">
            {t("payment.success.contactNote")}{" "}
            <a href="mailto:support@procuraess.fi" className="underline hover:text-foreground transition-colors">
              support@procuraess.fi
            </a>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
