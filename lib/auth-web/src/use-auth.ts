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
    const returnTo = window.location.pathname + window.location.search;
    window.location.href = `${appBasePath}/login?returnTo=${encodeURIComponent(returnTo)}`;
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
