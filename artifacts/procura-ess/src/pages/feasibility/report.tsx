/**
 * /feasibility/report — Professional BESS Feasibility Report product page.
 *
 * Presents the confidence ladder (Indicative Screening → Site-Specific
 * Assessment → Procurement-Grade Assessment) and the Professional Report
 * offer surface (Tier 3 / Tier 4).
 *
 * NO PAYMENT collected on this page. Prices are provisional and clearly
 * labelled as such. Registering interest does not create a contract.
 *
 * i18n: all user-visible strings via t(). Text arrays fetched with
 * {returnObjects:true}. Non-text metadata (colors, hrefs) remains in
 * TIER_META/REPORT_ICONS constants.
 */
import { useEffect } from "react";
import { Link } from "wouter";
import { useTranslation } from "react-i18next";
import { trackEvent } from "@/lib/analytics";
import { PublicLayout } from "@/components/public-layout";
import { PageMeta, organizationLd, breadcrumbLd } from "@/components/seo/page-meta";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2, ChevronRight, Shield, BarChart2, FileText,
  TrendingUp, AlertTriangle, Info, Building2, Upload,
  Activity, AlertCircle, Layers,
} from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// ── Provisional pricing constants ─────────────────────────────────────────────
// Exported so the feasibility-funnel.test.ts can import and assert against them.
export const TIER3_PRICE_LOW  = 199;
export const TIER3_PRICE_HIGH = 249;
export const TIER4_PRICE_LOW  = 500;
export const TIER4_PRICE_HIGH = 1000;

// ── Non-translatable tier metadata (colors, hrefs, anchors) ──────────────────
const TIER_META = [
  {
    key:       "indicative",
    color: {
      border: "border-amber-200 dark:border-amber-800",
      bg:     "bg-amber-50 dark:bg-amber-950/20",
      badge:  "text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-700 bg-amber-100/50 dark:bg-amber-900/30",
      head:   "text-amber-900 dark:text-amber-200",
      body:   "text-amber-700 dark:text-amber-300",
    },
    ctaHref:   "/calculators/industrial",
    ctaAnchor: false,
  },
  {
    key:       "detailed",
    color: {
      border: "border-blue-200 dark:border-blue-800",
      bg:     "bg-blue-50 dark:bg-blue-950/20",
      badge:  "text-blue-800 dark:text-blue-200 border-blue-300 dark:border-blue-700 bg-blue-100/50 dark:bg-blue-900/30",
      head:   "text-blue-900 dark:text-blue-200",
      body:   "text-blue-700 dark:text-blue-300",
    },
    ctaHref:   "/calculators/industrial",
    ctaAnchor: false,
  },
  {
    key:       "investment_grade",
    color: {
      border: "border-green-200 dark:border-green-800",
      bg:     "bg-green-50 dark:bg-green-950/20",
      badge:  "text-green-800 dark:text-green-200 border-green-300 dark:border-green-700 bg-green-100/50 dark:bg-green-900/30",
      head:   "text-green-900 dark:text-green-200",
      body:   "text-green-700 dark:text-green-300",
    },
    ctaHref:   "#report-contents",
    ctaAnchor: true,
  },
];

// ── Report-include icons (same order as en.ts feasibility.report.reportIncludes) ─
const REPORT_ICONS = [
  Activity, TrendingUp, Layers, BarChart2, FileText,
  Shield, CheckCircle2, Info, AlertTriangle, Upload,
] as const;

// ── Page component ────────────────────────────────────────────────────────────

