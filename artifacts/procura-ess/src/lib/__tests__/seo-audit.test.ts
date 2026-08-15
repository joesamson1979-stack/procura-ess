/**
 * SEO Audit — deterministic tests for the i18n/SEO infrastructure.
 *
 * Tests:
 *   - Locale detection & URL helpers
 *   - Hreflang alternate generation
 *   - Canonical URL derivation
 *   - Sitemap path coverage and exclusion rules
 *   - Meta title uniqueness across public locales
 *   - robots.txt exclusion rules (content check)
 */
import { describe, it, expect } from 'vitest';
import {
  LOCALES,
  ACTIVE_LOCALES,
  HREFLANG_VALUES,
  canonicalPath,
  canonicalUrl,
  hreflangAlternates,
  localePath,
  SITEMAP_PATHS,
  type Locale,
} from '../locale';

const SITE = 'https://procuraess.fi';

// ── Locale utilities ──────────────────────────────────────────────────────────

describe('canonicalPath()', () => {
  it('returns / for root', () => {
    expect(canonicalPath('/')).toBe('/');
  });

  it('strips fi prefix', () => {
    expect(canonicalPath('/fi/calculators/industrial')).toBe('/calculators/industrial');
  });

  it('strips sv prefix', () => {
    expect(canonicalPath('/sv/knowledge')).toBe('/knowledge');
  });

  it('strips et prefix from root', () => {
    expect(canonicalPath('/et')).toBe('/');
  });

  it('strips da prefix', () => {
    expect(canonicalPath('/da/quote-request')).toBe('/quote-request');
  });

  it('does not strip en (no prefix)', () => {
    expect(canonicalPath('/calculators/residential')).toBe('/calculators/residential');
  });

  it('does not strip partial matches (e.g. /filter)', () => {
    // "fi" is not a path segment in "/filter"
    expect(canonicalPath('/filter')).toBe('/filter');
  });
});

describe('canonicalUrl()', () => {
  it('builds correct URL for root', () => {
    expect(canonicalUrl('/', SITE)).toBe(SITE);
  });

  it('builds correct URL for Finnish path', () => {
    expect(canonicalUrl('/fi/knowledge', SITE)).toBe(`${SITE}/knowledge`);
  });

  it('does not double-slash for root', () => {
    expect(canonicalUrl('/fi', SITE)).toBe(SITE);
  });
});

// ── Hreflang ─────────────────────────────────────────────────────────────────

describe('hreflangAlternates()', () => {
  const alts = hreflangAlternates('/fi/calculators/industrial', SITE);

  it('includes all ACTIVE_LOCALES + x-default', () => {
    // hreflangAlternates uses ACTIVE_LOCALES (not all configured locales)
    expect(alts).toHaveLength(ACTIVE_LOCALES.length + 1);
  });

  it('English alternate points to path without locale prefix', () => {
    const en = alts.find(a => a.hreflang === 'en');
    expect(en?.href).toBe(`${SITE}/calculators/industrial`);
  });

  it('Finnish alternate points to /fi/ path', () => {
    const fi = alts.find(a => a.hreflang === 'fi');
    expect(fi?.href).toBe(`${SITE}/fi/calculators/industrial`);
  });

  it('Swedish alternate uses sv-FI BCP-47 tag', () => {
    const sv = alts.find(a => a.hreflang === 'sv-FI');
    expect(sv?.href).toBe(`${SITE}/sv/calculators/industrial`);
  });

  it('x-default points to English', () => {
    const def = alts.find(a => a.hreflang === 'x-default');
    expect(def?.href).toBe(`${SITE}/calculators/industrial`);
  });

  it('home page root alts do not have trailing slash issues', () => {
    const homeAlts = hreflangAlternates('/', SITE);
    const en = homeAlts.find(a => a.hreflang === 'en');
    expect(en?.href).toBe(SITE);
    const fi = homeAlts.find(a => a.hreflang === 'fi');
    expect(fi?.href).toBe(`${SITE}/fi`);
  });
});

describe('HREFLANG_VALUES', () => {
  it('covers all configured locales (including pending-translation ones)', () => {
    for (const locale of LOCALES) {
      expect(HREFLANG_VALUES[locale]).toBeTruthy();
    }
  });

  it('Swedish uses sv-FI (Finnish-Swedish BCP-47)', () => {
    expect(HREFLANG_VALUES['sv']).toBe('sv-FI');
  });

  it('European Portuguese uses pt-PT (not pt-BR)', () => {
    expect(HREFLANG_VALUES['pt']).toBe('pt-PT');
  });

  it('ACTIVE_LOCALES is a subset of LOCALES', () => {
    for (const locale of ACTIVE_LOCALES) {
      expect(LOCALES).toContain(locale);
    }
  });
});

// ── localePath() ─────────────────────────────────────────────────────────────

describe('localePath()', () => {
  it('English path has no prefix', () => {
    expect(localePath('/calculators/industrial', 'en', '')).toBe('/calculators/industrial');
  });

  it('Finnish path gets /fi prefix', () => {
    expect(localePath('/calculators/industrial', 'fi', '')).toBe('/fi/calculators/industrial');
  });

  it('Root Finnish path is /fi', () => {
    expect(localePath('/', 'fi', '')).toBe('/fi');
  });

  it('With basePath prefix', () => {
    expect(localePath('/knowledge', 'sv', '/procura-ess')).toBe('/procura-ess/sv/knowledge');
  });
});

// ── Sitemap paths ─────────────────────────────────────────────────────────────

