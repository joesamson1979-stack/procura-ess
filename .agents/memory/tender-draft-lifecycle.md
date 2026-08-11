---
name: Tender draft lifecycle
description: How tender drafts and submissions work after the isDraft field was added to tenders table
---

# Tender Draft Lifecycle

## States
| isDraft | invite.status | submittedAt | Meaning |
|---------|--------------|-------------|---------|
| true    | Accepted     | null        | Draft — saved but not sealed |
| false   | Submitted    | timestamp   | Sealed tender — sealed, admin-visible |

## API endpoints
- `POST /installer-portal/invitations/:id/tender` — save/update draft (upsert). Invite stays "Accepted". No totalAmountExclVat required.
- `POST /installer-portal/invitations/:id/tender/submit` — finalize. Requires totalAmountExclVat. Sets isDraft=false, submittedAt=NOW(), advances invite to "Submitted".
- `PATCH /installer-portal/invitations/:id/tender` — update draft fields only (no status changes). For already-submitted (not draft) tenders: updates fields if deadline not passed.

## DB schema
- `tenders.is_draft BOOLEAN NOT NULL DEFAULT FALSE` — default FALSE so pre-existing tenders are treated as submitted
- `tenders.submitted_at TIMESTAMPTZ` — nullable (null when draft)
- `tenders.total_amount_excl_vat REAL` — nullable (can be absent in draft)
- `tenders.commercial_breakdown TEXT` — JSON for commercial project cost breakdown

## Frontend TenderForm two-button pattern
When tender is draft or doesn't exist yet:
  - "Save Draft" button → POST /tender (draft upsert)
  - "Submit Sealed Tender" button → POST /tender/submit
When tender is already submitted (isDraft=false):
  - Single "Update" button → PATCH /tender

## Commercial breakdown
When `invite.project.customerType === 'commercial'`, TenderForm shows a full cost breakdown grid (12 line items) stored as JSON in `commercial_breakdown` column. The `totalAmountExclVat` is still the single canonical total used for comparison.

**Why:** Sealed tender boundary must be maintained. Draft introduces save-without-submit to allow installers to prepare over time. is_draft=false + submittedAt is the admin-visible signal.
