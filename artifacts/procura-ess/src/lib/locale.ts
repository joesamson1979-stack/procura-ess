/** Locale utilities: detection, URL helpers, hreflang. */

/**
 * ALL_LOCALES — every locale the routing infrastructure supports.
 * Add a locale here when its stub translation file is created and its
 * route is wired in App.tsx, even if the translation is pending.
 */
export const LOCALES = [
  'en',
  'fi', 'sv', 'et', 'da',            // Nordic (phase 1, partial–full translations)
  'de', 'fr', 'it', 'es', 'pl',      // Major EU (phase 2, pending)
  'ro', 'nl', 'cs', 'pt',            // EU remainder (phase 2, pending)
] as const;

export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

/**
 * ACTIVE_LOCALES — locales shown in the language switcher and included in
 * sitemap/hreflang. Promote a locale here once its translation file has at
 * least nav + meta keys. Pointing hreflang at untranslated pages creates
 * duplicate-content signals; keep this list conservative.
 */
export const ACTIVE_LOCALES = ['en', 'fi', 'sv', 'et', 'da'] as const satisfies readonly Locale[];
export type ActiveLocale = (typeof ACTIVE_LOCALES)[number];

/** Native-language display name for each locale. */
export const LOCALE_LABELS: Record<Locale, string> = {
  en: 'English',
  fi: 'Suomi',
  sv: 'Svenska',
  et: 'Eesti',
  da: 'Dansk',
  de: 'Deutsch',
  fr: 'Français',
  it: 'Italiano',
  es: 'Español',
  pl: 'Polski',
  ro: 'Română',
  nl: 'Nederlands',
  cs: 'Čeština',
  pt: 'Português',
};

/** Flag emoji shown in the language switcher. */
export const LOCALE_FLAGS: Record<Locale, string> = {
  en: '🇬🇧',
  fi: '🇫🇮',
  sv: '🇸🇪',
  et: '🇪🇪',
  da: '🇩🇰',
  de: '🇩🇪',
  fr: '🇫🇷',
  it: '🇮🇹',
  es: '🇪🇸',
  pl: '🇵🇱',
  ro: '🇷🇴',
  nl: '🇳🇱',
  cs: '🇨🇿',
  pt: '🇵🇹',
};

/** BCP-47 values used in <link rel="alternate" hreflang="…"> */
export const HREFLANG_VALUES: Record<Locale, string> = {
  en: 'en',
  fi: 'fi',
  sv: 'sv-FI',  // Finnish-Swedish
  et: 'et',
  da: 'da',
  de: 'de',
  fr: 'fr',
  it: 'it',
  es: 'es',
  pl: 'pl',
  ro: 'ro',
  nl: 'nl',
  cs: 'cs',
  pt: 'pt-PT',  // European Portuguese
};

/** OG locale strings (format: ll_CC). */
export const OG_LOCALES: Record<Locale, string> = {
  en: 'en_FI',
  fi: 'fi_FI',
  sv: 'sv_FI',
  et: 'et_EE',
  da: 'da_DK',
  de: 'de_DE',
  fr: 'fr_FR',
  it: 'it_IT',
  es: 'es_ES',
  pl: 'pl_PL',
  ro: 'ro_RO',
  nl: 'nl_NL',
  cs: 'cs_CZ',
  pt: 'pt_PT',
};

/** BCP-47 HTML lang attribute value (language-region for locales that need it). */
export function htmlLang(locale: Locale): string {
  const full: Partial<Record<Locale, string>> = {
    sv: 'sv-FI',
    pt: 'pt-PT',
  };
  return full[locale] ?? locale;
}

/**
 * Derive canonical path by stripping any locale prefix.
 * Covers all locales in LOCALES so even pending-translation paths resolve correctly.
 */
export function canonicalPath(pathname: string): string {
  return pathname.replace(
    /^\/(fi|sv|et|da|de|fr|it|es|pl|ro|nl|cs|pt)(\/|$)/,
    '/',
  ) || '/';
}

/** Full canonical URL — always English, no locale prefix. */
export function canonicalUrl(pathname: string, siteUrl: string): string {
  const cp = canonicalPath(pathname);
  return `${siteUrl}${cp === '/' ? '' : cp}`;
}

/**
 * hreflang alternates for ACTIVE_LOCALES only.
 * Only include locales that have at least partial translation to avoid
 * duplicate-content signals from identical untranslated pages.
 */
export function hreflangAlternates(
  pathname: string,
  siteUrl: string,
): Array<{ hreflang: string; href: string }> {
  const cp = canonicalPath(pathname);
  const base = cp === '/' ? '' : cp;
  const alts: Array<{ hreflang: string; href: string }> = ACTIVE_LOCALES.map(locale => ({
    hreflang: HREFLANG_VALUES[locale],
    href: locale === 'en' ? `${siteUrl}${base}` : `${siteUrl}/${locale}${base}`,
  }));
  // x-default → English (canonical)
  alts.push({ hreflang: 'x-default', href: `${siteUrl}${base}` });
  return alts;
}

/** Build the locale-prefixed href for a given inner path when switching locale. */
export function localePath(innerPath: string, locale: Locale, basePath: string): string {
  const path = innerPath === '/' ? '' : innerPath;
  if (locale === 'en') return `${basePath}${innerPath}`;
  return `${basePath}/${locale}${path}`;
}

/** Public routes included in the XML sitemap (inner paths, no locale prefix). */
export const SITEMAP_PATHS = [
  { path: '/',                        changefreq: 'weekly',  priority: 1.0 },
  { path: '/calculators/industrial',  changefreq: 'monthly', priority: 0.9 },
  { path: '/calculators/residential', changefreq: 'monthly', priority: 0.8 },
  { path: '/calculators/commercial',  changefreq: 'monthly', priority: 0.8 },
  { path: '/quote-request',           changefreq: 'monthly', priority: 0.8 },
  { path: '/knowledge',               changefreq: 'weekly',  priority: 0.7 },
  { path: '/professional-resources',  changefreq: 'weekly',  priority: 0.7 },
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
  { path: '/feasibility/report',       changefreq: 'monthly', priority: 0.7 },
  { path: '/installer/register',      changefreq: 'monthly', priority: 0.5 },
  { path: '/privacy-policy',          changefreq: 'yearly',  priority: 0.3 },
  { path: '/terms-of-service',        changefreq: 'yearly',  priority: 0.3 },
  { path: '/cookie-policy',           changefreq: 'yearly',  priority: 0.3 },
] as const;
