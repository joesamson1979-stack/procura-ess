/**
 * /sitemap.xml — dynamically generated XML sitemap.
 * Includes all public locale variants of indexable pages.
 * Excludes admin, portal, installer-portal, rfq/success, and API routes.
 */
import { Router } from 'express';

const router = Router();

const SITE_URL = 'https://procuraess.fi';

/**
 * Active locales only — hreflang points to pages with actual translated content.
 * Pending-translation locales (de, fr, it, es, pl, ro, nl, cs, pt) are routed
 * but excluded here to avoid duplicate-content signals until translations ship.
 * To activate a locale: add it here AND promote it in src/lib/locale.ts ACTIVE_LOCALES.
 */
const LOCALES = ['en', 'fi', 'sv', 'et', 'da'] as const;
type Locale = (typeof LOCALES)[number];

const LOCALE_PREFIX: Record<Locale, string> = {
  en: '',
  fi: '/fi',
  sv: '/sv',
  et: '/et',
  da: '/da',
};

interface SitemapEntry {
  path: string;
  changefreq: string;
  priority: number;
}

const PUBLIC_PATHS: SitemapEntry[] = [
  { path: '/',                              changefreq: 'weekly',  priority: 1.0 },
  { path: '/calculators/industrial',        changefreq: 'monthly', priority: 0.9 },
  { path: '/calculators/residential',       changefreq: 'monthly', priority: 0.8 },
  { path: '/calculators/commercial',        changefreq: 'monthly', priority: 0.8 },
  { path: '/quote-request',                 changefreq: 'monthly', priority: 0.8 },
  { path: '/knowledge',                     changefreq: 'weekly',  priority: 0.7 },
  { path: '/knowledge/vpp-demand-response',        changefreq: 'monthly', priority: 0.6 },
  { path: '/knowledge/battery-sizing-guide',       changefreq: 'monthly', priority: 0.6 },
  { path: '/knowledge/battery-brands-comparison',  changefreq: 'monthly', priority: 0.6 },
  { path: '/knowledge/eu-standards-safety',        changefreq: 'monthly', priority: 0.6 },
  { path: '/knowledge/ess-glossary',               changefreq: 'monthly', priority: 0.6 },
  { path: '/knowledge/nordic-market-statistics',   changefreq: 'monthly', priority: 0.6 },
  { path: '/knowledge/payback-roi-explained',      changefreq: 'monthly', priority: 0.6 },
  { path: '/knowledge/spot-price-arbitrage',       changefreq: 'monthly', priority: 0.6 },
  { path: '/knowledge/solar-battery-combo',        changefreq: 'monthly', priority: 0.6 },
  { path: '/knowledge/choosing-installer',         changefreq: 'monthly', priority: 0.6 },
  { path: '/feasibility/report',        changefreq: 'monthly', priority: 0.7 },
  { path: '/installer/register',            changefreq: 'monthly', priority: 0.5 },
  { path: '/privacy-policy',               changefreq: 'yearly',  priority: 0.3 },
  { path: '/terms-of-service',             changefreq: 'yearly',  priority: 0.3 },
  { path: '/cookie-policy',               changefreq: 'yearly',  priority: 0.3 },
];

/** Build an ISO 8601 date string for today (UTC). */
function today(): string {
  return new Date().toISOString().split('T')[0];
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildUrl(locale: Locale, path: string): string {
  const prefix = LOCALE_PREFIX[locale];
  if (path === '/') return `${SITE_URL}${prefix || ''}`;
  return `${SITE_URL}${prefix}${path}`;
}

router.get('/sitemap.xml', (_req, res) => {
  const lastmod = today();

  const urlElements: string[] = [];

  for (const entry of PUBLIC_PATHS) {
    // For each page, one <url> element per locale with all xhtml:link alternates
    for (const locale of LOCALES) {
      const loc = escapeXml(buildUrl(locale, entry.path));

      // Build hreflang alternate links for this page
      const alternates = LOCALES.map(l => {
        const href = escapeXml(buildUrl(l, entry.path));
        const hreflang = l === 'sv' ? 'sv-FI' : l;
        return `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}" />`;
      });
      // x-default → English
      alternates.push(
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(buildUrl('en', entry.path))}" />`,
      );

      urlElements.push(`  <url>
    <loc>${loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority.toFixed(1)}</priority>
${alternates.join('\n')}
  </url>`);
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urlElements.join('\n')}
</urlset>`;

  res
    .status(200)
    .set('Content-Type', 'application/xml; charset=utf-8')
    .set('Cache-Control', 'public, max-age=3600')
    .send(xml);
});

export default router;
