---
name: Object storage for installer documents
description: How installer registration document uploads are stored and served.
---

## Setup
- GCS bucket provisioned via setupObjectStorage() — secrets DEFAULT_OBJECT_STORAGE_BUCKET_ID, PRIVATE_OBJECT_DIR, PUBLIC_OBJECT_SEARCH_PATHS are set.
- Server lib: `artifacts/api-server/src/lib/objectStorage.ts` (copied from skill template, do not modify).
- Server ACL: `artifacts/api-server/src/lib/objectAcl.ts` (copied from skill template).
- Storage route: `artifacts/api-server/src/routes/storage.ts` — custom file (NOT the skill template) with `requireAdminAuth` on `GET /storage/objects/*`.

## Upload flow (registration form — unauthenticated)
- `POST /api/installer-applications/upload-url` — no auth required (public form). Accepts `{ contentType }`, restricts to PDF/JPEG/PNG. Returns `{ uploadURL, objectPath }`.
- Client PUTs file bytes directly to `uploadURL` (GCS presigned URL).
- Client stores `objectPath` (format: `/objects/uploads/<uuid>`) in local state.
- On form submit: `uploadedDocuments` JSON array of `{ label, objectPath, name, contentType, size }` sent to `POST /installer-applications`.

## Serving (admin only)
- `GET /api/storage/objects/<path>` — requires `requireAdminAuth`.
- Admin detail page links: `href="/api/storage${doc.objectPath}"` (objectPath already starts with `/objects/`).

**Why admin-only serving:** Documents contain sensitive business credentials (insurance certs, licences). No installer or public route should ever be able to serve these.

## What NOT to do
- Do not add a public or installer-auth path to `/api/storage/objects/*`.
- Do not modify objectStorage.ts or objectAcl.ts — they use Replit sidecar auth.
