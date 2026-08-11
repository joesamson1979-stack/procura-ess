---
name: Installer portal sign-in matching
description: How getInstallerApp() in installer-portal.ts resolves a Clerk user to an application, and why the email fallback was changed.
---

## Rule
`getInstallerApp(clerkUserId)` in `artifacts/api-server/src/routes/installer-portal.ts`:
1. Fast path: direct `clerk_user_id` column match — works for any status after first link.
2. Slow path: fetch primary email from Clerk, match against `installer_applications.email` — matches **any status** (Pending, MoreInfoRequired, Approved, Rejected, Suspended).
3. Auto-link (write `clerkUserId` back) only when `app.status === "Approved"` and `!app.clerkUserId`.

**Why:** Previously the email fallback restricted to `status = 'Approved'`, which meant Pending/MoreInfoRequired/Rejected/Suspended applicants signing in for the first time always received 404 and saw "No Application Found" instead of their correct status banner. The `/invitations` route independently enforces `status === "Approved"` — those checks are unaffected.

**How to apply:** Any future change that re-adds a status filter to the email fallback in `getInstallerApp` will break the portal for non-approved applicants. Only the auto-link write should stay Approved-restricted (to protect the unique `clerk_user_id` constraint).
