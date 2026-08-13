---
name: Award notification architecture
description: Fire-and-forget post-award email dispatch pattern, data isolation rules, and which parties receive what.
---

# Award notification architecture

## The rule
Notifications run AFTER `res.json()` via `setImmediate`, never inside the DB transaction and never blocking the HTTP response. A notification failure must never roll back or corrupt the committed award state.

**Why:** The award transaction uses `FOR UPDATE` row locking and must be as short as possible. Email delivery can take seconds and can fail — coupling it to the transaction would block concurrent requests and create rollback-on-email-failure bugs.

## How to apply
- `sendAwardNotifications()` is called in `setImmediate(() => { ... .catch(logger.warn) })` after `res.json()`.
- All sends go through `Promise.allSettled()` — never `Promise.all()`.
- `sendEmail()` already never throws; the outer `.catch` is a belt-and-suspenders guard.

## Data isolation (strict)
| Email | Contains | Must NOT contain |
|---|---|---|
| Winner installer | project number, type, location, portal link | competing prices, admin notes, comparison notes, margins, other installer identities |
| Unsuccessful installer | project number, type, location, portal link, generic "not selected" outcome | winner identity, competing prices, admin notes, comparison notes |
| Customer | project number, type, location, "a verified installer selected", portal link | installer name/identity, tender amounts, admin notes, competing info |

## Eligibility rules
- **Unsuccessful emails only sent to installers who submitted a completed tender** (`isDraft=false`). Those merely invited, accepted, or declined receive nothing.
- **Customer email only sent when `projects.email` is non-null**.
- Winner installer email requires `installerApplicationsTable.email` to be non-null; missing address is logged as warn, not error.

## Key files
- Templates: `artifacts/api-server/src/lib/email.ts` — `awardWinnerEmail`, `awardUnsuccessfulEmail`, `awardCustomerEmail`
- Dispatch: `artifacts/api-server/src/routes/projects.ts` — `sendAwardNotifications()` helper + `setImmediate` in the award route handler
- Portal URL base: `process.env["FRONTEND_URL"] ?? "https://procuraess.fi"` (same env var as tender invitation emails)