export default function FeasibilityReportPage() {
  const { t } = useTranslation();
  // Fire once on mount — no-op if analytics consent is absent
  useEffect(() => { trackEvent({ name: "feasibility_report_view" }); }, []);

  // ── Locale arrays (returned as plain JS arrays at runtime) ─────────────────
  const tTiers = t("feasibility.report.tiers", { returnObjects: true }) as readonly {
    badge: string; label: string; accuracy: string;
    who: string; what: string; suitable: string; ctaLabel: string;
  }[];
  const tReportIncludes = t("feasibility.report.reportIncludes", { returnObjects: true }) as readonly string[];
  const tNotIncluded    = t("feasibility.report.notIncluded.items", { returnObjects: true }) as readonly string[];
  const tTier3Features  = t("feasibility.report.tier3.features",  { returnObjects: true }) as readonly string[];
  const tTier4Features  = t("feasibility.report.tier4.features",  { returnObjects: true }) as readonly string[];
  const tReassurance    = t("feasibility.report.reassurance",     { returnObjects: true }) as readonly string[];

  return (
    <PublicLayout>
      <PageMeta
        title={t("meta.feasibility.report.title")}
        description={t("meta.feasibility.report.description")}
        jsonLd={[
          organizationLd(),
          breadcrumbLd([
            { name: t("feasibility.report.breadcrumb.home"), href: "/" },
            { name: t("feasibility.report.breadcrumb.ci"),   href: "/calculators/industrial" },
            { name: t("feasibility.report.breadcrumb.report") },
          ]),
        ]}
      />

      {/* ── Hero ─────────────────────────────────────────────────────────────── */}
      <section className="bg-primary text-primary-foreground py-14">
        <div className="container mx-auto max-w-5xl px-4 md:px-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="bg-white/20 p-2 rounded-lg"><FileText className="w-5 h-5" /></div>
            <Badge className="bg-white/20 text-white border-white/30 text-xs">
              {t("feasibility.report.provBadge")}
            </Badge>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold mb-4 max-w-3xl leading-tight">
            {t("feasibility.report.hero.h1")}
          </h1>
          <p className="text-primary-foreground/80 leading-relaxed max-w-2xl text-lg">
            {t("feasibility.report.hero.description")}
          </p>
          <div className="flex flex-wrap gap-3 mt-8">
            <Button asChild size="lg" className="bg-white text-primary hover:bg-white/90 font-semibold">
              <a href="#report-contents">{t("feasibility.report.heroCta1")}</a>
            </Button>
            <Button asChild variant="outline" size="lg" className="border-white/40 text-white hover:bg-white/10 font-semibold">
              <Link href={`${BASE}/calculators/industrial`}>{t("feasibility.report.heroCta2")}</Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="container mx-auto max-w-5xl px-4 md:px-8 py-12 space-y-16">

        {/* ── Provisional disclaimer ────────────────────────────────────────────── */}
        <div className="flex items-start gap-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-xl px-5 py-4 text-xs text-amber-800 dark:text-amber-300">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-600" />
          <p>
            <strong>{t("feasibility.report.provDisclaimer")}</strong>{" "}
            {t("feasibility.report.provNote")}
          </p>
        </div>

        {/* ── Data quality ladder ───────────────────────────────────────────────── */}
        <section>
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold mb-2">{t("feasibility.report.ladder.heading")}</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">{t("feasibility.report.ladder.subheading")}</p>
          </div>

          <div className="relative">
            {/* Connector line (desktop) */}
            <div className="hidden md:block absolute top-16 left-[33.3%] right-[33.3%] h-0.5 bg-border z-0" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 relative z-10">
              {TIER_META.map((meta, i) => {
                const tier = tTiers[i];
                if (!tier) return null;
                return (
                  <div key={meta.key} className={`border rounded-2xl p-5 ${meta.color.border} ${meta.color.bg}`}>
                    <div className="flex items-center justify-between mb-3">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${meta.color.badge}`}>
                        {tier.badge}
                      </span>
                      {i < TIER_META.length - 1 && (
                        <ChevronRight className={`w-4 h-4 ${meta.color.body} hidden md:block`} />
                      )}
                    </div>
                    <h3 className={`font-bold text-base mb-1 ${meta.color.head}`}>{tier.label}</h3>
                    <div className={`text-xs font-mono font-semibold mb-3 ${meta.color.body}`}>
                      {t("feasibility.report.tierLabels.accuracy")} {tier.accuracy}
                    </div>
                    <div className="space-y-2 text-xs mb-4">
                      <div>
                        <span className="font-medium text-foreground/70">{t("feasibility.report.tierLabels.inputData")}: </span>
                        <span className="text-muted-foreground">{tier.who}</span>
                      </div>
                      <div>
                        <span className="font-medium text-foreground/70">{t("feasibility.report.tierLabels.output")}: </span>
                        <span className="text-muted-foreground">{tier.what}</span>
                      </div>
                      <div>
                        <span className="font-medium text-foreground/70">{t("feasibility.report.tierLabels.suitableFor")}: </span>
                        <span className="text-muted-foreground">{tier.suitable}</span>
                      </div>
                    </div>
                    <Button size="sm" variant="outline" asChild
                      className={`text-xs border-current/40 ${meta.color.body} hover:bg-white/30`}>
                      {meta.ctaAnchor
                        ? <a href={meta.ctaHref}>{tier.ctaLabel} ↓</a>
                        : <Link href={`${BASE}${meta.ctaHref}`}>{tier.ctaLabel} →</Link>
                      }
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="text-xs text-muted-foreground text-center mt-4">
            {t("feasibility.report.tierLabels.accuracyNote")}
          </p>
        </section>

        {/* ── What's included ───────────────────────────────────────────────────── */}
        <section id="report-contents">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold mb-2">{t("feasibility.report.included.heading")}</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">{t("feasibility.report.included.subheading")}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
            {tReportIncludes.map((text, i) => {
              const Icon = REPORT_ICONS[i] ?? Info;
              return (
                <div key={i} className="flex items-start gap-3 p-4 border border-border rounded-xl bg-card">
                  <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                  <div className="flex gap-2 items-start">
                    <Icon className="w-3.5 h-3.5 text-primary/60 flex-shrink-0 mt-0.5" />
                    <span className="text-sm">{text}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border border-border rounded-xl p-4 bg-muted/30">
            <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
              {t("feasibility.report.notIncluded.heading")}
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1">
              {tNotIncluded.map((item, i) => (
                <li key={i} className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="w-2.5 h-2.5 rounded-full border border-muted-foreground/30 flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4 flex items-start gap-2 text-xs text-muted-foreground/70">
            <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
            <p>{t("feasibility.report.dataReqs")}</p>
          </div>
        </section>

        {/* ── Tier pricing cards ────────────────────────────────────────────────── */}
        <section>
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold mb-2">{t("feasibility.report.pricing.heading")}</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              {t("feasibility.report.pricing.description")}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* Tier 3 — Professional Feasibility Report */}
            <div className="border-2 border-primary rounded-2xl p-6 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <Badge className="bg-primary/10 text-primary border-primary/20">
                  {t("feasibility.report.tier3.badge")}
                </Badge>
                <span className="text-xs font-medium text-muted-foreground bg-muted rounded-full px-2 py-0.5">
                  {t("feasibility.report.tier3.mostCommon")}
                </span>
              </div>
              <h3 className="text-xl font-bold mb-1">{t("feasibility.report.tier3.heading")}</h3>
              <div className="text-3xl font-black text-primary mb-0.5">
                Indicative €{TIER3_PRICE_LOW}–€{TIER3_PRICE_HIGH}
              </div>
              <p className="text-xs text-muted-foreground mb-5">
                {t("feasibility.report.tier3.priceNote")}
              </p>
              <ul className="space-y-2.5 flex-1 mb-6">
                {tTier3Features.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Button asChild size="lg" className="font-semibold w-full">
                <Link href={`${BASE}/quote-request?type=commercial&product=feasibility-report`}>
                  {t("feasibility.report.tier3.ctaInterest")}
                </Link>
              </Button>
              <p className="text-xs text-muted-foreground text-center mt-2">
                {t("feasibility.report.tier3.ctaNote")}
              </p>
            </div>

            {/* Tier 4 — Procurement-Ready Assessment */}
            <div className="border border-border rounded-2xl p-6 flex flex-col bg-card">
              <div className="flex items-center justify-between mb-4">
                <Badge variant="outline">{t("feasibility.report.tier4.badge")}</Badge>
                <span className="text-xs font-medium text-muted-foreground bg-muted rounded-full px-2 py-0.5">
                  {t("feasibility.report.tier4.largerProjects")}
                </span>
              </div>
              <h3 className="text-xl font-bold mb-1">{t("feasibility.report.tier4.heading")}</h3>
              <div className="text-3xl font-black mb-0.5">
                €{TIER4_PRICE_LOW}–€{TIER4_PRICE_HIGH}
              </div>
              <p className="text-xs text-muted-foreground mb-5">
                {t("feasibility.report.tier4.priceNote")}
              </p>
              <ul className="space-y-2.5 flex-1 mb-6">
                {tTier4Features.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Button asChild size="lg" variant="outline" className="font-semibold w-full">
                <Link href={`${BASE}/quote-request?type=commercial&product=procurement-assessment`}>
                  {t("feasibility.report.tier4.ctaCustom")}
                </Link>
              </Button>
              <p className="text-xs text-muted-foreground text-center mt-2">
                {t("feasibility.report.tier4.ctaNote")}
              </p>
            </div>
          </div>

          {/* Shared guarantee / reassurance */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-xs text-muted-foreground">
            {tReassurance.map((item, i) => (
              <span key={i} className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-primary" /> {item}
              </span>
            ))}
          </div>
        </section>

        {/* ── Procurement funnel close ──────────────────────────────────────────── */}
        <section className="bg-primary text-primary-foreground rounded-2xl p-8 text-center">
          <Building2 className="w-10 h-10 mx-auto mb-3 opacity-80" />
          <h2 className="text-2xl font-bold mb-2">{t("feasibility.report.funnel.heading")}</h2>
          <p className="text-primary-foreground/80 max-w-lg mx-auto mb-6">
            {t("feasibility.report.funnel.description")}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="bg-white text-primary hover:bg-white/90 font-semibold">
              <Link href={`${BASE}/quote-request?type=commercial`}>{t("feasibility.report.funnel.ctaStart")}</Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="border-white/40 text-white hover:bg-white/10 font-semibold">
              <Link href={`${BASE}/calculators/industrial`}>{t("feasibility.report.funnel.ctaBack")}</Link>
            </Button>
          </div>
          <p className="text-xs text-primary-foreground/50 mt-4">
            {t("feasibility.report.funnel.note")}
          </p>
        </section>

        {/* ── Future service ─────────────────────────────────────────────────────── */}
        <section className="border-2 border-dashed border-border rounded-2xl p-6 text-center bg-muted/10">
          <Badge variant="outline" className="mb-3 text-muted-foreground">
            {t("feasibility.report.future.badge")}
          </Badge>
          <h3 className="font-bold text-lg mb-2">{t("feasibility.report.future.heading")}</h3>
          <p className="text-muted-foreground text-sm max-w-lg mx-auto">
            {t("feasibility.report.future.description")}
          </p>
        </section>

      </div>
    </PublicLayout>
  );
}
