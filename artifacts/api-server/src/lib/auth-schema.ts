/**
 * Auth schema — the `sessions` and `users` portion of the startup migration.
 *
 * Extracted from index.ts so it can be applied (and asserted on) without
 * starting the HTTP server; applyStartupMigration calls it, so this is still
 * exactly what runs on boot. Every statement is idempotent.
 */
import { db } from '@workspace/db';
import { sql } from 'drizzle-orm';

import { logger } from './logger';

/** PostgreSQL SQLSTATE for unique_violation. */
const UNIQUE_VIOLATION = '23505';

/**
 * Drizzle wraps the driver error in a `Failed query` Error and keeps the
 * original on `cause`, so the SQLSTATE can be a couple of links down the chain.
 */
function isUniqueViolation(err: unknown): boolean {
  for (let current = err, depth = 0; current != null && depth < 5; depth += 1) {
    if (typeof current !== 'object') return false;
    if ((current as { code?: unknown }).code === UNIQUE_VIOLATION) return true;
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

export async function applyAuthSchema(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS sessions (
      sid     TEXT PRIMARY KEY,
      sess    JSONB NOT NULL,
      expire  TIMESTAMPTZ NOT NULL
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS sessions_expire_idx ON sessions(expire)
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS users (
      id                 TEXT PRIMARY KEY,
      email              TEXT,
      first_name         TEXT,
      last_name          TEXT,
      profile_image_url  TEXT,
      password_hash      TEXT,
      role               TEXT NOT NULL DEFAULT 'user',
      created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  // Credential login: scrypt hash in `scrypt$N$r$p$<salt>$<key>` form. Nullable
  // so rows created before credential login (or by the seed before hashing) are
  // valid; a null hash simply cannot sign in.
  await db.execute(sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT`);

  // Login looks an account up with `lower(email) = lower($1)`, so case-folded
  // addresses have to be unique or one of two colliding rows becomes
  // permanently unreachable — and which one depends on the query plan. The
  // index also gives that lookup something to use; a plain index on `email`
  // cannot serve a lower(email) predicate.
  //
  // NULLs stay unconstrained (`users.email` is nullable and several rows may
  // have none), which is Postgres's default behaviour for a unique index.
  //
  // A database that already holds colliding rows cannot have the index built.
  // That is a data problem for an operator to clean up, not a reason to refuse
  // to serve requests, so the failure is logged and boot continues — the next
  // boot after the duplicate is resolved creates the index.
  try {
    await db.execute(sql`
      CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_unique
        ON users (lower(email))
    `);
  } catch (err) {
    if (!isUniqueViolation(err)) throw err;
    logger.warn(
      { err },
      'users_email_lower_unique could not be created: two or more users rows ' +
        'share an email address once case is folded. Those accounts cannot all ' +
        'be signed in to; merge or clear the duplicates and restart.',
    );
  }
}
