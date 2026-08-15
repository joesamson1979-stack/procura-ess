---
name: E2E seeded data pattern
description: Canonical approach for durable E2E test setup that bypasses rate-limited public endpoints
---

# E2E seeded data pattern

## The rule
Never call rate-limited public endpoints in `global-setup.ts` or `beforeAll` hooks.
Seed fixtures directly via `pg` instead. Store seeded IDs on `sessions.seeded`.

**Why:** `POST /installer-applications` is 5/hr and `POST /api/rfqs` is 10/hr (in-memory
counters reset on server restart). Back-to-back CI runs exhaust the counters. Direct DB
inserts bypass them entirely.

## How to apply

In `global-setup.ts`:
- Use `pg.Pool.query(INSERT ... RETURNING id)` for rate-limited entities
- Consume the correct Postgres sequence (`app_number_seq`, `rfq_number_seq`) first
  to keep number formats consistent with the real routes
- Write seeded IDs to `/tmp/procura-e2e-sessions.json` under `seeded.*`

In `beforeAll` hooks:
- Read `getSessions().seeded.installerAppId` / `.installer2AppId` / `.rfqId04`
  instead of calling the public POST endpoints
- Create projects via `POST /api/projects` (admin-only, no rate limit)
- Dispatch invitations via `POST /api/projects/:id/invitations` (admin-only, no rate limit)

## Rate-limit skips
For any test that genuinely must call a rate-limited endpoint (e.g. customer RFQ POST),
add a graceful `testInfo.skip()` on 429 with a message directing to restart the server:
```typescript
if (res.status() === 429) {
  testInfo.skip(true, "Rate limited (10/hr). Restart API server workflow to reset. Not an application defect.");
  return;
}
```

## Key files
- `e2e/global-setup.ts` — seeds sessions + installer apps + RFQ
- `e2e/global-teardown.ts` — deletes sessions (not other fixture data)
- `e2e/fixtures.ts` — `E2ESessions` type with `seeded` field
- `e2e/README.md` — full documentation including SQL purge queries

## Installer sessions
- `installer` session (`e2e-{runId}-inst`): linked to `seeded.installerAppId`; used by tests 04, 06-A
- `installer2` session (`e2e-{runId}-inst2`): linked to `seeded.installer2AppId`; used by tests 05, 06-B
- Both apps seeded with `status='Approved'` so `/installer-portal/me` returns immediately

## API contract notes (hard-won)
- `POST /tender/submit` requires `totalAmountExclVat` in the request body even when
  the draft already has the value stored. Always send `data: { totalAmountExclVat: N }`.
- `POST /tender/submit` returns 409 (not 400) when the invite is already "Submitted".
- `PATCH /tender` does NOT echo `installerNotes` back in the response — only
  `{id, inviteId, isDraft, totalAmountExclVat, submittedAt}` are returned.
- Award route sets project `status='AwaitingInstallation'` (not 'Awarded') on success.
- Adding a `logger.info(...)` call to a route that doesn't import `logger` causes 500 —
  check imports before adding debug logs to route handlers.
