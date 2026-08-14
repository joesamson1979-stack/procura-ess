---
name: V1 Monetisation Architecture
description: Qualified-opportunity fee model — tables, routes, trigger point, test patterns, and lib/db rebuild requirement.
---

## Business model

Fixed, disclosed fee when a verified installer **receives** a qualified C&I tender invitation ("opportunity fee"). No subscriptions, no card collection, no live payment in V1. Beta/founding installers default to €0 (waived).

## DB tables (created by startup migration)

- `opportunity_fee_config` — one row per opportunity_type; `UNIQUE INDEX opportunity_fee_config_type_unique ON (opportunity_type)` enables ON CONFLICT upsert. Seeded with `c_and_i_tender_invite` at €0.
- `opportunity_fee_events` — one row per `tender_invites.id`; `UNIQUE INDEX opportunity_fee_events_invitation_unique ON (invitation_id)` enforces idempotency.

## Drizzle schema files

`lib/db/src/schema/opportunity-fee-config.ts` and `opportunity-fee-events.ts`, exported from `lib/db/src/schema/index.ts`.

**After editing schema files, always run `cd lib/db && npx tsc --build`** — the package uses composite project references with a `dist/` that TypeScript consumers read. The package has no `build` npm script; use `npx tsc --build` directly.

## Key files

- `artifacts/api-server/src/lib/opportunity-fee.ts` — `createFeeEvent()` (idempotent, never throws), `computeFeeStatus()` (pure, exported for tests)
- `artifacts/api-server/src/routes/fee.ts` — admin config + events routes + installer disclosure
- `artifacts/procura-ess/src/pages/admin/billing.tsx` — admin billing page
- Route mounted in `routes/index.ts`; `/admin/billing` route added to `App.tsx`; "Billing" item added to `SETTINGS_ITEMS` in `admin-layout.tsx`

## Trigger point

`POST /api/projects/:id/invitations` calls `await createFeeEvent({...})` **after** the `tenderInvitesTable.insert` but **before** `res.status(201).json(invite)`. Since `createFeeEvent` catches all errors internally, this is synchronous but non-failing.

## Status flow

`waived` (fee=0, waiver_reason='zero_rate_config') or `pending` (fee>0). Admin manually advances: waived → (skip) | pending → invoiced → paid | any → credited_cancelled. No state-machine enforcement at API layer.

## Data isolation rules (enforced in all routes)

- Fee events admin API joins only `projects` (project_number, title, company) and `installer_applications` (company_name). Never joins quotes, quote_items, suppliers, or other installers' tenders.
- Installer fee-disclosure endpoint (`GET /installer-portal/fee-disclosure`) returns only the configured rate + disclosureText — never individual event rows.

## Test patterns

- `award.test.ts` vi.mock of `@workspace/db` must include `opportunityFeeConfig` and `opportunityFeeEvents` table proxies (added in Pass #38) — otherwise projects.ts import chain fails.
- SQL object inspection via `String(drizzle_sql_obj)` returns `[object Object]` — never use for assertions. Test call counts and route-level behavior instead; use `computeFeeStatus` pure function tests for status logic.

**Why:** `computeFeeStatus` is exported as a pure function precisely so tests can verify the waived/pending mapping without DB mocking.
