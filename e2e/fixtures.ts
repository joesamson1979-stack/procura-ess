/**
 * Shared E2E utilities: session reading, cookie helpers, API helpers.
 *
 * Import from test files as:
 *   import { getSessions, sidCookie, authHeaders } from '../fixtures';
 */

import { readFileSync } from "node:fs";

// ── Types ─────────────────────────────────────────────────────────────────────

export type E2ESessionData = {
  sid: string;
  userId: string;
  email: string;
};

export type E2ESessions = {
  runId: string;
  customer: E2ESessionData;
  admin: E2ESessionData;
  /** Used by tests 04 + 06-A */
  installer: E2ESessionData;
  /** Used by tests 05 + 06-B */
  installer2: E2ESessionData;
  nonadmin: E2ESessionData;
  /** DB-seeded records — bypass rate-limited public endpoints */
  seeded: {
    installerAppId: number;
    installer2AppId: number;
    rfqId04: number;
  };
};

// ── Session reader ─────────────────────────────────────────────────────────────

let _cache: E2ESessions | null = null;

/** Returns the sessions written by global-setup.ts. Cached after first read. */
export function getSessions(): E2ESessions {
  if (!_cache) {
    _cache = JSON.parse(readFileSync("/tmp/procura-e2e-sessions.json", "utf-8"));
  }
  return _cache!;
}

// ── Cookie helpers ─────────────────────────────────────────────────────────────

/**
 * Returns a cookies array suitable for BrowserContext.addCookies().
 * Sets the `sid` cookie on localhost so the authMiddleware picks it up.
 */
export function sidCookie(sid: string) {
  return [
    {
      name: "sid",
      value: sid,
      // url covers both http and https on localhost
      url: "http://localhost:80",
      path: "/",
    },
  ];
}

/**
 * Returns headers suitable for APIRequestContext fetch calls, setting the
 * `sid` cookie so the API server's authMiddleware authenticates the request.
 */
export function authHeaders(sid: string): Record<string, string> {
  return { Cookie: `sid=${sid}` };
}

// ── URL constants ─────────────────────────────────────────────────────────────

/** Proxy root — all tests use this as baseURL in playwright.config.ts */
export const ROOT = "http://localhost:80";

/** API prefix */
export const API = "/api";

/** Frontend prefix (procura-ess artifact path) */
export const FE = "/procura-ess";
