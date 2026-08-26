import { Router, type IRouter } from "express";
import { and, asc, eq, inArray } from "drizzle-orm";
import {
  db,
  editorialContributorsTable,
  editorialOrganisationsTable,
  editorialResourcesTable,
} from "@workspace/db";
import { logger } from "../lib/logger";

export const SITE_URL = "https://procuraess.fi";
export const INDEXABLE_EDITORIAL_STATUSES = ["approved", "published"] as const;
export const LOCALES = ["en", "fi", "sv", "et", "da"] as const;
type Locale = (typeof LOCALES)[number];
const LOCALE_PREFIX: Record<Locale, string> = { en: "", fi: "/fi", sv: "/sv", et: "/et", da: "/da" };

export interface SitemapEntry {
  path: string;
  changefreq: string;
  priority: number;
}

export const PUBLIC_PATHS: SitemapEntry[] = [
  { path: "/", changefreq: "weekly", priority: 1.0 },
  { path: "/calculators/industrial", changefreq: "monthly", priority: 0.9 },
  { path: "/calculators/residential", changefreq: "monthly", priority: 0.8 },
  { path: "/calculators/commercial", changefreq: "monthly", priority: 0.8 },
  { path: "/quote-request", changefreq: "monthly", priority: 0.8 },
  { path: "/knowledge", changefreq: "weekly", priority: 0.7 },
  { path: "/professional-resources", changefreq: "weekly", priority: 0.7 },
  { path: "/knowledge/vpp-demand-response", changefreq: "monthly", priority: 0.6 },
  { path: "/knowledge/battery-sizing-guide", changefreq: "monthly", priority: 0.6 },
  { path: "/knowledge/battery-brands-comparison", changefreq: "monthly", priority: 0.6 },
  { path: "/knowledge/eu-standards-safety", changefreq: "monthly", priority: 0.6 },
  { path: "/knowledge/ess-glossary", changefreq: "monthly", priority: 0.6 },
  { path: "/knowledge/nordic-market-statistics", changefreq: "monthly", priority: 0.6 },
  { path: "/knowledge/payback-roi-explained", changefreq: "monthly", priority: 0.6 },
  { path: "/knowledge/spot-price-arbitrage", changefreq: "monthly", priority: 0.6 },
  { path: "/knowledge/solar-battery-combo", changefreq: "monthly", priority: 0.6 },
  { path: "/knowledge/choosing-installer", changefreq: "monthly", priority: 0.6 },
  { path: "/feasibility/report", changefreq: "monthly", priority: 0.7 },
  { path: "/installer/register", changefreq: "monthly", priority: 0.5 },
  { path: "/privacy-policy", changefreq: "yearly", priority: 0.3 },
  { path: "/terms-of-service", changefreq: "yearly", priority: 0.3 },
  { path: "/cookie-policy", changefreq: "yearly", priority: 0.3 },
];

function today(): string {
  return new Date().toISOString().split("T")[0];
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildUrl(locale: Locale, path: string): string {
  const prefix = LOCALE_PREFIX[locale];
  return path === "/" ? `${SITE_URL}${prefix}` : `${SITE_URL}${prefix}${path}`;
}

async function dynamicEntries(): Promise<SitemapEntry[]> {
  const [resources, organisations, contributors] = await Promise.all([
    db.select({ slug: editorialResourcesTable.slug })
      .from(editorialResourcesTable)
      .where(and(
        inArray(editorialResourcesTable.status, [...INDEXABLE_EDITORIAL_STATUSES]),
        eq(editorialResourcesTable.substantive, true),
      ))
      .orderBy(asc(editorialResourcesTable.slug)),
    db.select({ slug: editorialOrganisationsTable.slug })
      .from(editorialOrganisationsTable)
      .where(and(
        inArray(editorialOrganisationsTable.status, [...INDEXABLE_EDITORIAL_STATUSES]),
        eq(editorialOrganisationsTable.substantive, true),
      ))
      .orderBy(asc(editorialOrganisationsTable.slug)),
    db.select({ slug: editorialContributorsTable.slug })
      .from(editorialContributorsTable)
      .where(and(
        inArray(editorialContributorsTable.status, [...INDEXABLE_EDITORIAL_STATUSES]),
        eq(editorialContributorsTable.substantive, true),
      ))
      .orderBy(asc(editorialContributorsTable.slug)),
  ]);
  return [
    ...resources.map(({ slug }) => ({ path: `/professional-resources/resources/${slug}`, changefreq: "monthly", priority: 0.6 })),
    ...organisations.map(({ slug }) => ({ path: `/professional-resources/organisations/${slug}`, changefreq: "monthly", priority: 0.5 })),
    ...contributors.map(({ slug }) => ({ path: `/professional-resources/experts/${slug}`, changefreq: "monthly", priority: 0.5 })),
  ];
}

export async function getCanonicalIndexableUrls(): Promise<string[]> {
  const entries = [...PUBLIC_PATHS, ...(await dynamicEntries())];
  return [...new Set(entries.map((entry) => `${SITE_URL}${entry.path === "/" ? "" : entry.path}`))].sort();
}

export async function renderSitemapXml(): Promise<string> {
  const entries = [...PUBLIC_PATHS, ...(await dynamicEntries())];
  const lastmod = today();
  const urlElements: string[] = [];

  for (const entry of entries) {
    for (const locale of LOCALES) {
      const alternates = LOCALES.map((alternateLocale) => (
        `    <xhtml:link rel="alternate" hreflang="${alternateLocale === "sv" ? "sv-FI" : alternateLocale}" href="${escapeXml(buildUrl(alternateLocale, entry.path))}" />`
      ));
      alternates.push(
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(buildUrl("en", entry.path))}" />`,
      );
      urlElements.push(`  <url>
    <loc>${escapeXml(buildUrl(locale, entry.path))}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority.toFixed(1)}</priority>
${alternates.join("\n")}
  </url>`);
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urlElements.join("\n")}
</urlset>`;
}

const router: IRouter = Router();

router.get("/sitemap.xml", async (req, res): Promise<void> => {
  try {
    const xml = await renderSitemapXml();
    res.status(200).set("Content-Type", "application/xml; charset=utf-8").set("Cache-Control", "public, max-age=3600").send(xml);
  } catch (error) {
    req.log.error({ err: error }, "Unable to generate sitemap");
    res.status(503).type("text/plain").send("Sitemap temporarily unavailable");
  }
});

export default router;