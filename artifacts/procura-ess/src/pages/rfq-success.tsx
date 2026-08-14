import { Link, useLocation } from "wouter";
import { PublicLayout } from "@/components/public-layout";
import { PageMeta } from "@/components/seo/page-meta";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { CheckCircle2, ArrowRight, Clock, Search, Send, MailCheck, BarChart2 } from "lucide-react";
import { useEffect, useState } from "react";

const STEPS = [
  {
    icon: CheckCircle2,
    color: "text-emerald-600",
    bg: "bg-emerald-100 dark:bg-emerald-950/40",
    title: "Request received",
    desc: "Your project specification is securely saved and confirmed.",
    timing: "Right now",
  },
  {
    icon: Search,
    color: "text-blue-600",
    bg: "bg-blue-100 dark:bg-blue-950/40",
    title: "Specification review",
    desc: "Our team reviews your requirements and may reach out with any questions.",
    timing: "Within 5 business days",
  },
  {
    icon: Send,
    color: "text-violet-600",
    bg: "bg-violet-100 dark:bg-violet-950/40",
    title: "Vetted installers invited",
    desc: "Qualified local installers are matched to your project and invited to quote.",
    timing: "2–5 business days",
  },
  {
    icon: MailCheck,
    color: "text-amber-600",
    bg: "bg-amber-100 dark:bg-amber-950/40",
    title: "Sealed quotes collected",
    desc: "Installers submit their best prices independently — they never see each other's bids.",
    timing: "During tender window",
  },
  {
    icon: BarChart2,
    color: "text-primary",
    bg: "bg-primary/10",
    title: "You receive your quotes",
    desc: "You'll be notified by email when all quotes are ready to review in your portal.",
    timing: "Tender closing date",
  },
];

export default function RfqSuccessPage() {
  const { t } = useTranslation();
  const [rfqNumber, setRfqNumber] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setRfqNumber(params.get("rfqNumber"));
  }, []);

  return (
    <PublicLayout>
      <PageMeta title={t("meta.rfqSuccess.title")} description={t("meta.rfqSuccess.description")} noindex />
      <div className="bg-muted/30 min-h-[calc(100vh-4rem)] py-12 md:py-16">
        <div className="container mx-auto max-w-2xl px-4">
          {/* Success header */}
          <div className="bg-card border border-border shadow-sm rounded-2xl p-8 md:p-12 text-center mb-6">
            <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-950/40 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-10 h-10 text-emerald-600" />
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-foreground mb-3">
              Quote Request Submitted
            </h1>
            <p className="text-muted-foreground leading-relaxed text-base max-w-md mx-auto">
              Your project specification is in. Vetted installers will be matched and invited to submit their best prices — no back-and-forth needed.
            </p>

            {rfqNumber && (
              <div className="bg-muted border border-border rounded-xl px-6 py-4 mt-6 inline-block mx-auto">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1.5">
                  Your reference number
                </p>
                <p className="text-2xl font-mono font-bold text-foreground tracking-tight">
                  {rfqNumber}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Keep this for your records
                </p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 mt-8 max-w-sm mx-auto">
              <Button asChild size="lg" className="font-semibold flex-1">
                <Link href="/portal">
                  View in My Quotes
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="flex-1">
                <Link href="/rfq">Submit another</Link>
              </Button>
            </div>
          </div>

          {/* What happens next */}
          <div className="bg-card border border-border shadow-sm rounded-2xl p-8 md:p-10">
            <h2 className="text-lg font-bold mb-6">What happens next</h2>
            <div className="space-y-0">
              {STEPS.map((step, i) => {
                const Icon = step.icon;
                const isLast = i === STEPS.length - 1;
                return (
                  <div key={i} className="flex gap-4">
                    {/* Timeline line */}
                    <div className="flex flex-col items-center">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${step.bg}`}>
                        <Icon className={`w-5 h-5 ${step.color}`} />
                      </div>
                      {!isLast && <div className="w-px flex-1 bg-border mt-1 mb-1" />}
                    </div>
                    {/* Content */}
                    <div className={`pb-6 ${isLast ? "" : ""} flex-1 min-w-0`}>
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
            <p className="text-xs text-muted-foreground mt-5 pt-4 border-t border-border leading-relaxed">
              Timings above are indicative. Commercial and industrial projects may require additional review
              time depending on complexity and project scope. If we need further information before proceeding,
              we will contact you directly at the email address you provided.
            </p>
          </div>

          <p className="text-center text-xs text-muted-foreground mt-6">
            Questions? Email us at{" "}
            <a href="mailto:hello@procuraess.fi" className="underline hover:text-foreground transition-colors">
              hello@procuraess.fi
            </a>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
