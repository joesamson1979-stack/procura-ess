---
name: GA4 Consent Architecture
description: How the GDPR-compliant GA4 integration is structured — consent gating, Consent Mode v2, SPA page tracking, funnel events, and test setup.
---

## Core module: `artifacts/procura-ess/src/lib/analytics.ts`

Single-file consent store + gtag wrapper. Module-level singleton. Key points:

- `CONSENT_KEY = "procura_analytics_consent"` — localStorage key for persistence
- `ConsentState = "granted" | "rejected" | null`
- `initAnalytics()` — call once at app startup (module level in App.tsx); sets Consent Mode v2 defaults (`analytics_storage: "denied"` etc.) and restores persisted consent
- `grantAnalytics(currentPath?)` — sets state, persists, updates Consent Mode signal, loads GA4 script, fires initial page_view
- `revokeAnalytics()` — sets state, persists, denies Consent Mode; script stays loaded (CM v2 requirement)
- `trackPageView(path)` — no-ops unless `_consentState === "granted" && _ga4Loaded`
- `trackEvent(FunnelEvent)` — no-ops unless consent granted; all params are non-PII categoricals
- `_resetForTesting()` — exported only for unit tests

**Why:** GA4 script is injected dynamically only after explicit user grant. Never in index.html. `send_page_view: false` prevents double-counting in SPA.

## SPA page-view de-duplication

`usePageViewTracking()` hook in `src/App.tsx` inside `AppRouter`:
- Uses `useRef(true)` to skip the first render (initial page_view comes from initAnalytics/grantAnalytics)
- Fires `trackPageView(window.location.pathname)` on subsequent location changes
- Uses `window.location.pathname` (not wouter's `useLocation()` result) to capture locale prefixes like `/fi/calculators/...`

## React context

`src/lib/analytics-context.tsx` — `AnalyticsProvider` + `useAnalyticsConsent()`. Wraps app in App.tsx. Syncs React state with module-level subscriber.

## UI components

- `src/components/consent-banner.tsx` — shown when consent is null; hides on decision; `onSettings` prop triggers parent modal
- `src/components/cookie-settings-modal.tsx` — modal with necessary (always-on) + analytics (toggle) rows
- Both are wired from `src/components/public-layout.tsx` which lifts `settingsOpen` state
- Footer has "Manage preferences" button → same modal

## Funnel events added

| Event | Where |
|---|---|
| `calculator_view` | `calculators/residential.tsx`, `commercial.tsx`, `industrial.tsx` — `useEffect([], mount)` |
| `feasibility_report_view` | `feasibility/report.tsx` — `useEffect([], mount)` |
| `rfq_started` | `rfq-form-residential.tsx`, `rfq-form-commercial.tsx` — `useEffect([], mount)` |
| `rfq_submitted` | both RFQ forms — before `setLocation(success)` |
| `interval_upload_started` / `interval_upload_completed` | commercial RFQ `uploadFile()` when `slotId === "interval_data"` |
| `language_changed` | `language-switcher.tsx` — in `handleSwitch()` before `switchLocale()` |
| `installer_application_started` | `installer/register.tsx` — `useEffect([], mount)` |
| `installer_application_submitted` | `installer/register.tsx` — before `setSubmitted()` |

## Tests

`src/lib/__tests__/analytics.test.ts` — requires jsdom (`// @vitest-environment jsdom` directive).
jsdom added as dev dep: `pnpm add -D @vitest/browser jsdom` in procura-ess.
22 new tests covering: consent defaults, grant/revoke, GA script gating, no-op tracking, subscriber notifications, i18n key completeness (en/fi/sv/et/da).

## i18n

`consent.*` namespace added to en/fi/sv/et/da locale files. Old `cookie.notice` key updated (kept for compat) but banner now uses `consent.*` exclusively. `meta.legal.cookie.description` updated to reflect GA4 consent reality.

## Cookie policy

`src/pages/legal/cookie-policy.tsx` fully rewritten to describe: GA4 cookies (_ga, _ga_HQN9RQ0RBW), consent basis (GDPR Art.6(1)(a)), Consent Mode v2, withdrawal right, localStorage entries, no-PII guarantee, Google DPA reference.
