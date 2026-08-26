/**
 * PageMeta — declarative head management for a CSR Vite app.
 * Sets title, description, canonical, hreflang (ACTIVE_LOCALES only),
 * Open Graph, Twitter card, and optional JSON-LD structured data.
 *
 * Rules:
 * - Idempotent: updates existing tags in-place rather than duplicating them.
 * - JSON-LD is cleaned up when the component unmounts (prevents stale schema
 *   persisting across SPA route changes).
 * - hreflang only emitted for ACTIVE_LOCALES to avoid duplicate-content
 *   signals from untranslated locale paths.
 */
import { useEffect } from 'react';
import { useLocale } from '@/lib/locale-context';
import {
  ACTIVE_LOCALES, HREFLANG_VALUES, OG_LOCALES,
  canonicalUrl as buildCanonical, hreflangAlternates,
} from '@/lib/locale';

const SITE_URL = 'https://procuraess.fi';
const SITE_NAME = 'PROCURA-ESS';
const SOCIAL_CARD_URL = `${SITE_URL}/brand/social/procuraess-social-card-1200x630.png`;

// ── DOM helpers ───────────────────────────────────────────────────────────────

function setMeta(name: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('name', name);
    document.head.appendChild(el);
  }
  el.content = content;
}

function setOg(property: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[property="${property}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('property', property);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setLink(rel: string, href: string, extra?: Record<string, string>) {
  const attrStr = extra
    ? Object.entries(extra).map(([k, v]) => `[${k}="${v}"]`).join('')
    : '';
  let el = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]${attrStr}`);
  if (!el) {
    el = document.createElement('link');
    el.rel = rel;
    if (extra) Object.entries(extra).forEach(([k, v]) => el!.setAttribute(k, v));
    document.head.appendChild(el);
  }
  el.href = href;
}

/** Remove all hreflang alternate links — called before writing fresh ones. */
function clearHreflangLinks() {
  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(el => el.remove());
}

function upsertJsonLd(data: object | object[]) {
  let el = document.querySelector<HTMLScriptElement>('script[data-procura-ld]');
  if (!el) {
    el = document.createElement('script');
    el.type = 'application/ld+json';
    el.setAttribute('data-procura-ld', '1');
    document.head.appendChild(el);
  }
  const arr = Array.isArray(data) ? data : [data];
  // Never let user-managed profile/resource text terminate the script element.
  el.textContent = JSON.stringify(arr.length === 1 ? arr[0] : arr)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function removeJsonLd() {
  document.querySelector('script[data-procura-ld]')?.remove();
}

// ── Component ─────────────────────────────────────────────────────────────────

export interface PageMetaProps {
  title: string;
  description: string;
  ogType?: 'website' | 'article';
  /** Set to true for private/auth-gated pages. Omits from sitemap by convention. */
  noindex?: boolean;
  /** JSON-LD structured data — Organization, WebSite, BreadcrumbList, Article, etc. */
  jsonLd?: object | object[];
}

export function PageMeta({
  title,
  description,
  ogType = 'website',
  noindex = false,
  jsonLd,
}: PageMetaProps) {
  const { locale } = useLocale();
  const brandedTitle = title.replace('Procura ESS™', SITE_NAME).replace('Procura ESS', SITE_NAME);

  // Stringify jsonLd for stable dep comparison — prevents stale schema when
  // navigating between articles or pages with dynamic schema objects.
  const jsonLdString = jsonLd ? JSON.stringify(jsonLd) : null;

  useEffect(() => {
    // ── Canonical path ────────────────────────────────────────────────────────
    const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
    const raw = window.location.pathname;
    const stripped = basePath ? raw.slice(basePath.length) || '/' : raw;
    const canonical = buildCanonical(stripped, SITE_URL);
    const alts = hreflangAlternates(stripped, SITE_URL);

    // ── Title & basic meta ───────────────────────────────────────────────────
    document.title = brandedTitle;
    setMeta('description', description);
    setMeta('robots', noindex ? 'noindex, nofollow' : 'index, follow');

    // ── Open Graph ───────────────────────────────────────────────────────────
    setOg('og:title', brandedTitle);
    setOg('og:description', description);
    setOg('og:type', ogType);
    setOg('og:url', canonical);
    setOg('og:site_name', SITE_NAME);
    setOg('og:locale', OG_LOCALES[locale]);
    setOg('og:image', SOCIAL_CARD_URL);

    // ── Twitter / X card ─────────────────────────────────────────────────────
    setMeta('twitter:card', 'summary_large_image');
    setMeta('twitter:title', brandedTitle);
    setMeta('twitter:description', description);
    setMeta('twitter:image', SOCIAL_CARD_URL);

    // ── Canonical ────────────────────────────────────────────────────────────
    setLink('canonical', canonical);

    // ── Hreflang alternates (ACTIVE_LOCALES only) ─────────────────────────────
    // Clear stale links before writing fresh ones to prevent accumulation.
    clearHreflangLinks();
    alts.forEach(({ hreflang, href }) => setLink('alternate', href, { hreflang }));

    // ── JSON-LD structured data ───────────────────────────────────────────────
    if (jsonLdString) {
      upsertJsonLd(JSON.parse(jsonLdString));
    } else {
      // Remove stale schema from a previous page that provided JSON-LD.
      removeJsonLd();
    }

    // Cleanup: remove JSON-LD when this PageMeta unmounts (SPA navigation).
    return () => { removeJsonLd(); };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brandedTitle, description, locale, noindex, ogType, jsonLdString]);

  return null;
}

// ── Reusable structured-data builders ────────────────────────────────────────

/** schema.org Organization for PROCURA-ESS. */
export function organizationLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'ProcuraESS',
    url: SITE_URL,
    logo: `${SITE_URL}/logo.svg`,
    description:
      "Finland's independent battery energy storage procurement and feasibility platform.",
    areaServed: { '@type': 'Country', name: 'Finland' },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      // Customer support languages (operational) — separate from UI locales
      availableLanguage: ['English', 'Finnish'],
    },
  };
}

/** schema.org WebSite for PROCURA-ESS. inLanguage reflects ACTIVE_LOCALES. */
export function websiteLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    // BCP-47 tags for all actively translated locales
    inLanguage: ACTIVE_LOCALES.map(l => HREFLANG_VALUES[l]),
  };
}

/** schema.org BreadcrumbList for article and section pages. */
export function breadcrumbLd(
  items: Array<{ name: string; href?: string }>,
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      ...(item.href ? { item: `${SITE_URL}${item.href}` } : {}),
    })),
  };
}
