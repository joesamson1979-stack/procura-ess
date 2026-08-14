/** Locale utilities: detection, URL helpers, hreflang. */

export const LOCALES = ['en', 'fi', 'sv', 'et', 'da'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

export const LOCALE_LABELS: Record<Locale, string> = {
  en: 'English',
  fi: 'Suomi',
  sv: 'Svenska',
  et: 'Eesti',
  da: 'Dansk',
};

/** Emoji flag shown in the language switcher. */
export const LOCALE_FLAGS: Record<Locale, string> = {
  en: '🇬🇧',
  fi: '🇫🇮',
  sv: '🇸🇪',
  et: '🇪🇪',
  da: '🇩🇰',
};

/** BCP-47 values used in <link rel="alternate" hreflang="…"> */
export const HREFLANG_VALUES: Record<Locale, string> = {
  en: 'en',
  fi: 'fi',
  sv: 'sv-FI',
  et: 'et',
  da: 'da',
};

/** OG locale strings. */
export const OG_LOCALES: Record<Locale, string> = {
  en: 'en_FI',
  fi: 'fi_FI',
  sv: 'sv_FI',
  et: 'et_EE',
  da: 'da_DK',
};

/** BCP-47 HTML lang attribute value (e.g. "sv-FI" not "sv"). */
export function htmlLang(locale: Locale): string {
  return locale === 'sv' ? 'sv-FI' : locale;
}

/** Derive canonical path (strip locale prefix). */
export function canonicalPath(pathname: string): string {
  return pathname.replace(/^\/(fi|sv|et|da)(\/|$)/, '/') || '/';
}

/** Full canonical URL (always English, no locale prefix). */
export function canonicalUrl(pathname: string, siteUrl: string): string {
  const cp = canonicalPath(pathname);
  return `${siteUrl}${cp === '/' ? '' : cp}`;
}

/** All hreflang alternate {hreflang, href} pairs for a given pathname. */
export function hreflangAlternates(
  pathname: string,
  siteUrl: string,
): Array<{ hreflang: string; href: string }> {
  const cp = canonicalPath(pathname);
  const base = cp === '/' ? '' : cp;
  const alts = LOCALES.map(locale => ({
    hreflang: HREFLANG_VALUES[locale],
    href: locale === 'en' ? `${siteUrl}${base}` : `${siteUrl}/${locale}${base}`,
  }));
  // x-default → English
  alts.push({ hreflang: 'x-default', href: `${siteUrl}${base}` });
  return alts;
}

/** Build the locale-prefixed href for a given inner path when switching locale. */
export function localePath(innerPath: string, locale: Locale, basePath: string): string {
  const path = innerPath === '/' ? '' : innerPath;
  if (locale === 'en') return `${basePath}${innerPath}`;
  return `${basePath}/${locale}${path}`;
}

/** Public routes included in the sitemap (inner paths, no locale prefix). */
export const SITEMAP_PATHS = [
  { path: '/',                        changefreq: 'weekly',  priority: 1.0 },
  { path: '/calculators/industrial',  changefreq: 'monthly', priority: 0.9 },
  { path: '/calculators/residential', changefreq: 'monthly', priority: 0.8 },
  { path: '/calculators/commercial',  changefreq: 'monthly', priority: 0.8 },
  { path: '/quote-request',           changefreq: 'monthly', priority: 0.8 },
  { path: '/knowledge',               changefreq: 'weekly',  priority: 0.7 },
  { path: '/knowledge/vpp-demand-response',        changefreq: 'monthly', priority: 0.6 },
  { path: '/knowledge/battery-sizing-guide',       changefreq: 'monthly', priority: 0.6 },
  { path: '/knowledge/battery-quality-tier-1',     changefreq: 'monthly', priority: 0.6 },
  { path: '/knowledge/battery-brands-comparison',  changefreq: 'monthly', priority: 0.6 },
  { path: '/knowledge/eu-standards-safety',        changefreq: 'monthly', priority: 0.6 },
  { path: '/knowledge/ess-glossary',               changefreq: 'monthly', priority: 0.6 },
  { path: '/knowledge/nordic-market-statistics',   changefreq: 'monthly', priority: 0.6 },
  { path: '/installer/register',      changefreq: 'monthly', priority: 0.5 },
] as const;
