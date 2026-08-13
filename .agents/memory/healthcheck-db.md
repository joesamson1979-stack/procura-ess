---
name: Healthcheck DB probe
description: /api/healthz now probes the database with SELECT 1 and reports 503 when DB is unreachable
---

**Rule:** The healthcheck MUST probe the database and return 503 when it is unavailable, so load-balancers and uptime monitors detect DB outages immediately.

**Why:** The previous /api/healthz returned 200 unconditionally — a DB-down condition was invisible to the health monitor.

**How to apply:**
- Location: `artifacts/api-server/src/routes/health.ts`
- Imports `pool` from `@workspace/db` (the raw `pg.Pool`).
- Runs `pool.query("SELECT 1")` with a 2-second timeout via `Promise.race`.
- Success: `200 { status: "ok", db: "ok" }`
- Failure (timeout or connection error): `503 { status: "error", db: "unreachable" }`
- Does NOT use `HealthCheckResponse.parse()` — the Zod schema only accepts `status: string`; the extra `db` field would be stripped. Send JSON directly.
- The probe is SELECT 1 only — never touches application tables.
