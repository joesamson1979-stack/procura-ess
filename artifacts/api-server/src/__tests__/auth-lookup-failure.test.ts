/**
 * Fix 3 — an auth lookup that failed must not be read as "anonymous caller".
 *
 * authMiddleware logs and continues unauthenticated when the session or `users`
 * SELECT errors. For guarded routes that fails closed and is right. But
 * POST /rfqs and POST /installer-applications treat "no user" as a legitimate
 * anonymous submission and then write a row with a NULL owner — so one failed
 * SELECT silently detaches a signed-in user's submission from their portal,
 * and still answers 2xx.
 *
 * This matters most right after a cold start: on Netlify the database scales to
 * zero after five minutes idle and the first query after wake is this one.
 *
 * Two halves:
 *   – the middleware marks the request when it could not tell;
 *   – the two write paths refuse rather than writing an unowned row.
 */

import cookieParser from 'cookie-parser';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { sql } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { db, pool } from '@workspace/db';

import { createSession, SESSION_COOKIE } from '../lib/auth';
import { applyAuthSchema } from '../lib/auth-schema';
import { authMiddleware } from '../middlewares/authMiddleware';
import installerApplicationsRouter from '../routes/installer-applications';
import rfqsRouter from '../routes/rfqs';

const USER_ID = 'lookup-failure-user';
const USER_EMAIL = 'lookup-failure@example.com';

const VALID_RFQ = {
  company: 'Lookup Failure Oy',
  contactName: 'Test Caller',
  email: 'caller@example.com',
  phone: '+358401234567',
  municipality: 'Helsinki',
  projectType: 'battery',
  customerType: 'commercial' as const,
  hasSolar: false,
  backupRequired: false,
  vppInterest: false,
};

const VALID_INSTALLER_APP = {
  companyName: 'Lookup Failure Asennus Oy',
  contactName: 'Test Installer',
  email: 'installer@example.com',
  phone: '+358407654321',
  municipality: 'Espoo',
};

async function countRows(table: 'rfqs' | 'installer_applications'): Promise<number> {
  const result =
    table === 'rfqs'
      ? await db.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM rfqs`)
      : await db.execute<{ n: number }>(
          sql`SELECT count(*)::int AS n FROM installer_applications`,
        );
  return result.rows[0]!.n;
}

beforeAll(async () => {
  await applyAuthSchema();
  await db.execute(sql`CREATE SEQUENCE IF NOT EXISTS rfq_number_seq START 1 INCREMENT 1`);
  await db.execute(sql`CREATE SEQUENCE IF NOT EXISTS app_number_seq START 1 INCREMENT 1`);
});

afterAll(async () => {
  await db.execute(sql`DELETE FROM users WHERE id = ${USER_ID}`);
  await pool.end();
});

// ── the middleware marks a request it could not resolve ─────────────────────

describe('authMiddleware', () => {
  let app: Express;

  beforeEach(async () => {
    await db.execute(sql`DELETE FROM users WHERE id = ${USER_ID}`);
    await db.execute(sql`
      INSERT INTO users (id, email, first_name, last_name, role)
      VALUES (${USER_ID}, ${USER_EMAIL}, 'Lookup', 'Failure', 'user')
    `);

    app = express();
    app.use(cookieParser());
    app.use(express.json());
    app.use(authMiddleware);
    app.get('/probe', (req: Request, res: Response) => {
      res.json({
        authed: req.isAuthenticated(),
        lookupFailed: req.authLookupFailed === true,
      });
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('does not mark a request that resolved normally', async () => {
    const sid = await createSession({
      user: {
        id: USER_ID,
        email: USER_EMAIL,
        firstName: 'Lookup',
        lastName: 'Failure',
        profileImageUrl: null,
        role: 'user',
      },
    });

    const res = await request(app)
      .get('/probe')
      .set('Cookie', `${SESSION_COOKIE}=${sid}`);

    expect(res.body).toEqual({ authed: true, lookupFailed: false });
  });

  it('does not mark a request that simply has no session', async () => {
    const res = await request(app).get('/probe');
    expect(res.body).toEqual({ authed: false, lookupFailed: false });
  });

  it('marks the request when the users SELECT errors', async () => {
    const sid = await createSession({
      user: {
        id: USER_ID,
        email: USER_EMAIL,
        firstName: 'Lookup',
        lastName: 'Failure',
        profileImageUrl: null,
        role: 'user',
      },
    });

    // The session SELECT is the first db.select() of the request and the users
    // SELECT the second; fail only the second.
    const realSelect = db.select.bind(db) as typeof db.select;
    let calls = 0;
    vi.spyOn(db, 'select').mockImplementation(((...args: never[]) => {
      calls += 1;
      if (calls === 2) throw new Error('Connection terminated unexpectedly');
      return (realSelect as (...a: never[]) => unknown)(...args);
    }) as typeof db.select);

    const res = await request(app)
      .get('/probe')
      .set('Cookie', `${SESSION_COOKIE}=${sid}`);

    expect(res.body).toEqual({ authed: false, lookupFailed: true });
  });

  it('marks the request when the session SELECT errors', async () => {
    vi.spyOn(db, 'select').mockImplementation((() => {
      throw new Error('Connection terminated unexpectedly');
    }) as typeof db.select);

    const res = await request(app)
      .get('/probe')
      .set('Cookie', `${SESSION_COOKIE}=${'f'.repeat(64)}`);

    expect(res.body).toEqual({ authed: false, lookupFailed: true });
  });
});

// ── the public write paths refuse an unresolvable request ───────────────────

describe('public write paths when the auth lookup failed', () => {
  let app: Express;
  let lookupFailed = false;

  beforeAll(() => {
    app = express();
    app.use(express.json());
    app.use((req: Request, _res: Response, next: NextFunction) => {
      // Stands in for authMiddleware: an anonymous request, optionally one whose
      // owner could not be determined.
      req.isAuthenticated = function (this: Request) {
        return this.user != null;
      } as Request['isAuthenticated'];
      if (lookupFailed) req.authLookupFailed = true;
      next();
    });
    app.use('/api', rfqsRouter);
    app.use('/api', installerApplicationsRouter);
  });

  beforeEach(() => {
    lookupFailed = false;
  });

  it('POST /rfqs returns 503 and writes nothing', async () => {
    lookupFailed = true;
    const before = await countRows('rfqs');

    const res = await request(app).post('/api/rfqs').send(VALID_RFQ);

    expect(res.status).toBe(503);
    expect(await countRows('rfqs')).toBe(before);
  });

  it('POST /installer-applications returns 503 and writes nothing', async () => {
    lookupFailed = true;
    const before = await countRows('installer_applications');

    const res = await request(app)
      .post('/api/installer-applications')
      .send(VALID_INSTALLER_APP);

    expect(res.status).toBe(503);
    expect(await countRows('installer_applications')).toBe(before);
  });

  it('still accepts a genuinely anonymous RFQ', async () => {
    const res = await request(app).post('/api/rfqs').send(VALID_RFQ);

    expect(res.status).toBe(201);
    expect(res.body.replitUserId ?? null).toBeNull();

    await db.execute(sql`DELETE FROM rfqs WHERE id = ${res.body.id}`);
  });

  it('still accepts a genuinely anonymous installer application', async () => {
    const res = await request(app)
      .post('/api/installer-applications')
      .send(VALID_INSTALLER_APP);

    expect(res.status).toBe(201);

    await db.execute(
      sql`DELETE FROM installer_applications WHERE id = ${res.body.id}`,
    );
  });
});
