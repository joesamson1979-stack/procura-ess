---
name: V1 Monetisation Architecture
description: Opportunity fee tables, /feasibility/report product page, confidence taxonomy, funnel upsell cards, pricing constants, no live payment.
---

## Fee events (server)
- `opportunity_fee_events` table; trigger at invite dispatch; lib/db rebuild required before trusting typechecks.
- Data isolation: fee calculation must never leak supplier costs or quote amounts to customer-facing responses.
- Test patterns: `fee.test.ts` (28 tests) covers all fee-event scenarios.

## Confidence taxonomy (engine)
- Engine `ConfidenceLevel` type values: `"indicative"`, `"detailed"`, `"investment_grade"` — **do not change these**.
- Human-readable labels (in `assessConfidence()` return): `"Indicative Screening"`, `"Site-Specific Assessment"`, `"Procurement-Grade Assessment"`.
- DC composite label: `"Site-Specific Assessment / Advanced Engineering Review Required"`.

**Why:** "Investment Grade" and "Detailed Feasibility" implied bankability/FID-readiness we can't claim. Renamed to describe the data quality, not a credit opinion.

## /feasibility/report product page
- Route: `src/pages/feasibility/report.tsx` → registered in App.tsx, locale.ts SITEMAP_PATHS, api-server sitemap.ts.
- Exports `TIER3_PRICE_LOW=199`, `TIER3_PRICE_HIGH=249`, `TIER4_PRICE_LOW=500`, `TIER4_PRICE_HIGH=1000` — imported by `feasibility-funnel.test.ts` to assert price bounds.
- **No payment collected from this page** — CTAs go to `/quote-request?type=commercial&product=feasibility-report`.
- Provisional disclaimer banner is prominent; "future service" section clearly labelled.
- All hero/section headings use `t()` keys; feature list copy in-component with `// i18n-todo`.

## Industrial calculator funnel
- Contextual upsell cards injected after confidence block: amber (indicative → upload data), blue (detailed → report), green (investment_grade → procurement or report).
- Professional Report preview card above CTA block (hidden when already at procurement-grade).
- `id="interval-upload"` on the interval data section div — used by smooth-scroll buttons.
- "Professional Report" tertiary button added to CTA group.

## Invariants
- No implied bankability, investment advice, engineering validation, or guaranteed savings/revenue in any copy.
- No Stripe/Nets or real payment in V1.
- Calculator-to-commercial-RFQ prefill journey (`?type=commercial&archetype=&kw=&kwh=&npv=`) preserved.
