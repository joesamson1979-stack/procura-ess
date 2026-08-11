---
name: CORS production strategy
description: API server CORS is controlled by CORS_ORIGINS env var in production; always allows Replit domains; reflects all in dev.
---

## Behaviour

- **Development** (no `CORS_ORIGINS` set, `NODE_ENV !== 'production'`): reflects all origins (`origin: true`)
- **Production** or when `CORS_ORIGINS` is set: only allows:
  - Any origin ending in `.replit.dev`
  - Any origin ending in `.replit.app`
  - Explicit origins listed in `CORS_ORIGINS` (comma-separated)

## Configuration

Set the `CORS_ORIGINS` environment variable to a comma-separated list of allowed production origins:
```
CORS_ORIGINS=https://procura-ess.example.com,https://admin.procura-ess.example.com
```

If deploying only on Replit (`.replit.app` domain), no `CORS_ORIGINS` config is needed — Replit domains are always allowed.

**Why:** The previous `origin: true` setting reflected any origin with credentials, which enables CSRF from attacker-controlled pages. Restricting to known origins is the standard defence.

**Implementation:** `artifacts/api-server/src/app.ts`, `corsOriginFn`.
