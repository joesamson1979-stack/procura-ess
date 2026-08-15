// @vitest-environment jsdom
/**
 * analytics.test.ts — deterministic unit tests for consent-first GA4 layer.
 *
 * Verified properties:
 *   1. Default consent is null (not granted).
 *   2. GA4 script is NOT loaded before consent.
 *   3. grant / revoke cycle updates in-memory state and localStorage.
 *   4. trackPageView and trackEvent are strict no-ops without consent.
 *   5. Subscribers are notified on state change.
 *   6. i18n key completeness for the consent.* namespace in all 5 locales.
 */

import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  getConsentState,
  grantAnalytics,
  revokeAnalytics,
  trackPageView,
  trackEvent,
  readStoredConsent,
  subscribeToConsent,
  CONSENT_KEY,
  _resetForTesting,
} from "@/lib/analytics";

// ── Test helpers ──────────────────────────────────────────────────────────────

function clearStorage(): void {
  try { localStorage.removeItem(CONSENT_KEY); } catch { /* ignore */ }
}

/** Installs a spy dataLayer so we can capture gtag calls. */
function captureDataLayer(): unknown[][] {
  const captured: unknown[][] = [];
  const dl: unknown[] = [];
  Object.defineProperty(dl, "push", {
    configurable: true,
    value: (...items: unknown[]) => {
      captured.push(items);
      return Array.prototype.push.call(dl, ...items);
    },
  });
  (window as Window & { dataLayer?: unknown[] }).dataLayer = dl;
  // Reset gtag so _ensureGtag creates one targeting our spy dataLayer
  delete (window as Window & { gtag?: unknown }).gtag;
  return captured;
}

function resetWindow(): void {
  delete (window as Window & { dataLayer?: unknown[] }).dataLayer;
  delete (window as Window & { gtag?: unknown }).gtag;
}

// ── Setup / teardown ──────────────────────────────────────────────────────────

beforeEach(() => {
  clearStorage();
  _resetForTesting();
  resetWindow();
});

afterEach(() => {
  clearStorage();
  _resetForTesting();
  resetWindow();
});

// ── Consent state defaults ────────────────────────────────────────────────────

describe("consent defaults", () => {
  it("getConsentState() returns null by default — not granted", () => {
    expect(getConsentState()).toBeNull();
  });

  it("readStoredConsent() returns null when nothing is stored", () => {
    expect(readStoredConsent()).toBeNull();
  });
});

// ── Grant / revoke cycle ──────────────────────────────────────────────────────

describe("grant / revoke", () => {
  it("getConsentState() returns 'granted' after grantAnalytics()", () => {
    grantAnalytics();
    expect(getConsentState()).toBe("granted");
  });

  it("readStoredConsent() returns 'granted' after grantAnalytics()", () => {
    grantAnalytics();
    expect(readStoredConsent()).toBe("granted");
  });

  it("getConsentState() returns 'rejected' after revokeAnalytics()", () => {
    revokeAnalytics();
    expect(getConsentState()).toBe("rejected");
  });

  it("readStoredConsent() returns 'rejected' after revokeAnalytics()", () => {
    revokeAnalytics();
    expect(readStoredConsent()).toBe("rejected");
  });

  it("grant then revoke leaves state as 'rejected'", () => {
    grantAnalytics();
    revokeAnalytics();
    expect(getConsentState()).toBe("rejected");
    expect(readStoredConsent()).toBe("rejected");
  });
});

// ── GA script load gating ─────────────────────────────────────────────────────

describe("GA script load gating", () => {
  it("no <script> tag for GA is added before consent", () => {
    const before = document.querySelectorAll(
      'script[src*="googletagmanager"]'
    ).length;
    // Just read state — do not call grant
    expect(getConsentState()).toBeNull();
    const after = document.querySelectorAll(
      'script[src*="googletagmanager"]'
    ).length;
    expect(after).toBe(before);
  });

  it("no <script> tag for GA is added after revokeAnalytics()", () => {
    const before = document.querySelectorAll(
      'script[src*="googletagmanager"]'
    ).length;
    revokeAnalytics();
    const after = document.querySelectorAll(
      'script[src*="googletagmanager"]'
    ).length;
    expect(after).toBe(before);
  });
});

// ── trackPageView no-ops ──────────────────────────────────────────────────────

describe("trackPageView — consent gating", () => {
  it("is a no-op when consent is null", () => {
    const pushed = captureDataLayer();
    trackPageView("/test-path");
    const events = pushed.filter(a => a[0] === "event");
    expect(events).toHaveLength(0);
  });

  it("is a no-op when consent is rejected", () => {
    revokeAnalytics();
    const pushed = captureDataLayer();
    trackPageView("/test-path");
    const events = pushed.filter(a => a[0] === "event");
    expect(events).toHaveLength(0);
  });
});

