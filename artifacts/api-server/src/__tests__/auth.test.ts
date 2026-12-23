/**
 * Credential authentication — integration tests.
 *
 * These exercise the real Express router, the real session store and a real
 * PostgreSQL database (DATABASE_URL), so the full HTTP path is covered:
 *   request → authMiddleware → route → sessions/users tables → response.
 *
 * The `users` and `sessions` tables are created here with the same DDL the
 * startup migration applies, so the suite is self-contained against an empty
 * database.
 */

import crypto from 'node:crypto';
import { promisify } from 'node:util';

import express, { type Express } from 'express';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { db, pool } from '@workspace/db';

import { applyAuthSchema } from '../lib/auth-schema';
import { createSession, getSession, SESSION_COOKIE } from '../lib/auth';
import { hashPassword, verifyPassword } from '../lib/password';
import { authMiddleware } from '../middlewares/authMiddleware';
import authRouter from '../routes/auth';

const ADMIN_EMAIL = 'admin@procuraess.fi';
const ADMIN_PASSWORD = 'procura-demo-2027';
const ADMIN_ID = 'demo-admin';

function buildApp(): Express {
  const app = express();
  app.use(cookieParser());
  app.use(express.json());
  app.use(authMiddleware);
  app.use('/api', authRouter);
  return app;
}

/** Extracts the `sid` value from a Set-Cookie header list. */
function sidFrom(setCookie: string[] | undefined): string | undefined {
  const header = (setCookie ?? []).find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  if (!header) return undefined;
  const value = header.split(';')[0]!.slice(SESSION_COOKIE.length + 1);
  return value.length > 0 ? value : undefined;
}

let app: Express;

