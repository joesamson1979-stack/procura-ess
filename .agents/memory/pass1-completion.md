---
name: Pass 1 corrections completion
description: All 10 approved Pass 1 corrections delivered — what was changed and what must never change
---

## What was implemented (Pass 1)

### Calculator fixes
- `costOfDoingNothing` now uses compound formula: Σ(k=1..10) (annualBill × (1.03^k − 1))
- Degradation in `buildScenario` now uses compound model: Math.pow(1 - degradation, yr), floored at 0.7
- Commercial calculator `peakDemandKw` now wired to `requiredPeak` (dead `peakDemand`/`setPeakDemand` state removed)
- `arbitrageDiff_EUR_kWh` comment corrected to clarify it's pre-RTE wholesale differential

### Frontend
- `public-layout.tsx` fully rewritten: Sheet-based hamburger nav for <768px, auth-aware "My Quotes" link, Admin Login removed from footer, cookie/privacy/terms footer links point to real routes
- Mobile nav: `Sheet` from `@/components/ui/sheet`, `Menu` + `X` from lucide-react, `useUser` from `@clerk/react`

### Legal pages
- `/privacy-policy`, `/terms-of-service`, `/cookie-policy` — DRAFT watermark, Finnish-law framing, CC-BY note, Clerk/GCS/email provider data processing references
- All marked DRAFT clearly; must be reviewed by Finnish-law practitioner before public launch

### Email infrastructure
- `api-server/src/lib/email.ts` — fire-and-forget Resend REST API wrapper; no-op if `RESEND_API_KEY` not set; never throws
- POST /rfqs now calls `rfqConfirmationEmail` after DB insert (void sendEmail)
- POST /projects/:id/invitations now calls `tenderInvitationEmail` after invite DB insert (void sendEmail)
- `FRONTEND_URL` env var used for portal links in emails (fallback: https://procuraess.fi)

### Market data management
- DB table `market_data_meta` created idempotently at startup (single row, delete+insert pattern)
- GET `/api/market-data/meta` — public, returns managed row or hardcoded defaults
- PATCH `/api/market-data/meta` — admin-only, merges fields
- Admin page: `/admin/market-data` — form to update source/period/lastVerified/verifiedBy/notes
- Admin sidebar now has "Settings" section with "Market Data" nav item
- Both calculators fetch live metadata via `useQuery(["market-data-meta"])` and display it; fall back to `D.meta` if no managed row

## What MUST NOT change
- VPP/FCR formula: `batteryKwh × perKwh_base` — must not be modified until Finnish/Fingrid market validation
- Calculator output values (VPP revenue, arbitrage, solar self-consumption) — no changes until validated