describe('SITEMAP_PATHS', () => {
  const paths = SITEMAP_PATHS.map(e => e.path);

  it('includes homepage', () => {
    expect(paths).toContain('/');
  });

  it('includes all three calculators', () => {
    expect(paths).toContain('/calculators/industrial');
    expect(paths).toContain('/calculators/residential');
    expect(paths).toContain('/calculators/commercial');
  });

  it('includes knowledge hub', () => {
    expect(paths).toContain('/knowledge');
  });

  it('includes installer register', () => {
    expect(paths).toContain('/installer/register');
  });

  it('does NOT include admin routes', () => {
    expect(paths.some(p => p.startsWith('/admin'))).toBe(false);
  });

  it('does NOT include portal routes', () => {
    expect(paths.some(p => p.startsWith('/portal'))).toBe(false);
  });

  it('does NOT include installer/portal', () => {
    expect(paths).not.toContain('/installer/portal');
  });

  it('does NOT include rfq/success', () => {
    expect(paths).not.toContain('/rfq/success');
  });

  it('homepage has highest priority (1.0)', () => {
    const home = SITEMAP_PATHS.find(e => e.path === '/');
    expect(home?.priority).toBe(1.0);
  });

  it('industrial calculator has higher priority than knowledge articles', () => {
    const industrial = SITEMAP_PATHS.find(e => e.path === '/calculators/industrial');
    const article = SITEMAP_PATHS.find(e => e.path === '/knowledge/ess-glossary');
    expect((industrial?.priority ?? 0) > (article?.priority ?? 0)).toBe(true);
  });
});

// ── Meta title uniqueness ─────────────────────────────────────────────────────

import en from '@/locales/en';

describe('Meta titles', () => {
  const titles = [
    en.meta.home.title,
    en.meta.calculators.industrial.title,
    en.meta.calculators.residential.title,
    en.meta.calculators.commercial.title,
    en.meta.knowledge.title,
    en.meta.rfq.title,
    en.meta.rfqSuccess.title,
    en.meta.installer.register.title,
    en.meta.installer.portal.title,
    en.meta.legal.privacy.title,
    en.meta.legal.terms.title,
    en.meta.legal.cookie.title,
  ];

  it('all public page titles are unique', () => {
    const unique = new Set(titles);
    expect(unique.size).toBe(titles.length);
  });

  it('all titles contain brand name', () => {
    for (const title of titles) {
      expect(title).toContain('Procura ESS™');
    }
  });

  it('all titles are non-empty strings', () => {
    for (const title of titles) {
      expect(typeof title).toBe('string');
      expect(title.length).toBeGreaterThan(10);
    }
  });
});

describe('Meta descriptions', () => {
  const descriptions = [
    en.meta.home.description,
    en.meta.calculators.industrial.description,
    en.meta.calculators.residential.description,
    en.meta.calculators.commercial.description,
    en.meta.knowledge.description,
    en.meta.rfq.description,
  ];

  it('all public page descriptions are unique', () => {
    const unique = new Set(descriptions);
    expect(unique.size).toBe(descriptions.length);
  });

  it('all descriptions are between 50 and 200 chars (SEO guideline)', () => {
    for (const desc of descriptions) {
      expect(desc.length).toBeGreaterThanOrEqual(50);
      expect(desc.length).toBeLessThanOrEqual(200);
    }
  });
});

// ── LOCALES completeness ──────────────────────────────────────────────────────

import fi from '@/locales/fi';
import sv from '@/locales/sv';
import et from '@/locales/et';
import da from '@/locales/da';

describe('Translation coverage — nav keys', () => {
  const navKeys = ['solutions', 'howItWorks', 'learn', 'calculate', 'ciFeasibility', 'forInstallers', 'installerLogin', 'myQuotes', 'getAQuote'] as const;

  // Phase-1 locales with at least partial nav translations
  for (const locale of ['fi', 'sv', 'et', 'da'] as const) {
    const translation = { fi, sv, et, da }[locale];
    it(`${locale} has all nav keys`, () => {
      for (const key of navKeys) {
        expect((translation.nav as Record<string, string>)?.[key]).toBeTruthy();
      }
    });
  }
});

describe('Translation coverage — meta home', () => {
  for (const [locale, translation] of [['fi', fi], ['sv', sv], ['et', et], ['da', da]] as const) {
    it(`${locale} has translated home meta title`, () => {
      const meta = translation.meta as { home?: { title?: string } } | undefined;
      expect(meta?.home?.title).toBeTruthy();
    });
  }
});

describe('Translation coverage — portal keys', () => {
  for (const [locale, translation] of [['fi', fi], ['sv', sv], ['et', et], ['da', da]] as const) {
    it(`${locale} has portal.header.h1`, () => {
      const portal = (translation as any).portal;
      expect(portal?.header?.h1).toBeTruthy();
    });
  }
});

describe('Translation coverage — residential RFQ form keys', () => {
  for (const [locale, translation] of [['fi', fi], ['sv', sv], ['et', et], ['da', da]] as const) {
    it(`${locale} has rfq.residential.form.header.h1`, () => {
      const form = (translation as any).rfq?.residential?.form;
      expect(form?.header?.h1).toBeTruthy();
    });
    it(`${locale} has rfq.residential.form.step8.basedOn`, () => {
      const form = (translation as any).rfq?.residential?.form;
      expect(form?.step8?.basedOn).toBeTruthy();
    });
    it(`${locale} has rfq.residential.form.step9.noDocuments`, () => {
      const form = (translation as any).rfq?.residential?.form;
      expect(form?.step9?.noDocuments).toBeTruthy();
    });
  }
});
