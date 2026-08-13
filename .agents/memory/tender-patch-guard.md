---
name: Submitted tender PATCH guard
description: PATCH /installer-portal/invitations/:inviteId/tender returns 403 when tender is already submitted (isDraft===false)
---

**Rule:** A submitted tender (isDraft=false) MUST NOT be editable via PATCH. The handler checks `existing.isDraft` immediately after loading the record and returns 403 with a clear message before any field extraction or update runs.

**Why:** Without the guard, a submitted tender could be silently mutated by a re-PATCH, undermining sealed-tender integrity.

**How to apply:**
- Location: `artifacts/api-server/src/routes/installer-portal.ts`, PATCH handler.
- Guard fires after the 404 check (no tender) and before `extractTenderFields`.
- Error message: "Tender has already been submitted and cannot be edited. Contact Procura to request an amendment."
- A future amendment flow (POST /tender/amend or similar) is an explicit V2 scope item — no amendment path exists today.
- isDraft column is in the drizzle schema (lib/db/src/schema/tenders.ts). If lib/db dist is stale, the typecheck will show isDraft as missing — rebuild with `npx tsc -p lib/db/tsconfig.json`.
