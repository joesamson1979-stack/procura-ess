---
name: Stripe payment integration
description: Architecture decisions and pitfalls for the ProcuraESS Stripe payment + chargeback evidence feature
---

# Stripe Payment Integration

## Raw body middleware ordering
`express.raw({ type: 'application/json' })` for `/api/webhooks/stripe` MUST be registered before `express.json()` in `app.ts`. Order matters — express.json() consumes the stream and the raw buffer Stripe needs for signature verification is gone.

**Why:** Stripe webhook signature verification requires the exact raw request body. Once express.json() parses it, the original bytes are unavailable.

**How to apply:** Always mount the webhook raw-body route before the `app.use(express.json())` line in `app.ts`.

## lib/db composite tsconfig requires explicit build
lib/db has `composite: true` and `emitDeclarationOnly: true`. Adding new schema files to `lib/db/src/schema/` and re-exporting them from `schema/index.ts` is NOT enough for api-server's project references — the declarations must be compiled with `cd lib/db && npx tsc -p tsconfig.json`.

**Why:** api-server uses TypeScript project references to lib/db. TSC resolves against dist/ declaration files, not src/. Until `tsc` runs, TSC reports "Module '@workspace/db' has no exported member 'newTable'".

**How to apply:** After any schema addition to lib/db, run `cd lib/db && npx tsc -p tsconfig.json` before running api-server's TSC check.

## Stripe Dispute.is_charge_refundable (not is_charge_refunded)
Stripe SDK v22+ (API version 2026-07-29.dahlia): the dispute property is `is_charge_refundable`, NOT `is_charge_refunded`. TSC will error with "Property 'is_charge_refunded' does not exist on type 'Dispute'. Did you mean 'is_charge_refundable'?"

**Why:** Stripe renamed this field in a newer API version.

**How to apply:** Always use `dispute.is_charge_refundable` in webhook handlers and schema mappings.

## Stripe API version
Installed: stripe@22.5.0. Correct apiVersion: `"2026-07-29.dahlia"`. Do not use older version strings like `"2025-05-28.basil"` — TSC rejects mismatches with "Type '...' is not assignable to type '2026-07-29.dahlia'".

## Payment gate on /rfqs/:id/qualify
Gate logic: check `stripe_payment_config` row for `professional_feasibility_report`. If `isActive=true` AND `rfq.paymentStatus !== 'paid'`, return 402. Gate is BYPASSED when `isActive=false` OR no config row exists — safe for pre-activation admin workflows.

## Evidence table is INSERT-only
`payment_evidence_events` must never receive UPDATE or DELETE. Idempotency is via `ON CONFLICT (stripe_event_id) DO NOTHING` in `appendEvidence()`. Admin notes use `stripeEventId = null` so they don't conflict.

## Four new tables + ALTER TABLE
All created idempotently at startup in `applyStartupMigration()` in `artifacts/api-server/src/index.ts`:
- `stripe_payment_config` — product/price config, seeded with `professional_feasibility_report` row
- `stripe_payments` — full payment record
- `payment_evidence_events` — append-only audit log
- `stripe_disputes` — dispute record with checklist booleans + evidence pack JSONB
- `ALTER TABLE rfqs ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'unpaid'`
