/**
 * analytics.ts — GDPR-safe GA4 consent-first wrapper
 *
 * Design rules:
 * - Default consent: null (undecided) — GA is NOT loaded.
 * - GA4 script is dynamically injected ONLY after explicit user grant.
 * - Consent Mode v2 defaults deny all storage signals at startup.
 * - page_view is fired manually (send_page_view: false) to prevent
 *   double-counting in a SPA — the usePageViewTracking hook in App.tsx owns navigation.
 * - trackEvent / trackPageView are safe no-ops when consent is absent.
 * - No PII, email, form values, or file names are ever passed to gtag.
 */

export const GA_MEASUREMENT_ID = "G-HQN9RQ0RBW";
export const CONSENT_KEY       = "procura_analytics_consent";

export type ConsentState = "granted" | "rejected" | null;

// ── Module-level singleton state ─────────────────────────────────────────────
let _ga4Loaded     = false;
let _consentState: ConsentState = null;
const _listeners   = new Set<(state: ConsentState) => void>();

function _notify(): void {
  _listeners.forEach(fn => fn(_consentState));
}

// ── localStorage persistence ─────────────────────────────────────────────────
export function readStoredConsent(): ConsentState {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    if (v === "granted" || v === "rejected") return v;
  } catch { /* SSR / private browsing */ }
  return null;
}

function _persist(state: ConsentState): void {
  try {
    if (state === null) localStorage.removeItem(CONSENT_KEY);
    else localStorage.setItem(CONSENT_KEY, state);
  } catch { /* ignore */ }
}

// ── gtag plumbing ─────────────────────────────────────────────────────────────
declare global {
  interface Window {
    dataLayer: unknown[];
    gtag: (...args: unknown[]) => void;
  }
}

function _ensureGtag(): void {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer ?? [];
  if (!window.gtag) {
    // Must be a plain function assignment — arrow functions break gtag
    window.gtag = function gtag(...args: unknown[]) {
      (window.dataLayer as unknown[]).push(args);
    };
  }
}

function _gtag(...args: unknown[]): void {
  _ensureGtag();
  if (typeof window !== "undefined") window.gtag(...args);
}

function _loadScript(currentPath?: string): void {
  if (_ga4Loaded || typeof document === "undefined") return;
  _ga4Loaded = true;

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  document.head.appendChild(script);

  // Configure — send_page_view:false so SPA hook fires events, not the library.
  // No Google Ads, remarketing, or ad personalisation signals.
  _gtag("js", new Date());
  _gtag("config", GA_MEASUREMENT_ID, {
    send_page_view:                   false,
    allow_google_signals:             false,
    allow_ad_personalization_signals: false,
  });

  // Queue initial page view — processes once the script loads.
  if (currentPath) {
    _gtag("event", "page_view", {
      page_path:     currentPath,
      page_location: typeof window !== "undefined" ? window.location.href : currentPath,
    });
  }
}

// ── Bootstrap — call once at app startup (before any component renders) ──────
export function initAnalytics(): void {
  _ensureGtag();

  // Consent Mode v2: deny all non-essential signals by default.
  _gtag("consent", "default", {
    analytics_storage:  "denied",
    ad_storage:         "denied",
    ad_user_data:       "denied",
    ad_personalization: "denied",
    wait_for_update:    500,
  });

  // Restore a previously saved preference.
  const stored = readStoredConsent();
  _consentState = stored;

  if (stored === "granted") {
    _gtag("consent", "update", { analytics_storage: "granted" });
    _loadScript(
      typeof window !== "undefined" ? window.location.pathname : undefined
    );
  }
}

// ── Public API ────────────────────────────────────────────────────────────────
export function getConsentState(): ConsentState {
  return _consentState;
}

/**
 * Grant analytics consent.
 * Loads GA4 script if not already loaded and queues a page_view for
 * the current path so the initial visit is counted once.
 */
export function grantAnalytics(currentPath?: string): void {
  _consentState = "granted";
  _persist("granted");
  _gtag("consent", "update", { analytics_storage: "granted" });
  _loadScript(currentPath);
  _notify();
}

/**
 * Revoke analytics consent.
 * Updates consent mode signal — GA will not store or process data while denied.
 * The script stays loaded (required by Consent Mode v2) but sends no data.
 */
export function revokeAnalytics(): void {
  _consentState = "rejected";
  _persist("rejected");
  _gtag("consent", "update", { analytics_storage: "denied" });
  _notify();
}

/** Subscribe to consent state changes. Returns an unsubscribe function. */
export function subscribeToConsent(fn: (state: ConsentState) => void): () => void {
  _listeners.add(fn);
  return () => _listeners.delete(fn);
}

// ── SPA page-view tracking ────────────────────────────────────────────────────
/**
 * Fire a GA4 page_view event. Safe to call anytime:
 * - No-ops when consent is not granted.
 * - No-ops when GA script has not been loaded.
 */
export function trackPageView(path: string): void {
  if (_consentState !== "granted" || !_ga4Loaded) return;
  _gtag("event", "page_view", {
    page_path:     path,
    page_location: typeof window !== "undefined" ? window.location.href : path,
  });
}

// ── Funnel events — all parameters are non-PII categorical values ─────────────
export type FunnelEvent =
  | { name: "calculator_view";                 params: { calculator_type: "residential" | "commercial" | "industrial" } }
  | { name: "feasibility_report_view";         params?: Record<string, never> }
  | { name: "rfq_started";                     params: { rfq_type: "residential" | "commercial" } }
  | { name: "rfq_submitted";                   params: { rfq_type: "residential" | "commercial" } }
  | { name: "language_changed";                params: { locale: string } }
  | { name: "installer_application_started";   params?: Record<string, never> }
  | { name: "installer_application_submitted"; params?: Record<string, never> }
  | { name: "interval_upload_started";         params?: Record<string, never> }
  | { name: "interval_upload_completed";       params?: Record<string, never> };

/**
 * Fire a named funnel event. No-ops when consent is absent.
 * NEVER pass PII, email addresses, file names, or form field values.
 */
export function trackEvent(event: FunnelEvent): void {
  if (_consentState !== "granted") return;
  _gtag("event", event.name, event.params ?? {});
}

// ── Test-only reset ───────────────────────────────────────────────────────────
/** @internal — exposed only for unit tests; do not call in production code. */
export function _resetForTesting(): void {
  _ga4Loaded   = false;
  _consentState = null;
  _listeners.clear();
}
