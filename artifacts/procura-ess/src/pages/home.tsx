import { Link } from "wouter";
import { useTranslation } from "react-i18next";
import { PublicLayout } from "@/components/public-layout";
import { PageMeta, organizationLd, websiteLd } from "@/components/seo/page-meta";
import { Button } from "@/components/ui/button";
import {
  ArrowRight, Home, Factory, HardHat,
  ShieldCheck, Lock, Scale, ClipboardList, Wrench, Star,
  Calculator, ChevronRight,
} from "lucide-react";
import heroBg from "@assets/generated_images/hero-bg.jpg";

export default function HomePage() {
  const { t } = useTranslation();

  return (
    <PublicLayout>
      <PageMeta
        title={t("meta.home.title")}
        description={t("meta.home.description")}
        jsonLd={[organizationLd(), websiteLd()]}
      />

      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-foreground text-background">
        <div className="absolute inset-0 z-0">
          <img
            src={heroBg}
            alt=""
            aria-hidden="true"
            className="w-full h-full object-cover opacity-30 mix-blend-multiply"
            loading="eager"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-foreground via-foreground/80 to-transparent" />
        </div>
        <div className="relative z-10 container mx-auto max-w-6xl px-4 md:px-8 pt-32 pb-40 md:pt-48 md:pb-56">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 bg-primary/20 border border-primary/30 rounded-full px-4 py-1.5 text-sm font-medium text-primary mb-8">
              <Star className="w-3.5 h-3.5" aria-hidden />
              {t("home.hero.badge")}
            </div>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-6 leading-[1.1]">
              {t("home.hero.h1")}
            </h1>
            <p className="text-lg md:text-xl text-muted/80 mb-10 max-w-2xl leading-relaxed">
              {t("home.hero.description")}
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button asChild size="lg"
                className="h-12 px-8 text-base font-semibold bg-primary hover:bg-primary/90 text-primary-foreground">
                <Link href="/calculators/industrial">
                  {t("home.hero.cta1")} <Calculator className="ml-2 w-5 h-5" aria-hidden />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline"
                className="h-12 px-8 text-base font-semibold border-border/20 text-foreground hover:bg-background/10 bg-background/5">
                <Link href="/quote-request?type=commercial">
                  {t("home.hero.cta2")} <ArrowRight className="ml-2 w-5 h-5" aria-hidden />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Three Journeys ── */}
      <section id="journeys" className="py-24 bg-background" aria-labelledby="journeys-heading">
        <div className="container mx-auto max-w-6xl px-4 md:px-8">
          <div className="max-w-2xl mx-auto text-center mb-16">
            <h2 id="journeys-heading" className="text-3xl font-bold tracking-tight mb-4 text-foreground">
              {t("home.journeys.heading")}
            </h2>
            <p className="text-muted-foreground text-lg leading-relaxed">
              {t("home.journeys.description")}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* C&I — Primary */}
            <JourneyCard
              icon={Factory} badge={t("home.journeys.ci.badge")} primary
              primaryLabel={t("home.journeys.ci.primary")}
              title={t("home.journeys.ci.title")}
              description={t("home.journeys.ci.description")}
              cta={t("home.journeys.ci.cta")} href="/calculators/industrial"
              accentClass="bg-amber-50 border-amber-200 dark:bg-amber-950/30 dark:border-amber-800/50"
              iconClass="bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-400" />
            {/* Residential */}
            <JourneyCard
              icon={Home} badge={t("home.journeys.res.badge")}
              title={t("home.journeys.res.title")}
              description={t("home.journeys.res.description")}
              cta={t("home.journeys.res.cta")} href="/quote-request"
              accentClass="bg-blue-50 border-blue-200 dark:bg-blue-950/30 dark:border-blue-800/50"
              iconClass="bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-400" />
            {/* Installers */}
            <JourneyCard
              icon={HardHat} badge={t("home.journeys.installer.badge")}
              title={t("home.journeys.installer.title")}
              description={t("home.journeys.installer.description")}
              cta={t("home.journeys.installer.cta")} href="/installer/register"
              accentClass="bg-emerald-50 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800/50"
              iconClass="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-400" />
          </div>
        </div>
      </section>

      {/* ── C&I Feasibility Tool Callout ── */}
      <section className="py-20 bg-muted/30 border-y border-border" aria-labelledby="ci-callout-heading">
        <div className="container mx-auto max-w-6xl px-4 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-3 py-1 text-xs font-semibold text-primary mb-5 uppercase tracking-wider">
                {t("home.ciCallout.badge")}
              </div>
              <h2 id="ci-callout-heading" className="text-3xl font-bold tracking-tight mb-4 text-foreground">
                {t("home.ciCallout.title")}
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-5">
                {t("home.ciCallout.description")}
              </p>
              <ul className="space-y-2.5 mb-7" aria-label={t("layout.ariaLabels.ciFeatures")}>
                {(t("home.ciCallout.bullets", { returnObjects: true }) as string[]).map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                    <ChevronRight className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" aria-hidden />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Button asChild size="lg" className="font-semibold">
                <Link href="/calculators/industrial">
                  {t("home.ciCallout.cta")} <ArrowRight className="ml-2 w-4 h-4" aria-hidden />
                </Link>
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {(t("home.ciCallout.stats", { returnObjects: true }) as Array<{ label: string; value: string; note: string }>).map((stat) => (
                <div key={stat.label} className="bg-card border border-border rounded-xl p-5">
                  <p className="text-3xl font-black text-primary mb-1">{stat.value}</p>
                  <p className="font-semibold text-sm text-foreground mb-1">{stat.label}</p>
                  <p className="text-xs text-muted-foreground leading-snug">{stat.note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section id="process" className="py-24 bg-background" aria-labelledby="process-heading">
        <div className="container mx-auto max-w-6xl px-4 md:px-8">
          <div className="max-w-2xl mx-auto text-center mb-16">
            <h2 id="process-heading" className="text-3xl font-bold tracking-tight mb-4 text-foreground">
              {t("home.process.heading")}
            </h2>
            <p className="text-muted-foreground text-lg leading-relaxed">
              {t("home.process.description")}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {(t("home.process.steps", { returnObjects: true }) as Array<{ number: string; title: string; description: string }>).map((step, i) => (
              <ProcessStep
                key={i}
                icon={[Calculator, ClipboardList, ShieldCheck, Wrench][i]}
                number={step.number}
                title={step.title}
                description={step.description}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── Standards ── */}
      <section className="py-20 bg-muted/30 border-y border-border" aria-labelledby="standards-heading">
        <div className="container mx-auto max-w-6xl px-4 md:px-8">
          <div className="max-w-2xl mx-auto text-center mb-12">
            <h2 id="standards-heading" className="text-2xl font-bold tracking-tight mb-3 text-foreground">
              {t("home.standards.heading")}
            </h2>
            <p className="text-muted-foreground leading-relaxed">
              {t("home.standards.description")}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {(t("home.standards.pillars", { returnObjects: true }) as Array<{ title: string; description: string }>).map((pillar, i) => (
              <TrustPillar
                key={i}
                icon={[ShieldCheck, Scale, Lock][i]}
                title={pillar.title}
                description={pillar.description}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── Installer CTA ── */}
      <section id="network" className="py-32 bg-foreground text-background" aria-labelledby="installer-heading">
        <div className="container mx-auto max-w-4xl px-4 text-center">
          <HardHat className="w-16 h-16 mx-auto mb-8 text-primary" aria-hidden />
          <h2 id="installer-heading" className="text-4xl font-bold tracking-tight mb-6">
            {t("home.installerCta.heading")}
          </h2>
          <p className="text-xl text-muted/80 mb-4 max-w-2xl mx-auto leading-relaxed">
            {t("home.installerCta.description")}
          </p>
          <p className="text-muted/60 mb-10 text-sm">
            {t("home.installerCta.note")}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg"
              className="h-14 px-10 text-lg font-semibold bg-primary hover:bg-primary/90 text-primary-foreground">
              <Link href="/installer/register">{t("home.installerCta.cta1")}</Link>
            </Button>
            <Button asChild size="lg" variant="outline"
              className="h-14 px-10 text-lg font-semibold border-border/20 text-foreground hover:bg-background/10 bg-background/5">
              <Link href="/installer/portal">{t("home.installerCta.cta2")}</Link>
            </Button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function JourneyCard({
  icon: Icon, badge, title, description, cta, href,
  accentClass, iconClass, primary, primaryLabel,
}: {
  icon: React.ComponentType<{ className?: string }>;
  badge: string; title: string; description: string;
  cta: string; href: string; accentClass: string; iconClass: string;
  primary?: boolean; primaryLabel?: string;
}) {
  return (
    <div className={`group flex flex-col p-8 border-2 rounded-xl hover:shadow-lg transition-all duration-200 ${accentClass} ${primary ? "ring-1 ring-amber-300 dark:ring-amber-700" : ""}`}>
      {primary && (
        <div className="text-xs font-bold uppercase tracking-widest text-amber-700 dark:text-amber-400 mb-3">
          {primaryLabel}
        </div>
      )}
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 ${iconClass}`} aria-hidden>
        <Icon className="w-6 h-6" />
      </div>
      <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">{badge}</div>
      <h3 className="text-xl font-bold mb-3 text-foreground">{title}</h3>
      <p className="text-muted-foreground leading-relaxed flex-1">{description}</p>
      <Button asChild className="mt-6 w-full font-semibold">
        <Link href={href}>{cta}<ArrowRight className="ml-2 w-4 h-4" aria-hidden /></Link>
      </Button>
    </div>
  );
}

function ProcessStep({
  icon: Icon, number, title, description,
}: {
  icon: React.ComponentType<{ className?: string }>;
  number: string; title: string; description: string;
}) {
  return (
    <div className="relative">
      <div className="text-5xl font-black text-muted-foreground/10 mb-3" aria-hidden>{number}</div>
      <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center mb-4" aria-hidden>
        <Icon className="w-5 h-5 text-primary" />
      </div>
      <h3 className="text-lg font-bold mb-2 text-foreground">{title}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
    </div>
  );
}

function TrustPillar({
  icon: Icon, title, description,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string; description: string;
}) {
  return (
    <div className="flex gap-5">
      <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5" aria-hidden>
        <Icon className="w-6 h-6 text-primary" />
      </div>
      <div>
        <h3 className="text-lg font-bold mb-2 text-foreground">{title}</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
      </div>
    </div>
  );
}
