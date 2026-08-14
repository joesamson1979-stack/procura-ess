---
name: Replit Auth migration
description: Clerk → Replit Auth (OIDC + PostgreSQL sessions) migration — architecture, data model, and gotchas.
---

## Architecture

- **Session store**: `connect-pg-simple` + `sessions` table (sid/sess/expire); cookie name `procura.sid`
- **Users table**: `users` (id/email/firstName/lastName/profileImageUrl/role) — upserted at every callback
- **Admin promotion**: `ADMIN_EMAIL` env var — first matching login gets `role='admin'`; no manual SQL needed
- **Auth guard**: `requireAuth` and `requireAdminAuth` are synchronous middleware in `artifacts/api-server/src/lib/auth.ts`; `requireAdminAuth` checks `req.user.role === 'admin'`
- **Session population**: `artifacts/api-server/src/middlewares/authMiddleware.ts` loads session from cookie or Bearer header, refreshes OIDC token if expired, sets `req.user` and `req.isAuthenticated()`
- **Auth routes**: mounted at `/api/auth/user`, `/api/login`, `/api/callback`, `/api/logout`, `/api/mobile-auth/*`

## DB columns

- `rfqs.replit_user_id`, `rfq_drafts.replit_user_id`, `installer_applications.replit_user_id`, `installer_app_drafts.replit_user_id` — all added additively alongside old `clerk_user_id` columns (kept, made nullable)
- Startup migration in `artifacts/api-server/src/index.ts` is fully idempotent raw SQL

## Frontend

- `lib/replit-auth-web` package: `useAuth()` hook wraps `GET /api/auth/user`; exposes `isAuthenticated`, `isAdmin`, `login(returnTo?)`, `logout()`
- All auth walls use redirect: `window.location.href = /api/login?returnTo=<pathname>`; no inline sign-in widgets

## Test pattern

Tests that mount installer-portal routes must inject `req.user` via middleware:
```typescript
app.use((req, _res, next) => {
  req.user = { id: "test-user-123", email: "test@installer.com", ... };
  req.isAuthenticated = () => true;
  next();
});
```
Also set `replitUserId` (not `clerkUserId`) in INSTALLER_APP test fixtures.

**Why:** `requireAuth` mock just calls `next()` without populating `req.user`; routes that call `req.user!.id` will throw 500 without an explicit user middleware.

## Legacy cleanup still pending

- `@clerk/express` still installed in api-server (depended on by `clerkProxyMiddleware.ts` which is NOT mounted but still exists)
- `VITE_CLERK_PUBLISHABLE_KEY` secret is harmless but stale
- `CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY` secrets still present
