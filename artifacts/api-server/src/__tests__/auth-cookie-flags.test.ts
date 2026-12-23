/**
 * Attributes of the `sid` cookie minted by POST /api/auth/login.
 *
 * `Secure` is the one attribute that cannot simply be hard-coded. A browser
 * silently refuses to store a `Secure` cookie delivered over plain `http`, so
 * setting it unconditionally makes the login form appear to succeed — 200, a
 * `Set-Cookie` on the wire — while the next request arrives with no session at
 * all. That is how the app is run locally (`pnpm dev` on http://localhost) and
 * how the Playwright suite drives it, so the flag has to follow the connection:
 * always on in production, and in development only when the request itself
 * arrived over TLS.
 *
 * These tests pin both halves of that rule. `HttpOnly`, `SameSite` and `Path`
 * are unconditional and are pinned here too, so a later edit to the cookie
 * options cannot quietly drop one.
 */
import express, { type Express } from 'express';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { sql } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { db, pool } from '@workspace/db';

import { hashPassword } from '../lib/password';
import { SESSION_COOKIE } from '../lib/auth';
import { authMiddleware } from '../middlewares/authMiddleware';
import authRouter from '../routes/auth';

const EMAIL = 'cookie-flags@procuraess.fi';
const PASSWORD = 'procura-demo-2027';
const USER_ID = 'cookie-flags-user';

/**
 * `trustProxy` mirrors app.ts, which trusts one forwarding hop. With it set,
 * `x-forwarded-proto: https` makes `req.secure` true — exactly what Netlify
 * sends in front of the server.
 */
function buildApp(): Express {
  const app = express();
  app.set('trust proxy', 1);
  app.use(cookieParser());
  app.use(express.json());
  app.use(authMiddleware);
  app.use('/api', authRouter);
  return app;
}

function sidCookieHeader(res: request.Response): string {
  const all = (res.headers['set-cookie'] as unknown as string[]) ?? [];
  const header = all.find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  if (!header) throw new Error('login did not set a sid cookie');
  return header;
}

let app: Express;
const originalNodeEnv = process.env.NODE_ENV;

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
  await db.execute(sql`DELETE FROM users WHERE id = ${USER_ID}`);
  const passwordHash = await hashPassword(PASSWORD);
  await db.execute(sql`
    INSERT INTO users (id, email, first_name, last_name, role, password_hash)
    VALUES (${USER_ID}, ${EMAIL}, 'Cookie', 'Flags', 'admin', ${passwordHash})
  `);
});

afterEach(() => {
  if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalNodeEnv;
});

function login() {
  return request(app).post('/api/auth/login').send({ email: EMAIL, password: PASSWORD });
}

describe('sid cookie attributes', () => {
  it('omits Secure for a plain http request outside production', async () => {
    process.env.NODE_ENV = 'development';
    const res = await login();

    expect(res.status).toBe(200);
    expect(sidCookieHeader(res)).not.toMatch(/;\s*Secure/i);
  });

  it('sets Secure in production', async () => {
    process.env.NODE_ENV = 'production';
    const res = await login();

    expect(res.status).toBe(200);
    expect(sidCookieHeader(res)).toMatch(/;\s*Secure/i);
  });

  it('sets Secure outside production when the request arrived over https', async () => {
    process.env.NODE_ENV = 'development';
    const res = await request(app)
      .post('/api/auth/login')
      .set('X-Forwarded-Proto', 'https')
      .send({ email: EMAIL, password: PASSWORD });

    expect(res.status).toBe(200);
    expect(sidCookieHeader(res)).toMatch(/;\s*Secure/i);
  });

  it('is always HttpOnly, SameSite=Lax and scoped to /', async () => {
    process.env.NODE_ENV = 'development';
    const header = sidCookieHeader(await login());

    expect(header).toMatch(/;\s*HttpOnly/i);
    expect(header).toMatch(/;\s*SameSite=Lax/i);
    expect(header).toMatch(/;\s*Path=\//i);
  });
});
