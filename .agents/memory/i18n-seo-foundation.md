---
name: i18n + SEO Foundation
description: Two-tier locale model, PageMeta DOM management, sitemap/robots conventions, translation coverage rules, and English Master freeze status.
---

## Two-Tier Locale Model

**LOCALES (14)** — all configured locales in `src/lib/locale.ts`. Routing in App.tsx
and i18n.ts registration cover all 14. Add a new locale here when its stub file
and App route exist.

**ACTIVE_LOCALES (5: en, fi, sv, et, da)** — locales promoted into:
- Language switcher (only these shown to users)
- `hreflangAlternates()` output (prevents duplicate-content signals)
- `sitemap.xml` hreflang alternates
- `websiteLd()` `inLanguage` field

**Why:** Emitting hreflang for 14 locales when 9 serve identical English content
triggers duplicate-content penalties. Promote a locale to ACTIVE_LOCALES only when
its translation file has at least nav + meta keys.

**How to apply:** When a new locale's translation is ready, add it to ACTIVE_LOCALES
in `src/lib/locale.ts` AND in `artifacts/api-server/src/routes/sitemap.ts` LOCALES.

## canonicalPath

Strips ALL 13 non-EN prefixes (including pending-translation ones) so `/de/calculators/...`
canonicalises correctly. Regex in locale.ts covers fi|sv|et|da|de|fr|it|es|pl|ro|nl|cs|pt.

## PageMeta

- `jsonLd` dep: `JSON.stringify(jsonLd)` used for stable comparison (avoid reference churn)
- Cleanup: `removeJsonLd()` in useEffect return → stale schema never persists across SPA navigation
- Hreflang cleanup: `clearHreflangLinks()` before writing fresh alternates → no accumulation
- `organizationLd()`: areaServed = `{ '@type': 'Country', name: 'Finland' }` (not plain string)
- `websiteLd()`: inLanguage = ACTIVE_LOCALES mapped through HREFLANG_VALUES (BCP-47 strings)

## English Master v1.0 — Frozen + Full English QA 2026-08-15

### Infrastructure corrections (freeze session)
- Step 03 title: "Verified Installers Tender" → "Verified Installers Submit Sealed Proposals"
- Footer tagline: "qualified installation quotes" → "verified installation quotes"
- Removed stale `document.title` useEffect from residential.tsx (conflicted with PageMeta)

### Content QA corrections (full English audit session)
- en.ts: added `layout` section (aria-labels, footer legal/copyright) + `knowledge` section (page strings)
- en.ts: `home.installerCta.heading` "Are You a Qualified ESS Installer?" → "Are You a Verified ESS Installer?"
- en.ts: `home.ciCallout.bullets[2]` removed "investment-grade accuracy" (contradicts indicative disclaimer)
- en.ts: `home.process.description` "certified installation" → "commissioned installation"
- en.ts: `home.process.steps[3]` step 04 "certified installation" → "commissioned installation"
- public-layout.tsx: all hardcoded aria-labels, legal link labels, copyright now through t()
- knowledge/index.tsx: all page-level UI strings through t(); ARTICLES/CATEGORIES kept with i18n-todo comment
- knowledge/index.tsx: added breadcrumbLd structured data
- installer/portal.tsx: PageMeta now uses t() keys (was hardcoded strings)
- article.tsx: "vetted for" → "individually verified against the following criteria"
- article.tsx: "Quotes a single price" (bad verb) → "Offers a single price"
- article.tsx: "independently reviewed or certified" → "independently reviewed" (removed unsourced claim)
- article.tsx: "standardised, like-for-like proposals" → "like-for-like installation quotes" (residential context)
- residential.tsx: "compiled January 2025 and intended for periodic refresh" → "see source date below"
- residential.tsx: "Flexibility/VPP" → "Flexibility / VPP" (spacing)
- residential.tsx: "price-shifting savings do not apply" → "are not modelled"
- residential.tsx: "3%/yr" → "3% per year" (prose style)
- commercial.tsx: "Commercial ESS Payback Calculator" → "Commercial Battery Storage Payback Calculator"
- rfq-form-residential.tsx: "binding prices" → "formal pricing"
- rfq-form-residential.tsx: "vetted local installers" → "verified local installers" (×3)
- rfq-form-commercial.tsx: "vetted installers" → "verified installers" (×2)
- home.tsx: `aria-label="Features"` → `t("layout.ariaLabels.ciFeatures")`

### GLOSSARY.md
Canonical English terminology at `artifacts/procura-ess/GLOSSARY.md`. Covers:
product/brand, user roles, procurement process, feasibility terms, grid services,
nav/UI labels, form labels, UK English spelling conventions.

## Pending locales (9 stubs)

de, fr, it, es, pl, ro, nl, cs, pt — empty stubs in `src/locales/`, routing in App.tsx,
i18n.ts registered. Fall back entirely to English. To activate: add translations,
then promote to ACTIVE_LOCALES.

## Localization Readiness Gaps (known, deferred)

- Calculator UI (residential/commercial/industrial): thousands of hardcoded English strings,
  not routed through `t()`. Identified, not fixed, deferred to translation pass.
- Knowledge article bodies: hardcoded. Deferred.
- Legal page bodies: hardcoded. Deferred.
- `aria-label` strings in public-layout.tsx: hardcoded. Deferred.
- `og:locale:alternate` meta tags: not yet emitted (optional, low priority).
- Intl.NumberFormat/DateTimeFormat: not yet used in calculators.

## Test counts as of freeze

- procura-ess: 99 tests (2 files)
- api-server: 57 tests (2 files)