beforeAll(async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS sessions (
      sid     TEXT PRIMARY KEY,
      sess    JSONB NOT NULL,
      expire  TIMESTAMPTZ NOT NULL
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS users (
      id                 TEXT PRIMARY KEY,
      email              TEXT,
      first_name         TEXT,
      last_name          TEXT,
      profile_image_url  TEXT,
      role               TEXT NOT NULL DEFAULT 'user',
      created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT`);
  app = buildApp();
});

afterAll(async () => {
  await pool.end();
});

beforeEach(async () => {
  await db.execute(sql`DELETE FROM sessions`);
  await db.execute(sql`DELETE FROM users`);

  const passwordHash = await hashPassword(ADMIN_PASSWORD);
  await db.execute(sql`
    INSERT INTO users (id, email, first_name, last_name, role, password_hash)
    VALUES (${ADMIN_ID}, ${ADMIN_EMAIL}, 'Demo', 'Admin', 'admin', ${passwordHash})
  `);
});

// ── password hashing ─────────────────────────────────────────────────────────

describe('password hashing', () => {
  it('hashPassword then verifyPassword round-trips', async () => {
    const stored = await hashPassword('hunter2');
    expect(stored.startsWith('scrypt$')).toBe(true);
    expect(await verifyPassword('hunter2', stored)).toBe(true);
    expect(await verifyPassword('wrong', stored)).toBe(false);
  });

  it('produces a different hash for the same password each time', async () => {
    const a = await hashPassword('hunter2');
    const b = await hashPassword('hunter2');
    expect(a).not.toBe(b);
    expect(await verifyPassword('hunter2', b)).toBe(true);
  });

  it('returns false rather than throwing for a malformed stored hash', async () => {
    expect(await verifyPassword('hunter2', '')).toBe(false);
    expect(await verifyPassword('hunter2', 'not-a-hash')).toBe(false);
    expect(await verifyPassword('hunter2', 'scrypt$zz$zz')).toBe(false);
    expect(await verifyPassword('hunter2', 'bcrypt$aa$bb')).toBe(false);
  });
});

// ── login ────────────────────────────────────────────────────────────────────

describe('POST /api/auth/login', () => {
  it('with valid credentials returns the user and sets the sid cookie', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(ADMIN_EMAIL);
    expect(res.body.user.id).toBe(ADMIN_ID);
    expect(res.body.user.role).toBe('admin');
    expect(res.body.user).not.toHaveProperty('passwordHash');
    expect(res.body.user).not.toHaveProperty('password_hash');

    const setCookie = res.headers['set-cookie'] as unknown as string[];
    expect(setCookie[0]).toMatch(/^sid=/);
    expect(setCookie[0]).toMatch(/HttpOnly/i);

    const sid = sidFrom(setCookie)!;
    const session = await getSession(sid);
    expect(session?.user.id).toBe(ADMIN_ID);
  });

  it('accepts the email case-insensitively', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: ADMIN_EMAIL.toUpperCase(), password: ADMIN_PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(ADMIN_ID);
  });

  // Review Focus 1
  it('with an unknown email returns the same 401 as a wrong password', async () => {
    const unknown = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@procuraess.fi', password: ADMIN_PASSWORD });

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: ADMIN_EMAIL, password: 'not-the-password' });

    expect(unknown.status).toBe(401);
    expect(unknown.body.error).toBe('Invalid email or password');
    expect(wrongPassword.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknown.body);
    expect(unknown.headers['set-cookie']).toBeUndefined();
  });

  // Review Focus 1 — the unknown-email path must do comparable work, so the two
  // failures are not distinguishable by how long they take.
  it('spends comparable time on an unknown email and a wrong password', async () => {
    const timeIt = async (email: string, password: string) => {
      const started = performance.now();
      await request(app).post('/api/auth/login').send({ email, password });
      return performance.now() - started;
    };

    const unknownMs = await timeIt('nobody@procuraess.fi', ADMIN_PASSWORD);
    const wrongMs = await timeIt(ADMIN_EMAIL, 'not-the-password');

    // A missing dummy-hash verification would make the unknown-email path
    // near-instant compared with the real one. The bound is deliberately loose.
    expect(unknownMs).toBeGreaterThan(wrongMs * 0.4);
  });

  it('with a wrong password returns 401 and no cookie', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: ADMIN_EMAIL, password: 'not-the-password' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password');
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('rejects a user row that has no password set', async () => {
    await db.execute(sql`UPDATE users SET password_hash = NULL WHERE id = ${ADMIN_ID}`);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password');
  });

  it('returns 400 for a malformed body', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: ADMIN_EMAIL });
    expect(res.status).toBe(400);
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  // Review Focus 4
  it('mints a fresh sid on a second login and leaves the first session alone', async () => {
    const first = await request(app)
      .post('/api/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    const second = await request(app)
      .post('/api/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });

    const firstSid = sidFrom(first.headers['set-cookie'] as unknown as string[])!;
    const secondSid = sidFrom(second.headers['set-cookie'] as unknown as string[])!;

    expect(firstSid).toBeTruthy();
    expect(secondSid).toBeTruthy();
    expect(secondSid).not.toBe(firstSid);
    expect(await getSession(firstSid)).not.toBeNull();
    expect(await getSession(secondSid)).not.toBeNull();
  });

  // Review Focus 4 — a caller-supplied sid must never be adopted as the session id.
  it('does not reuse a sid presented by the client', async () => {
    const plantedSid = 'a'.repeat(64);
    const res = await request(app)
      .post('/api/auth/login')
      .set('Cookie', `${SESSION_COOKIE}=${plantedSid}`)
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });

    expect(res.status).toBe(200);
    expect(sidFrom(res.headers['set-cookie'] as unknown as string[])).not.toBe(plantedSid);
    expect(await getSession(plantedSid)).toBeNull();
  });
});

// ── session resolution ───────────────────────────────────────────────────────

describe('GET /api/auth/user', () => {
  it('with no cookie returns {user: null}', async () => {
    const res = await request(app).get('/api/auth/user');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: null });
  });

  it('with a garbage cookie returns {user: null}', async () => {
    const res = await request(app)
      .get('/api/auth/user')
      .set('Cookie', `${SESSION_COOKIE}=thisisnotavalidsessionid00000000`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: null });
  });

  it('with a valid session returns the user', async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    const sid = sidFrom(login.headers['set-cookie'] as unknown as string[])!;

    const res = await request(app)
      .get('/api/auth/user')
      .set('Cookie', `${SESSION_COOKIE}=${sid}`);

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(ADMIN_ID);
    expect(res.body.user.role).toBe('admin');
  });

  it('accepts the session id as a Bearer token', async () => {
    const sid = await createSession({
      user: {
        id: ADMIN_ID,
        email: ADMIN_EMAIL,
        firstName: 'Demo',
        lastName: 'Admin',
        profileImageUrl: null,
        role: 'admin',
      },
    });

    const res = await request(app)
      .get('/api/auth/user')
      .set('Authorization', `Bearer ${sid}`);

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(ADMIN_ID);
  });

  // Review Focus 2
  it('clears the session and continues unauthenticated when the user row is gone', async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    const sid = sidFrom(login.headers['set-cookie'] as unknown as string[])!;

    await db.execute(sql`DELETE FROM users WHERE id = ${ADMIN_ID}`);

    const res = await request(app)
      .get('/api/auth/user')
      .set('Cookie', `${SESSION_COOKIE}=${sid}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: null });

    const cleared = (res.headers['set-cookie'] as unknown as string[]) ?? [];
    expect(cleared.some((c) => c.startsWith(`${SESSION_COOKIE}=;`))).toBe(true);
    expect(await getSession(sid)).toBeNull();
  });

  it('clears the session and continues unauthenticated when the session has expired', async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    const sid = sidFrom(login.headers['set-cookie'] as unknown as string[])!;

    await db.execute(
      sql`UPDATE sessions SET expire = NOW() - INTERVAL '1 day' WHERE sid = ${sid}`,
    );

    const res = await request(app)
      .get('/api/auth/user')
      .set('Cookie', `${SESSION_COOKIE}=${sid}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: null });
    expect(await getSession(sid)).toBeNull();
  });

  it('reflects a role change made in the database after the session was minted', async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    const sid = sidFrom(login.headers['set-cookie'] as unknown as string[])!;

    await db.execute(sql`UPDATE users SET role = 'user' WHERE id = ${ADMIN_ID}`);

    const res = await request(app)
      .get('/api/auth/user')
      .set('Cookie', `${SESSION_COOKIE}=${sid}`);

    expect(res.body.user.role).toBe('user');
  });
});

// ── logout ───────────────────────────────────────────────────────────────────

describe('POST /api/auth/logout', () => {
  it('returns 204, clears the cookie and destroys the session', async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    const sid = sidFrom(login.headers['set-cookie'] as unknown as string[])!;

    const res = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', `${SESSION_COOKIE}=${sid}`);

    expect(res.status).toBe(204);
    expect(await getSession(sid)).toBeNull();

    const after = await request(app)
      .get('/api/auth/user')
      .set('Cookie', `${SESSION_COOKIE}=${sid}`);
    expect(after.body).toEqual({ user: null });
  });

  it('returns 204 when there is no session to clear', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(204);
  });
});

// ── Fix 1 — a malformed stored email must not half-succeed ───────────────────
//
// `users.email` is a nullable TEXT column with no format validation, but the
// login response is validated with GetCurrentAuthUserResponse, whose `email`
// is a strict zod.email(). Serialisation therefore has to happen BEFORE the
// session is minted: validating afterwards signs the caller in (session row
// written, Set-Cookie on the response) and then reports a 500.

describe('POST /api/auth/login — malformed stored email', () => {
  it('fails cleanly with no session row and no cookie', async () => {
    await db.execute(sql`UPDATE users SET email = 'not-an-email' WHERE id = ${ADMIN_ID}`);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'not-an-email', password: ADMIN_PASSWORD });

    expect(res.status).toBe(500);
    expect(res.headers['set-cookie']).toBeUndefined();

    const sessions = await db.execute<{ n: number }>(
      sql`SELECT count(*)::int AS n FROM sessions`,
    );
    expect(sessions.rows[0]!.n).toBe(0);
  });

  it('does not leak the stored value or the password in the error body', async () => {
    await db.execute(sql`UPDATE users SET email = 'not-an-email' WHERE id = ${ADMIN_ID}`);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'not-an-email', password: ADMIN_PASSWORD });

    const body = JSON.stringify(res.body);
    expect(body).not.toContain(ADMIN_PASSWORD);
    expect(body).not.toContain('not-an-email');
  });
});

// ── Fix 2 — lower(email) uniqueness ─────────────────────────────────────────
//
// The login lookup is `lower(email) = lower($1)` with limit(1) and no ORDER BY.
// Without a matching unique constraint two rows differing only by case make one
// account unreachable, and which one depends on the query plan.

describe('users — lower(email) uniqueness', () => {
  beforeEach(async () => {
    await applyAuthSchema();
    await db.execute(sql`DELETE FROM users WHERE id LIKE 'dup-%'`);
  });

  afterAll(async () => {
    await db.execute(sql`DELETE FROM users WHERE id LIKE 'dup-%'`);
  });

  it('rejects a second row whose email differs only by case', async () => {
    await db.execute(
      sql`INSERT INTO users (id, email) VALUES ('dup-lower', 'dup@example.com')`,
    );

    await expect(
      db.execute(
        sql`INSERT INTO users (id, email) VALUES ('dup-upper', 'DUP@example.com')`,
      ),
    ).rejects.toThrow();
  });

  it('still allows several rows with no email at all', async () => {
    await db.execute(sql`INSERT INTO users (id, email) VALUES ('dup-null-a', NULL)`);
    await db.execute(sql`INSERT INTO users (id, email) VALUES ('dup-null-b', NULL)`);

    const rows = await db.execute<{ n: number }>(
      sql`SELECT count(*)::int AS n FROM users WHERE id LIKE 'dup-null-%'`,
    );
    expect(rows.rows[0]!.n).toBe(2);
  });

  it('does not abort the boot when existing rows already collide', async () => {
    await db.execute(sql`DROP INDEX IF EXISTS users_email_lower_unique`);
    await db.execute(sql`
      INSERT INTO users (id, email)
      VALUES ('dup-lower', 'dup@example.com'), ('dup-upper', 'DUP@example.com')
    `);

    // The migration must survive: a pre-existing collision is a data problem to
    // clean up, not a reason to refuse to serve requests.
    await expect(applyAuthSchema()).resolves.toBeUndefined();

    const before = await db.execute<{ n: number }>(
      sql`SELECT count(*)::int AS n FROM pg_indexes WHERE indexname = 'users_email_lower_unique'`,
    );
    expect(before.rows[0]!.n).toBe(0);

    // Once the duplicate is gone the next boot creates the index.
    await db.execute(sql`DELETE FROM users WHERE id = 'dup-upper'`);
    await applyAuthSchema();

    const after = await db.execute<{ n: number }>(
      sql`SELECT count(*)::int AS n FROM pg_indexes WHERE indexname = 'users_email_lower_unique'`,
    );
    expect(after.rows[0]!.n).toBe(1);
  });
});

// ── Fix 4 — stored hashes keep working across a cost change ─────────────────

describe('POST /api/auth/login — legacy stored hash', () => {
  it('signs in an account whose hash predates the parameter-encoded format', async () => {
    // `scrypt$<salt>$<key>` at the original N=16384, as written before the cost
    // was raised. Such a row must still be able to sign in.
    const scryptAsync = promisify(crypto.scrypt) as (
      password: crypto.BinaryLike,
      salt: crypto.BinaryLike,
      keylen: number,
      options: crypto.ScryptOptions,
    ) => Promise<Buffer>;
    const salt = crypto.randomBytes(16);
    const key = await scryptAsync(ADMIN_PASSWORD, salt, 64, {
      N: 16384,
      r: 8,
      p: 1,
      maxmem: 64 * 1024 * 1024,
    });
    const legacy = `scrypt$${salt.toString('hex')}$${key.toString('hex')}`;

    await db.execute(
      sql`UPDATE users SET password_hash = ${legacy} WHERE id = ${ADMIN_ID}`,
    );

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(ADMIN_ID);
  });
});
