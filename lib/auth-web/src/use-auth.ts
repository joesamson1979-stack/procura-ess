import { useCallback, useEffect, useState } from 'react';
import type { AuthUser } from '@workspace/api-client-react';

export type { AuthUser };

interface AuthState {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: () => void;
  logout: () => void;
}

/**
 * Path the application is served from, without a trailing slash. Empty means
 * the domain root, which is how the Netlify deployment serves it.
 *
 * The API lives at an absolute `/api` whatever the frontend's base, so only
 * the in-app destinations — the login page and the post-logout landing — need
 * this. An app served from a sub-path (the Vite dev server mounts this one
 * under `/procura-ess`) declares it once at startup; see App.tsx.
 */
let appBasePath = '';

/** Declares the path the SPA is mounted at. Call once, before first render. */
export function setAuthBasePath(basePath: string): void {
  appBasePath = basePath.replace(/\/+$/, '');
}

/**
 * Locale segments the host app mounts sub-routers on, e.g. `['fi', 'sv']`.
 *
 * This hook cannot read the app's locale context — it is deliberately
 * router-agnostic — but the login page it navigates to exists once per locale
 * sub-router. Without the list, a visitor on `/fi/portal` who hits the auth
 * wall is sent to the default-locale `/login` and loses their language until
 * after sign-in. Declared explicitly rather than guessed from the path: a
 * two-letter first segment is not reliably a locale.
 *
 * Empty (the default) means the app has no locale prefixes, which is correct
 * for a single-language app and leaves the previous behaviour untouched.
 */
let appLocalePrefixes: readonly string[] = [];

/**
 * Declares the locale prefixes the SPA mounts sub-routers on, excluding the
 * default locale, which is served unprefixed. Call once, before first render.
 */
export function setAuthLocalePrefixes(prefixes: readonly string[]): void {
  appLocalePrefixes = prefixes.map((prefix) => prefix.replace(/^\/+|\/+$/g, '')).filter(Boolean);
}

/**
 * Builds the URL that sends a visitor to the login page and back again.
 *
 * Exported for tests; `login()` calls it with the live `window.location`.
 *
 * The locale segment of the current path is carried onto the login page, so
 * `/fi/portal` bounces to `/fi/login` rather than the default-locale `/login`.
 * `returnTo` keeps the full original path, locale prefix included, so the
 * post-sign-in landing is the page the visitor actually asked for.
 */
export function buildLoginUrl(options: {
  pathname: string;
  search: string;
  basePath: string;
  localePrefixes: readonly string[];
}): string {
  const { pathname, search, basePath, localePrefixes } = options;

  // The part of the path below the app's mount point — where a locale segment,
  // if there is one, is the first thing.
  const inApp = basePath && pathname.startsWith(basePath) ? pathname.slice(basePath.length) : pathname;
  const firstSegment = inApp.split('/')[1] ?? '';
  const localeSegment = localePrefixes.includes(firstSegment) ? `/${firstSegment}` : '';

  const returnTo = encodeURIComponent(pathname + search);
  return `${basePath}${localeSegment}/login?returnTo=${returnTo}`;
}

export function useAuth(): AuthState {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    fetch('/api/auth/user', { credentials: 'include' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<{ user: AuthUser | null }>;
      })
      .then((data) => {
        if (!cancelled) {
          setUser(data.user ?? null);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setUser(null);
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  /**
   * Sends the visitor to the application's own login page, remembering where
   * they were so it can put them back. A full navigation rather than a router
   * push, because this hook is router-agnostic and the login page needs to be
   * reachable from anywhere in the app.
   */
  const login = useCallback(() => {
    window.location.href = buildLoginUrl({
      pathname: window.location.pathname,
      search: window.location.search,
      basePath: appBasePath,
      localePrefixes: appLocalePrefixes,
    });
  }, []);

  /**
   * Destroys the server-side session, then lands on the app root. The reload
   * is deliberate: it drops every cached query and component holding the
   * signed-in user, which a client-side route change would not.
   *
   * The navigation happens whether or not the POST succeeded — leaving someone
   * sitting on a page that still looks signed in is the worse failure.
   */
  const logout = useCallback(() => {
    void fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
      .catch(() => undefined)
      .finally(() => {
        window.location.href = `${appBasePath}/`;
      });
  }, []);

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
    login,
    logout,
  };
}
