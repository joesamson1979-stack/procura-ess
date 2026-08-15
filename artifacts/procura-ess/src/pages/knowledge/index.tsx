import { useTranslation } from "react-i18next";
import { Link } from "wouter";
import { PublicLayout } from "@/components/public-layout";
import { PageMeta, breadcrumbLd } from "@/components/seo/page-meta";
import { Button } from "@/components/ui/button";
import { BookOpen, Calculator, Zap, Shield, BarChart3, BookMarked, Globe, TrendingUp, Sun, Wrench } from "lucide-react";

/**
 * Article metadata — English source of truth.
 *
 * i18n-todo: For each target locale, create a matching ARTICLES_<locale>
 * array in a locale-specific content file and swap it in based on the
 * active locale. Article slugs must remain the same across locales (they
 * are part of the canonical URL); only title/description/category strings
 * should differ.
 */
const ARTICLES = [
  {
    slug:        "vpp-demand-response",
    title:       "VPP, Demand Response & Fingrid Grid Services",
    description: "How Virtual Power Plants work, what Fingrid's FCR-D and FCR-N reserve markets pay, and what your battery could realistically earn in Finland.",
    category:    "Revenue & Grid",
    icon:        Zap,
    featured:    true,
  },
  {
    slug:        "battery-sizing-guide",
    title:       "How to Size Your Battery Storage System",
    description: "From daily energy needs to peak-demand shaving — a practical guide to choosing the right kWh and kW rating for your home or business.",
    category:    "Buying Guide",
    icon:        BarChart3,
    featured:    true,
  },
  {
    slug:        "battery-quality-tier-1",
    title:       "Understanding Battery Quality & 'Tier 1' Ratings",
    description: "What Tier 1 actually means, how BloombergNEF rates manufacturers, and why quality goes beyond the rating system.",
    category:    "Buying Guide",
    icon:        Shield,
    featured:    true,
  },
  {
    slug:        "battery-brands-comparison",
    title:       "ESS Battery Brands: Established vs. Emerging",
    description: "A manufacturer-neutral look at the brands available in Finland — technology types, warranty structures, and what questions to ask.",
    category:    "Buying Guide",
    icon:        BookMarked,
    featured:    false,
  },
  {
    slug:        "eu-standards-safety",
    title:       "EU Standards & Safety for Battery Storage",
    description: "IEC 62619, CE marking, the Low Voltage Directive, and what installation compliance means in the Finnish regulatory environment.",
    category:    "Safety & Standards",
    icon:        Shield,
    featured:    false,
  },
  {
    slug:        "ess-glossary",
    title:       "Complete ESS Glossary",
    description: "Plain-English definitions for every term you'll encounter: DoD, C-rate, BMS, SoC, inverter types, VPP, FCR, aFRR, and more.",
    category:    "Reference",
    icon:        BookOpen,
    featured:    false,
  },
  {
    slug:        "nordic-market-statistics",
    title:       "Nordic & Global ESS Market Statistics",
    description: "How Finland, Sweden, and Australia compare on battery adoption — market size, growth rates, and what it means for prices and installer availability.",
    category:    "Market Data",
    icon:        Globe,
    featured:    false,
  },
  {
    slug:        "payback-roi-explained",
    title:       "ESS Payback Period & ROI Explained",
    description: "How to read a payback calculation, what assumptions matter most, and why scenario ranges beat single-number promises.",
    category:    "Finance",
    icon:        TrendingUp,
    featured:    false,
  },
  {
    slug:        "spot-price-arbitrage",
    title:       "How Spot Price Arbitrage Works",
    description: "Buy cheap at night, sell or avoid buying at peak — the mechanics of price arbitrage and when it makes economic sense.",
    category:    "Revenue & Grid",
    icon:        TrendingUp,
    featured:    false,
  },
  {
    slug:        "solar-battery-combo",
    title:       "Solar + Battery: How They Work Together",
    description: "AC coupling vs DC coupling, self-consumption rates with and without storage, and how to size the battery for your solar array.",
    category:    "Technology",
    icon:        Sun,
    featured:    false,
  },
  {
    slug:        "choosing-installer",
    title:       "How to Choose a Battery Storage Installer",
    description: "Tukes registration, Sähköurakoitsijalupa, insurance requirements, and the questions every customer should ask before signing.",
    category:    "Buying Guide",
    icon:        Wrench,
    featured:    false,
  },
];

