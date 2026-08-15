import { useTranslation } from "react-i18next";
import { Link } from "wouter";
import { PublicLayout } from "@/components/public-layout";
import { PageMeta, breadcrumbLd } from "@/components/seo/page-meta";
import { Button } from "@/components/ui/button";
import { BookOpen, Calculator, Zap, Shield, BarChart3, BookMarked, Globe, TrendingUp, Sun, Wrench } from "lucide-react";

/**
 * Non-translatable article metadata — slug (canonical URL), icon component,
 * and featured flag. These are structural, not content.
 *
 * Title, description, and category come from the i18n `knowledge.articles`
 * array (same order as this list) so they render in the active locale.
 */
const ARTICLE_META = [
  { slug: "vpp-demand-response",       icon: Zap,       featured: true  },
  { slug: "battery-sizing-guide",      icon: BarChart3,  featured: true  },
  { slug: "battery-quality-tier-1",    icon: Shield,    featured: true  },
  { slug: "battery-brands-comparison", icon: BookMarked, featured: false },
  { slug: "eu-standards-safety",       icon: Shield,    featured: false },
  { slug: "ess-glossary",              icon: BookOpen,  featured: false },
  { slug: "nordic-market-statistics",  icon: Globe,     featured: false },
  { slug: "payback-roi-explained",     icon: TrendingUp, featured: false },
  { slug: "spot-price-arbitrage",      icon: TrendingUp, featured: false },
  { slug: "solar-battery-combo",       icon: Sun,       featured: false },
  { slug: "choosing-installer",        icon: Wrench,    featured: false },
] as const;

export default function KnowledgeCentrePage() {
  const { t } = useTranslation();

  // ── Locale content arrays (same indices as ARTICLE_META) ──────────────────
  const tArticles   = t("knowledge.articles",   { returnObjects: true }) as readonly {
    title: string; description: string; category: string;
  }[];
  const tCategories = t("knowledge.categories", { returnObjects: true }) as readonly string[];

  // ── Merged article list ────────────────────────────────────────────────────
  const articles = ARTICLE_META.map((meta, i) => ({
    ...meta,
    title:       tArticles[i]?.title       ?? "",
    description: tArticles[i]?.description ?? "",
    category:    tArticles[i]?.category    ?? "",
  }));

  const allCategory = tCategories[0] ?? "All";  // index 0 is always "All" equivalent
  const featured = articles.filter(a => a.featured);
  const rest     = articles.filter(a => !a.featured);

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
            {t("knowledge.allSection.subheading", { count: articles.length })}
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
