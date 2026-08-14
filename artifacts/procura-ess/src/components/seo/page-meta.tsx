/**
 * PageMeta — declarative head management for a CSR Vite app.
 * Sets title, description, canonical, hreflang, OG, Twitter, and optional JSON-LD.
 * Idempotent: updates existing tags in-place rather than duplicating them.
 */
import { useEffect } from 'react';
import { useLocale } from '@/lib/locale-context';
import {
  LOCALES, HREFLANG_VALUES, OG_LOCALES,
  canonicalUrl as buildCanonical, hreflangAlternates,
} from '@/lib/locale';

const SITE_URL = 'https://procuraess.fi';
const SITE_NAME = 'Procura ESS™';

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

function upsertJsonLd(data: object | object[]) {
  let el = document.querySelector<HTMLScriptElement>('script[data-procura-ld]');
  if (!el) {
    el = document.createElement('script');
    el.type = 'application/ld+json';
    el.setAttribute('data-procura-ld', '1');
    document.head.appendChild(el);
  }
  const arr = Array.isArray(data) ? data : [data];
  el.textContent = JSON.stringify(arr.length === 1 ? arr[0] : arr);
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

  useEffect(() => {
    // Resolve canonical path (strip basePath + locale prefix)
    const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
    const raw = window.location.pathname;
    const stripped = basePath ? raw.slice(basePath.length) || '/' : raw;
    const canonical = buildCanonical(stripped, SITE_URL);
    const alts = hreflangAlternates(stripped, SITE_URL);

    // ── Title & basic meta ───────────────────────────────────────────────────
    document.title = title;
    setMeta('description', description);
    setMeta('robots', noindex ? 'noindex, nofollow' : 'index, follow');

    // ── Open Graph ───────────────────────────────────────────────────────────
    setOg('og:title', title);
    setOg('og:description', description);
    setOg('og:type', ogType);
    setOg('og:url', canonical);
    setOg('og:site_name', SITE_NAME);
    setOg('og:locale', OG_LOCALES[locale]);

    // ── Twitter / X card ─────────────────────────────────────────────────────
    setMeta('twitter:card', 'summary_large_image');
    setMeta('twitter:title', title);
    setMeta('twitter:description', description);

    // ── Canonical ────────────────────────────────────────────────────────────
    setLink('canonical', canonical);

    // ── Hreflang alternates ───────────────────────────────────────────────────
    alts.forEach(({ hreflang, href }) =>
      setLink('alternate', href, { hreflang }),
    );

    // ── JSON-LD ───────────────────────────────────────────────────────────────
    if (jsonLd) upsertJsonLd(jsonLd);
  }, [title, description, locale, noindex, ogType]);

  return null;
}

// ── Reusable structured-data builders ────────────────────────────────────────

export function organizationLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Procura ESS™',
    url: SITE_URL,
    logo: `${SITE_URL}/logo.svg`,
    description:
      "Finland's independent battery energy storage procurement and feasibility platform.",
    areaServed: 'FI',
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      availableLanguage: ['English', 'Finnish'],
    },
  };
}

export function websiteLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: ['en', 'fi', 'sv', 'et', 'da'],
  };
}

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
