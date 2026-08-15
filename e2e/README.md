# Procura ESS — Playwright E2E Test Suite

End-to-end tests covering the full authenticated procurement journey:
public calculator → customer RFQ → admin qualification → installer tender → award.

## Prerequisites

- Both dev servers must be running (the Replit workflows handle this):
  - `artifacts/api-server: API Server` — Express API on the internal port
  - `artifacts/procura-ess: web` — Vite dev server
  - Both are proxied at `http://localhost:80`
- `DATABASE_URL` environment variable must be set (standard in the Replit env)
- Playwright browser binaries installed: `pnpm exec playwright install chromium`

## Running the suite

```bash
# Full suite (all 6 test files, sequential, shared dev DB)
pnpm e2e

# Interactive UI mode (step through tests, see screenshots live)
pnpm e2e:ui

# Headed mode + slow-motion (for debugging a specific file)
pnpm e2e:debug e2e/tests/05-installer-tender.spec.ts

# Run a single test file
pnpm exec playwright test e2e/tests/04-admin.spec.ts

# Run tests matching a title pattern
pnpm exec playwright test --grep "award"

# Re-run only failed tests from last run
pnpm exec playwright test --last-failed
```

After a run, open the HTML report:
```bash
pnpm exec playwright show-report e2e/playwright-report
```

## Test files

| File | Coverage |
|---|---|
| `01-public.spec.ts` | Calculator loads, prefill URL params, Finnish locale, unauthenticated API/route guards |
| `02-auth-api.spec.ts` | Session-cookie resolution, role enforcement, browser portal rendering |
| `03-customer-rfq.spec.ts` | Anonymous + authenticated RFQ submission, draft save/restore/delete, customer portal |
| `04-admin.spec.ts` | 403 enforcement, RFQ qualify, installer approval, invitation dispatch |
| `05-installer-tender.spec.ts` | Installer /me, invitation accept, tender draft/update/submit, duplicate-submit 409, edit lock 403 |
| `06-award.spec.ts` | Award flow, sibling Unsuccessful, double-award 409, project status progression |

## How authentication works in tests

Tests use **session injection**: `global-setup.ts` inserts four pre-baked
sessions directly into the `sessions` PostgreSQL table, then writes their
tokens to `/tmp/procura-e2e-sessions.json`.

Each test that needs auth sets the `sid` cookie on the browser context or
adds a `Cookie: sid=<token>` header to API requests.  This exercises the
same `authMiddleware` code path as real Replit Auth logins — the middleware
reads `req.cookies.sid` → looks up `sessions` table → sets `req.user`.

**The actual OIDC redirect → callback → session-creation flow** (flow #2
from the launch-readiness spec) is exercised separately by the Playwright
testing subagent, which has access to an OIDC claim override that bypasses
the real Replit identity provider.  This is documented in the run log
generated when the subagent was executed.

## Test data and cleanup

### Seeded data (globalSetup)

`global-setup.ts` seeds two installer applications **directly via `pg`**, bypassing
the `POST /installer-applications` rate limiter (5/hr in-memory counter):

| Name | Seeded field | Used by |
|---|---|---|
| `seeded.installerAppId` | `installer` session's pre-approved app | tests 04, 06-A |
| `seeded.installer2AppId` | `installer2` session's pre-approved app | tests 05, 06-B |
| `seeded.rfqId04` | RFQ for test 04 to qualify | test 04 |

All seeded apps have `status='Approved'` and `replit_user_id=e2e-{runId}-inst` /
`e2e-{runId}-inst2` so `getInstallerApp()` resolves them immediately via the
fast (replitUserId) path.

### Rate-limit skips

Tests 03 (`POST /api/rfqs`) can hit the 10/hr in-memory rate limiter after
multiple back-to-back runs **without an API server restart**. When this happens
the tests call `testInfo.skip()` with a clear message — this is not a defect,
it is a deliberate skip. Restart the API server workflow to reset the counter.

### Test isolation and cleanup

- All test records have `e2e-{runId}-*` in their key identifiers.
- Sessions are automatically deleted by `global-teardown.ts`.
- RFQs, projects, installer applications, tenders, and invitations created
  during the run are **retained** in the dev DB for post-run inspection.
- To purge manually:
  ```sql
  DELETE FROM rfqs WHERE email LIKE 'e2e-%@test.local';
  DELETE FROM installer_applications WHERE email LIKE 'e2e-%@test.local';
  -- Projects/invitations/tenders cascade-delete with their RFQs if FK is set,
  -- otherwise delete them by company prefix 'E2E%' or 'Award%'.
  ```

## Environment prerequisites requiring user action

The following scenarios cannot be exercised in the automated durable suite
and require user action or a separate manual/subagent run:

1. **Real OIDC login flow** — The OIDC redirect → Replit identity provider →
   callback → `createSession` → cookie path requires real browser interaction
   with `replit.com/oidc`.  This is tested via the Playwright testing
   subagent (which uses an OIDC claim override), not in `pnpm e2e`.

2. **`ADMIN_EMAIL` auto-promotion on first login** — The `ADMIN_EMAIL`
   environment variable auto-promotes a user to `role: 'admin'` on their
   first sign-in.  The durable suite injects the `admin` role directly into
   the session JSON, which exercises the role-enforcement middleware but not
   the promotion trigger.  To test promotion: sign in with the account whose
   email matches `ADMIN_EMAIL` via the real browser (Replit Auth).

3. **Transactional email delivery** — Award, invitation, and RFQ confirmation
   emails fire via Resend.  Test addresses (`@test.local`) are used so no
   real customer emails are sent.  Delivery is fire-and-forget; the suite
   asserts that the API call succeeds without verifying that Resend accepted
   the message.  Verify Resend logs in the Resend dashboard after a real
   award flow.

4. **Mobile OIDC token exchange** (`/api/auth/mobile-auth`) — Requires a
   valid PKCE code from the Replit mobile auth flow.  Not covered here.
