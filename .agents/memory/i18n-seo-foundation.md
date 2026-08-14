---
name: i18n + SEO Foundation
description: How the i18n routing, locale helpers, PageMeta, sitemap, and robots.txt are structured in procura-ess.
---

## Architecture

### Locale routing (App.tsx)
- Outer `Switch` matches `/fi/:rest*`, `/sv/:rest*`, `/et/:rest*`, `/da/:rest*`
- Each wraps an inner `WouterRouter` with `base={basePath}/{locale}` so `AppRouter` sees clean paths
- English default is a catch-all `<Route>` — no URL prefix
- `LocaleProvider` (locale-context.tsx) wraps `AppRouter`; injects locale into React context + i18next
- `switchLocale()` uses `window.location.href` (full page nav)

### locale.ts exports
`LOCALES`, `HREFLANG_VALUES` (sv → sv-FI), `canonicalPath()`, `canonicalUrl()`, `hreflangAlternates()`, `localePath()`, `SITEMAP_PATHS` (array with path/changefreq/priority).

### PageMeta (components/seo/page-meta.tsx)
- Direct DOM `useEffect` manipulation (no react-helmet-async)
- Sets: `<title>`, `<html lang>`, canonical, hreflang alternates (5 locales + x-default), OG, Twitter, `<meta description>`, JSON-LD scripts
- Canonical always points to English URL (no locale prefix)
- Props: `title`, `description`, `noindex?`, `ogType?`, `jsonLd?` (object or array)
- Exports: `PageMeta`, `organizationLd()`, `websiteLd()`, `breadcrumbLd()`, `PageMetaProps`

### Translation coverage
- **FI**: full (all nav/homepage/footer/meta keys)
- **SV/ET/DA**: nav + hero + homepage + meta + process/standards headings; body falls back to EN via `fallbackLng`
- Locale files: `src/locales/en.ts` (source of truth + `TranslationSchema` type), `fi.ts`, `sv.ts`, `et.ts`, `da.ts`
- `as const` NOT used on en.ts top-level export (causes DeepPartial to reject string literals from locale files)

### Sitemap + robots
- `GET /sitemap.xml` served by API server (`artifacts/api-server/src/routes/sitemap.ts`)
- Mounts in `routes/index.ts` as `sitemapRouter`
- 5 locales × each public path; includes xhtml:link alternates; cache 1 hour
- `robots.txt` at `artifacts/procura-ess/public/robots.txt` — disallows admin, portals, rfq/success, api; Sitemap directive → https://procuraess.fi/sitemap.xml

### Pages with PageMeta
All public pages covered. noindex on: rfq-success, portal, portal-commercial, installer/portal.
Public (indexed): home, calculators (residential/commercial/industrial), knowledge (index + articles), rfq forms (residential + commercial), installer/register, legal (privacy/terms/cookie).

**Why:**
Canonical-always-English ensures link equity consolidation. hreflang x-default → EN. Locale files use `DeepPartial<TranslationSchema>` so only translated keys are needed; rest falls back.

**How to apply:**
- New public page: add `<PageMeta title={t("meta.X.title")} description={t("meta.X.description")} />` inside `<PublicLayout>` as first child; add meta keys to en.ts (all locales auto-fallback to EN)
- Private/auth-gated page: add `noindex` prop
- New sitemap entry: add to `SITEMAP_PATHS` in `locale.ts` AND to the `PUBLIC_PATHS` array in `routes/sitemap.ts`
