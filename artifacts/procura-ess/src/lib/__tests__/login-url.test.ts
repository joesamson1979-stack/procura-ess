/**
 * The login URL `useAuth().login()` navigates to.
 *
 * The app mounts one locale sub-router per non-default locale (see App.tsx),
 * and each of them has its own /login route. Before this was fixed, the auth
 * wall sent everyone to the unprefixed, default-locale /login, so a Finnish
 * visitor on /fi/portal came back to an English page.
 *
 * `buildLoginUrl` is the pure part of `login()`: the hook passes it the live
 * `window.location` and the two values App.tsx declares at startup.
 */
import { describe, it, expect } from 'vitest';
import { buildLoginUrl } from '@workspace/auth-web';

import { LOCALES, DEFAULT_LOCALE } from '@/lib/locale';

/** Exactly what App.tsx hands to setAuthLocalePrefixes(). */
const localePrefixes = LOCALES.filter((locale) => locale !== DEFAULT_LOCALE);

/** Served from the domain root, as the Netlify deployment is. */
function atRoot(pathname: string, search = '') {
  return buildLoginUrl({ pathname, search, basePath: '', localePrefixes });
}

/** Served from a sub-path, as the Vite dev server mounts this app. */
function underBase(pathname: string, search = '') {
  return buildLoginUrl({ pathname, search, basePath: '/procura-ess', localePrefixes });
}

describe('buildLoginUrl — locale prefix', () => {
  it('keeps the locale segment so a Finnish visitor lands on the Finnish login page', () => {
    expect(atRoot('/fi/portal')).toBe('/fi/login?returnTo=%2Ffi%2Fportal');
  });

  it('leaves the default locale unprefixed', () => {
    expect(atRoot('/portal')).toBe('/login?returnTo=%2Fportal');
  });

  it('handles every locale the app mounts a sub-router for', () => {
    for (const locale of localePrefixes) {
      expect(atRoot(`/${locale}/admin/rfqs`)).toBe(
        `/${locale}/login?returnTo=%2F${locale}%2Fadmin%2Frfqs`,
      );
    }
  });

  it('treats a locale-only path as that locale', () => {
    expect(atRoot('/sv')).toBe('/sv/login?returnTo=%2Fsv');
    expect(atRoot('/sv/')).toBe('/sv/login?returnTo=%2Fsv%2F');
  });

  it('does not mistake a first segment that merely looks like a locale', () => {
    // No sub-router is mounted on /xx, and `en` is served unprefixed.
    expect(atRoot('/xx/portal')).toBe('/login?returnTo=%2Fxx%2Fportal');
    expect(atRoot('/en/portal')).toBe('/login?returnTo=%2Fen%2Fportal');
  });

  it('does not mistake a route whose name starts with a locale code', () => {
    expect(atRoot('/feasibility/report')).toBe('/login?returnTo=%2Ffeasibility%2Freport');
    expect(atRoot('/installer/portal')).toBe('/login?returnTo=%2Finstaller%2Fportal');
  });

  it('falls back to the unprefixed login page when no locales are declared', () => {
    expect(
      buildLoginUrl({ pathname: '/fi/portal', search: '', basePath: '', localePrefixes: [] }),
    ).toBe('/login?returnTo=%2Ffi%2Fportal');
  });
});

describe('buildLoginUrl — base path', () => {
  it('places the locale segment after the app base, not before it', () => {
    expect(underBase('/procura-ess/fi/portal')).toBe(
      '/procura-ess/fi/login?returnTo=%2Fprocura-ess%2Ffi%2Fportal',
    );
  });

  it('keeps the base path for the default locale', () => {
    expect(underBase('/procura-ess/admin')).toBe(
      '/procura-ess/login?returnTo=%2Fprocura-ess%2Fadmin',
    );
  });

  it('does not read a locale out of the base path itself', () => {
    // `/fi` here is the app's mount point, not a locale sub-router.
    expect(
      buildLoginUrl({ pathname: '/fi/portal', search: '', basePath: '/fi', localePrefixes }),
    ).toBe('/fi/login?returnTo=%2Ffi%2Fportal');
  });
});

describe('buildLoginUrl — returnTo', () => {
  it('carries the query string through, encoded', () => {
    expect(atRoot('/fi/quote-request', '?type=commercial')).toBe(
      '/fi/login?returnTo=%2Ffi%2Fquote-request%3Ftype%3Dcommercial',
    );
  });

  it('encodes a returnTo that would otherwise break out of the parameter', () => {
    const url = atRoot('/portal', '?next=/admin&x=1#frag');
    expect(url.startsWith('/login?returnTo=')).toBe(true);
    // One parameter only: nothing in returnTo is readable as another.
    expect(new URL(url, 'https://example.test').searchParams.get('returnTo')).toBe(
      '/portal?next=/admin&x=1#frag',
    );
  });

  it('returns to the root when the visitor was already at it', () => {
    expect(atRoot('/')).toBe('/login?returnTo=%2F');
  });
});