// i18n-todo: Move CATEGORIES to locale content file for translation.
const CATEGORIES = ["All", "Revenue & Grid", "Buying Guide", "Safety & Standards", "Reference", "Market Data", "Finance", "Technology"];

export default function KnowledgeCentrePage() {
  const { t } = useTranslation();

  const featured = ARTICLES.filter(a => a.featured);
  const rest = ARTICLES.filter(a => !a.featured);

  return (
    <PublicLayout>
      <PageMeta
        title={t("meta.knowledge.title")}
        description={t("meta.knowledge.description")}
        jsonLd={breadcrumbLd([
          { name: 'Home', href: '/' },
          { name: t("meta.knowledge.title") },
        ])}
      />

      {/* Hero */}
      <section className="bg-primary text-primary-foreground py-16 md:py-24">
        <div className="container mx-auto max-w-4xl px-4 md:px-8 text-center">
          <div className="inline-flex items-center gap-2 text-xs font-medium bg-white/20 px-3 py-1 rounded-full mb-4">
            <BookOpen className="w-3 h-3" aria-hidden />
            {t("knowledge.hero.badge")}
          </div>
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight mb-4">
            {t("knowledge.hero.h1")}
          </h1>
          <p className="text-primary-foreground/80 text-lg leading-relaxed max-w-2xl mx-auto mb-8">
            {t("knowledge.hero.description")}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button asChild size="lg" variant="secondary" className="font-semibold">
              <Link href="/calculators/residential">{t("knowledge.hero.ctaResidential")}</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="font-semibold bg-transparent text-primary-foreground border-primary-foreground/40 hover:bg-white/10">
              <Link href="/quote-request">{t("knowledge.hero.ctaQuotes")}</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Featured articles */}
      <section className="py-14 md:py-20">
        <div className="container mx-auto max-w-6xl px-4 md:px-8">
          <h2 className="text-2xl font-bold mb-2">{t("knowledge.featuredSection.heading")}</h2>
          <p className="text-muted-foreground mb-8">{t("knowledge.featuredSection.subheading")}</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            {featured.map(article => (
              <Link key={article.slug} href={`/knowledge/${article.slug}`}
                className="group block bg-card border border-border rounded-xl p-6 hover:shadow-md hover:border-primary/30 transition-all">
                <div className="w-10 h-10 bg-primary/10 text-primary rounded-lg flex items-center justify-center mb-4 group-hover:bg-primary group-hover:text-primary-foreground transition-colors" aria-hidden>
                  <article.icon className="w-5 h-5" />
                </div>
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{article.category}</span>
                <h3 className="font-semibold text-foreground mt-1 mb-2 group-hover:text-primary transition-colors">{article.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{article.description}</p>
              </Link>
            ))}
          </div>

          <h2 className="text-2xl font-bold mb-2">{t("knowledge.allSection.heading")}</h2>
          <p className="text-muted-foreground mb-8">
            {t("knowledge.allSection.subheading", { count: ARTICLES.length })}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {rest.map(article => (
              <Link key={article.slug} href={`/knowledge/${article.slug}`}
                className="group flex items-start gap-4 bg-card border border-border rounded-xl p-5 hover:shadow-md hover:border-primary/30 transition-all">
                <div className="w-9 h-9 bg-muted text-muted-foreground rounded-lg flex items-center justify-center flex-shrink-0 group-hover:bg-primary/10 group-hover:text-primary transition-colors" aria-hidden>
                  <article.icon className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{article.category}</span>
                  <h3 className="font-medium text-foreground mt-0.5 mb-1 group-hover:text-primary transition-colors text-sm">{article.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{article.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Calculators CTA */}
      <section className="bg-muted/40 py-14">
        <div className="container mx-auto max-w-4xl px-4 md:px-8 text-center">
          <Calculator className="w-10 h-10 text-primary mx-auto mb-4" aria-hidden />
          <h2 className="text-2xl font-bold mb-3">{t("knowledge.calcsCta.heading")}</h2>
          <p className="text-muted-foreground mb-6">{t("knowledge.calcsCta.description")}</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button asChild size="lg" className="font-semibold">
              <Link href="/calculators/residential">{t("knowledge.calcsCta.ctaResidential")}</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="font-semibold">
              <Link href="/calculators/commercial">{t("knowledge.calcsCta.ctaCommercial")}</Link>
            </Button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