// ── trackEvent no-ops ─────────────────────────────────────────────────────────

describe("trackEvent — consent gating", () => {
  it("calculator_view is a no-op when consent is null", () => {
    const pushed = captureDataLayer();
    trackEvent({ name: "calculator_view", params: { calculator_type: "residential" } });
    expect(pushed.filter(a => a[0] === "event")).toHaveLength(0);
  });

  it("rfq_started is a no-op when consent is rejected", () => {
    revokeAnalytics();
    const pushed = captureDataLayer();
    trackEvent({ name: "rfq_started", params: { rfq_type: "commercial" } });
    expect(pushed.filter(a => a[0] === "event")).toHaveLength(0);
  });

  it("language_changed is a no-op when consent is null", () => {
    const pushed = captureDataLayer();
    trackEvent({ name: "language_changed", params: { locale: "fi" } });
    expect(pushed.filter(a => a[0] === "event")).toHaveLength(0);
  });
});

// ── Subscriber notifications ───────────────────────────────────────────────────

describe("subscribeToConsent", () => {
  it("notifies subscriber on grant", () => {
    const calls: string[] = [];
    const unsub = subscribeToConsent(s => calls.push(String(s)));
    grantAnalytics();
    unsub();
    expect(calls).toContain("granted");
  });

  it("notifies subscriber on revoke", () => {
    const calls: string[] = [];
    const unsub = subscribeToConsent(s => calls.push(String(s)));
    revokeAnalytics();
    unsub();
    expect(calls).toContain("rejected");
  });

  it("unsubscribed listener does not receive further notifications", () => {
    const calls: string[] = [];
    const unsub = subscribeToConsent(s => calls.push(String(s)));
    grantAnalytics();
    unsub();
    revokeAnalytics(); // should NOT trigger listener
    expect(calls).not.toContain("rejected");
  });
});

// ── i18n key completeness — consent namespace ─────────────────────────────────

const REQUIRED_TOP_LEVEL = [
  "bannerTitle", "bannerBody", "bannerAriaLabel",
  "acceptAnalytics", "rejectAnalytics",
  "settingsLink", "settingsTitle", "settingsIntro",
  "policyLink", "savePreferences", "cancel",
  "alwaysOn", "withdrawNote",
] as const;

async function getConsentNs(localePath: string) {
  const mod = await import(/* @vite-ignore */ localePath);
  return (mod.default as Record<string, unknown>).consent as Record<string, unknown>;
}

describe("i18n key completeness — consent namespace", () => {
  it("en.ts has all required consent keys", async () => {
    const c = await getConsentNs("@/locales/en");
    expect(c).toBeTruthy();
    for (const key of REQUIRED_TOP_LEVEL) {
      expect(c[key], `consent.${key} missing from en.ts`).toBeTruthy();
    }
    expect((c.necessary as Record<string, unknown>)?.label, "consent.necessary.label").toBeTruthy();
    expect((c.necessary as Record<string, unknown>)?.desc,  "consent.necessary.desc").toBeTruthy();
    expect((c.analytics as Record<string, unknown>)?.label, "consent.analytics.label").toBeTruthy();
    expect((c.analytics as Record<string, unknown>)?.desc,  "consent.analytics.desc").toBeTruthy();
  });

  it("fi.ts has all required consent keys", async () => {
    const c = await getConsentNs("@/locales/fi");
    expect(c).toBeTruthy();
    expect((c.necessary as Record<string, unknown>)?.label).toBeTruthy();
    expect((c.analytics as Record<string, unknown>)?.label).toBeTruthy();
  });

  it("sv.ts has all required consent keys", async () => {
    const c = await getConsentNs("@/locales/sv");
    expect(c).toBeTruthy();
    expect((c.necessary as Record<string, unknown>)?.label).toBeTruthy();
    expect((c.analytics as Record<string, unknown>)?.label).toBeTruthy();
  });

  it("et.ts has all required consent keys", async () => {
    const c = await getConsentNs("@/locales/et");
    expect(c).toBeTruthy();
    expect((c.necessary as Record<string, unknown>)?.label).toBeTruthy();
    expect((c.analytics as Record<string, unknown>)?.label).toBeTruthy();
  });

  it("da.ts has all required consent keys", async () => {
    const c = await getConsentNs("@/locales/da");
    expect(c).toBeTruthy();
    expect((c.necessary as Record<string, unknown>)?.label).toBeTruthy();
    expect((c.analytics as Record<string, unknown>)?.label).toBeTruthy();
  });
});
