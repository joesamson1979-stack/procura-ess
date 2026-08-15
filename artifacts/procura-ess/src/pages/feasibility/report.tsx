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
 * i18n: hero + section headings localised via t(). Feature lists and tier
 * detail copy are kept in-component with `// i18n-todo` comments,
 * consistent with the knowledge hub article pattern.
 */
import { Link } from "wouter";
import { useTranslation } from "react-i18next";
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

// ── Report contents (i18n-todo: move to locale content file for translation) ──
const REPORT_INCLUDES: { Icon: React.ComponentType<{ className?: string }>; text: string }[] = [
  { Icon: Activity,      text: "Validated 12-month load profile analysis with seasonal decomposition" },
  { Icon: TrendingUp,    text: "Peak-duration curve and demand charge exposure (hours above contracted peak)" },
  { Icon: Layers,        text: "Recommended BESS sizing: kW range, MWh range, C-rate rationale" },
  { Icon: BarChart2,     text: "Conservative / Base / Upside revenue stack: FCR-D, FCR-N, spot arbitrage, peak shaving, grid capacity offset" },
  { Icon: FileText,      text: "15-year financial model: NPV, IRR, simple and discounted payback, sensitivity table" },
  { Icon: Shield,        text: "CAPEX / OPEX assumptions with source classification and confidence rating" },
  { Icon: CheckCircle2,  text: "Data-quality score: coverage %, completeness %, resolution rating" },
  { Icon: Info,          text: "Methodology and data provenance: engine version, Fingrid data vintage, assumption log" },
  { Icon: AlertTriangle, text: "Risks and sensitivities: market-price sensitivity, degradation scenarios, volume risk" },
  { Icon: Upload,        text: "Procurement specification: indicative tender range for EPC / system integration" },
];

const REPORT_NOT_INCLUDES = [
  "Bankability opinion or investment recommendation",
  "Engineering sign-off or grid connection confirmation",
  "Regulatory or prequalification advice",
  "On-site measurement or site visit",
];

// ── Confidence tier ladder data ───────────────────────────────────────────────
// i18n-todo: move labels, descriptions, accuracy, suitable-for copy to locale.
const TIERS = [
  {
    key:      "indicative",
    badge:    "Tier 1 · Free",
    label:    "Indicative Screening",
    accuracy: "±30–50%",
    color:    { border: "border-amber-200 dark:border-amber-800", bg: "bg-amber-50 dark:bg-amber-950/20",
                badge: "text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-700 bg-amber-100/50 dark:bg-amber-900/30",
                head:  "text-amber-900 dark:text-amber-200", body: "text-amber-700 dark:text-amber-300" },
    who:      "Archetype defaults and manual inputs",
    what:     "NPV / IRR direction, approximate kW / kWh range, revenue streams identified",
    suitable: "Deciding whether to gather site data",
    ctaLabel: "Use Free Calculator",
    ctaHref:  "/calculators/industrial",
    ctaAnchor: false,
  },
  {
    key:      "detailed",
    badge:    "Tier 2 · Free",
    label:    "Site-Specific Assessment",
    accuracy: "±15–20%",
    color:    { border: "border-blue-200 dark:border-blue-800", bg: "bg-blue-50 dark:bg-blue-950/20",
                badge: "text-blue-800 dark:text-blue-200 border-blue-300 dark:border-blue-700 bg-blue-100/50 dark:bg-blue-900/30",
                head:  "text-blue-900 dark:text-blue-200", body: "text-blue-700 dark:text-blue-300" },
    who:      "Real 12-month metered interval data + confirmed tariff and connection details",
    what:     "Measured load profile, accurate peak demand, real load factor, site-specific sizing",
    suitable: "Scoping whether to commission a professional report",
    ctaLabel: "Upload Your Data",
    ctaHref:  "/calculators/industrial",
    ctaAnchor: false,
  },
  {
    key:      "investment_grade",
    badge:    "Tier 3 · Professional",
    label:    "Procurement-Grade Assessment",
    accuracy: "±8–12%",
    color:    { border: "border-green-200 dark:border-green-800", bg: "bg-green-50 dark:bg-green-950/20",
                badge: "text-green-800 dark:text-green-200 border-green-300 dark:border-green-700 bg-green-100/50 dark:bg-green-900/30",
                head:  "text-green-900 dark:text-green-200", body: "text-green-700 dark:text-green-300" },
    who:      "Everything in Tier 2, documented and delivered as a professional report",
    what:     "Full documented analysis: load profile, Conservative/Base/Upside stack, NPV/IRR/payback, data-quality score, procurement specification",
    suitable: "Internal investment review, EPC tendering, project steering committee",
    ctaLabel: "See What's Included",
    ctaHref:  "#report-contents",
    ctaAnchor: true,
  },
];

