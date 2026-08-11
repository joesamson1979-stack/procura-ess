---
name: Customer account & draft architecture
description: How customer auth and form drafts work across the RFQ forms, portals, and API
---

# Customer Account & Draft Architecture

## Rule
RFQ forms are fully public — no account needed to browse or fill.
Auth gate fires at the final "Review & Submit" step only: if not signed in, the submit button is hidden and a Clerk SignIn/SignUp inline panel appears. After sign-in the page re-renders and the button appears.

## Draft persistence layers (both active simultaneously)
1. **localStorage** (always) — key `procura_draft_residential` or `procura_draft_commercial`. Saves `{ survey, attachments, stepIndex }` on every state change via useEffect. Restored on mount. Cleared on successful submit.
2. **Server** (signed-in users only) — `PUT /api/customer-portal/draft/:type` with `{ draftData }`. Debounced 2.5s after last state change. Loaded when `isSignedIn` becomes true. Deleted via `DELETE /api/customer-portal/draft/:type` after successful submit.

## DB table: rfq_drafts
Unique on `(clerk_user_id, rfq_type)`. Upserted — no separate insert vs. update.
rfq_type values: `'residential'` | `'commercial'`

## Installer registration draft
Same two-layer approach but:
- Gate fires at step 0 (before form): if not signed in, show full Clerk sign-up panel
- localStorage key: `procura_installer_draft`
- Server: `PUT/GET/DELETE /api/installer-applications/draft` (requireAuth)
- DB table: `installer_app_drafts` — unique on `clerk_user_id`

## Customer portals
- `/portal` — residential & small business RFQs
- `/portal/commercial` — commercial RFQs
- Both fetch `GET /api/customer-portal/rfqs` (requireAuth); filter by `customerType` client-side
- Not admin-guarded; Clerk inline sign-in shown if not authenticated

**Why:** Keeps forms maximally accessible (no forced account upfront) while ensuring customers can track their submissions and linking RFQs to accounts for the portal.

**How to apply:** When adding new authenticated-customer features, look for rfq_drafts / installer_app_drafts / clerkUserId on rfqs/installer_applications tables as the identity mechanism.
