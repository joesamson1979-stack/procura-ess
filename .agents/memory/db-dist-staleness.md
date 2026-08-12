---
name: Drizzle schema drift & stale lib/db dist
description: Columns must be mapped in lib/db drizzle schema; rebuild lib/db composite dist before trusting typechecks
---

**Rule:** Any Postgres column added outside drizzle must also be mapped in `lib/db/src/schema/*` — drizzle silently drops unknown keys in `.values()` and never selects unmapped columns. After schema changes, run `npx tsc -b` in `lib/db`: the gitignored composite `dist/*.d.ts` goes stale and hides real type errors in dependent packages.

**Why:** Silent data loss and false-green typechecks both stem from these two gaps.

**How to apply:** When a column "exists in the DB but never comes back from the API," check the drizzle mapping first; rebuild lib/db types before re-running api-server/web typechecks.