// ── Page component ────────────────────────────────────────────────────────────

export default function FeasibilityReportPage() {
  const { t } = useTranslation();

  return (
    <PublicLayout>
      <PageMeta
        title={t("meta.feasibility.report.title")}
        description={t("meta.feasibility.report.description")}
        jsonLd={[
          organizationLd(),
          breadcrumbLd([
            { name: "Home", href: "/" },
            { name: "C&I BESS Feasibility", href: "/calculators/industrial" },
            { name: "Professional Report" },
          ]),
        ]}
      />

      {/* ── Hero ─────────────────────────────────────────────────────────────── */}
      <section className="bg-primary text-primary-foreground py-14">
        <div className="container mx-auto max-w-5xl px-4 md:px-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="bg-white/20 p-2 rounded-lg"><FileText className="w-5 h-5" /></div>
            <Badge className="bg-white/20 text-white border-white/30 text-xs">Professional Assessment · Procura ESS™</Badge>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold mb-4 max-w-3xl leading-tight">
            {t("feasibility.report.hero.h1")}
          </h1>
          <p className="text-primary-foreground/80 leading-relaxed max-w-2xl text-lg">
            {t("feasibility.report.hero.description")}
          </p>
          <div className="flex flex-wrap gap-3 mt-8">
            <Button asChild size="lg" className="bg-white text-primary hover:bg-white/90 font-semibold">
              <a href="#report-contents">See What's Included</a>
            </Button>
            <Button asChild variant="outline" size="lg" className="border-white/40 text-white hover:bg-white/10 font-semibold">
              <Link href={`${BASE}/calculators/industrial`}>Free Screening Calculator</Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="container mx-auto max-w-5xl px-4 md:px-8 py-12 space-y-16">

        {/* ── Provisional disclaimer ────────────────────────────────────────────── */}
        <div className="flex items-start gap-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-xl px-5 py-4 text-xs text-amber-800 dark:text-amber-300">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-600" />
          <p>
            <strong>Provisional product — no payment collected from this page.</strong>{" "}
            This page describes a professional assessment service in commercial development. Prices shown are indicative directions only, subject to final validation before activation. Registering interest does not create a contract or payment obligation. Revenue projections referenced in report deliverables are indicative estimates — not financial advice, engineering validation, or guaranteed outcomes.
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
              {TIERS.map((tier, i) => (
                <div key={tier.key} className={`border rounded-2xl p-5 ${tier.color.border} ${tier.color.bg}`}>
                  <div className="flex items-center justify-between mb-3">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${tier.color.badge}`}>
                      {tier.badge}
                    </span>
                    {i < TIERS.length - 1 && (
                      <ChevronRight className={`w-4 h-4 ${tier.color.body} hidden md:block`} />
                    )}
                  </div>
                  <h3 className={`font-bold text-base mb-1 ${tier.color.head}`}>{tier.label}</h3>
                  <div className={`text-xs font-mono font-semibold mb-3 ${tier.color.body}`}>
                    Modelled accuracy {tier.accuracy}
                  </div>
                  <div className="space-y-2 text-xs mb-4">
                    <div>
                      <span className="font-medium text-foreground/70">Input data: </span>
                      <span className="text-muted-foreground">{tier.who}</span>
                    </div>
                    <div>
                      <span className="font-medium text-foreground/70">Output: </span>
                      <span className="text-muted-foreground">{tier.what}</span>
                    </div>
                    <div>
                      <span className="font-medium text-foreground/70">Suitable for: </span>
                      <span className="text-muted-foreground">{tier.suitable}</span>
                    </div>
                  </div>
                  <Button size="sm" variant="outline" asChild
                    className={`text-xs border-current/40 ${tier.color.body} hover:bg-white/30`}>
                    {tier.ctaAnchor
                      ? <a href={tier.ctaHref}>{tier.ctaLabel} ↓</a>
                      : <Link href={`${BASE}${tier.ctaHref}`}>{tier.ctaLabel} →</Link>
                    }
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-muted-foreground text-center mt-4">
            Accuracy ranges are engineering estimates for typical C&I projects with complete, well-structured input data. Actual accuracy depends on data quality, site complexity, and market conditions.
          </p>
        </section>

        {/* ── What's included ───────────────────────────────────────────────────── */}
        <section id="report-contents">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold mb-2">{t("feasibility.report.included.heading")}</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">{t("feasibility.report.included.subheading")}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
            {/* i18n-todo: move REPORT_INCLUDES to locale content file */}
            {REPORT_INCLUDES.map(({ Icon, text }) => (
              <div key={text} className="flex items-start gap-3 p-4 border border-border rounded-xl bg-card">
                <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <div className="flex gap-2 items-start">
                  <Icon className="w-3.5 h-3.5 text-primary/60 flex-shrink-0 mt-0.5" />
                  <span className="text-sm">{text}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="border border-border rounded-xl p-4 bg-muted/30">
            <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
              Not included in this report
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1">
              {/* i18n-todo: move REPORT_NOT_INCLUDES to locale content file */}
              {REPORT_NOT_INCLUDES.map(item => (
                <li key={item} className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="w-2.5 h-2.5 rounded-full border border-muted-foreground/30 flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4 flex items-start gap-2 text-xs text-muted-foreground/70">
            <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
            <p>
              Requires: validated 12-month interval data (15-minute preferred, hourly accepted as lower-resolution input) and confirmed tariff / connection details. Data submitted via the free C&I Screening Calculator — no separate upload needed.
            </p>
          </div>
        </section>

        {/* ── Tier pricing cards ────────────────────────────────────────────────── */}
        <section>
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold mb-2">Choose Your Assessment Level</h2>
            {/* i18n-todo */}
            <p className="text-muted-foreground max-w-xl mx-auto">
              Both assessment tiers are in commercial development. Prices are indicative directions only — no payment is collected from this page.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* Tier 3 — Professional Feasibility Report */}
            <div className="border-2 border-primary rounded-2xl p-6 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <Badge className="bg-primary/10 text-primary border-primary/20">Tier 3</Badge>
                <span className="text-xs font-medium text-muted-foreground bg-muted rounded-full px-2 py-0.5">Most common</span>
              </div>
              {/* i18n-todo */}
              <h3 className="text-xl font-bold mb-1">Professional Feasibility Report</h3>
              <div className="text-3xl font-black text-primary mb-0.5">
                Indicative €{TIER3_PRICE_LOW}–€{TIER3_PRICE_HIGH}
              </div>
              <p className="text-xs text-muted-foreground mb-5">
                Provisional pricing — subject to final validation before activation. No payment today.
              </p>
              <ul className="space-y-2.5 flex-1 mb-6">
                {/* i18n-todo */}
                {[
                  "Full documented analysis — everything listed above",
                  "PDF delivery within 5 working days of data validation",
                  "One revision cycle included",
                  "Requires: validated 12-month interval data + confirmed tariff",
                ].map(f => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Button asChild size="lg" className="font-semibold w-full">
                <Link href={`${BASE}/quote-request?type=commercial&product=feasibility-report`}>
                  Register Interest
                </Link>
              </Button>
              <p className="text-xs text-muted-foreground text-center mt-2">
                You'll be contacted to confirm your data and project details. No payment collected.
              </p>
            </div>

            {/* Tier 4 — Procurement-Ready Assessment */}
            <div className="border border-border rounded-2xl p-6 flex flex-col bg-card">
              <div className="flex items-center justify-between mb-4">
                <Badge variant="outline">Tier 4</Badge>
                <span className="text-xs font-medium text-muted-foreground bg-muted rounded-full px-2 py-0.5">Larger projects</span>
              </div>
              {/* i18n-todo */}
              <h3 className="text-xl font-bold mb-1">Procurement-Ready Assessment</h3>
              <div className="text-3xl font-black mb-0.5">
                €{TIER4_PRICE_LOW}–€{TIER4_PRICE_HIGH}
              </div>
              <p className="text-xs text-muted-foreground mb-5">
                Directional range only — scope varies significantly by project size. Custom quote after project review. No payment today.
              </p>
              <ul className="space-y-2.5 flex-1 mb-6">
                {/* i18n-todo */}
                {[
                  "Everything in the Professional Report",
                  "Procurement-ready technical specification for EPC tendering",
                  "Pre-qualified contractor shortlist criteria",
                  "Scope confirmed in a project review call",
                  "Suitable for projects ≥ 250 kW / 500 kWh",
                ].map(f => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Button asChild size="lg" variant="outline" className="font-semibold w-full">
                <Link href={`${BASE}/quote-request?type=commercial&product=procurement-assessment`}>
                  Request a Custom Quote
                </Link>
              </Button>
              <p className="text-xs text-muted-foreground text-center mt-2">
                Scope and custom pricing confirmed after a project review call.
              </p>
            </div>
          </div>

          {/* Shared guarantee / reassurance */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-primary" /> No payment collected from this page</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-primary" /> No contract created by registering interest</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-primary" /> Uses the same free calculator engine — no duplicate analysis</span>
          </div>
        </section>

        {/* ── Procurement funnel close ──────────────────────────────────────────── */}
        <section className="bg-primary text-primary-foreground rounded-2xl p-8 text-center">
          <Building2 className="w-10 h-10 mx-auto mb-3 opacity-80" />
          <h2 className="text-2xl font-bold mb-2">From Report to Competitive Procurement</h2>
          {/* i18n-todo */}
          <p className="text-primary-foreground/80 max-w-lg mx-auto mb-6">
            Once you have your feasibility report, Procura ESS manages the competitive sealed procurement — individually verified EPC contractors and integrators submit sealed proposals against your specification. No bidder sees competing figures.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="bg-white text-primary hover:bg-white/90 font-semibold">
              <Link href={`${BASE}/quote-request?type=commercial`}>Start Sealed Procurement</Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="border-white/40 text-white hover:bg-white/10 font-semibold">
              <Link href={`${BASE}/calculators/industrial`}>Back to Free Screening</Link>
            </Button>
          </div>
          <p className="text-xs text-primary-foreground/50 mt-4">
            Procurement is open to all C&I projects regardless of whether you have commissioned a report.
          </p>
        </section>

        {/* ── Future service ─────────────────────────────────────────────────────── */}
        <section className="border-2 border-dashed border-border rounded-2xl p-6 text-center bg-muted/10">
          <Badge variant="outline" className="mb-3 text-muted-foreground">
            Future Service — Not Currently Available
          </Badge>
          <h3 className="font-bold text-lg mb-2">Ongoing Performance Optimisation</h3>
          {/* i18n-todo */}
          <p className="text-muted-foreground text-sm max-w-lg mx-auto">
            Dispatch analytics, revenue tracking against Fingrid benchmark prices, rebalancing recommendations, and performance benchmarking. Planned for a future release — no timeline confirmed. Details will be announced when available.
          </p>
        </section>

      </div>
    </PublicLayout>
  );
}
