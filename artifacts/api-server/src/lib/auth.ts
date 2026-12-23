/**
 * Session management + route middleware for credential authentication.
 *
 * Session data is stored in the `sessions` PostgreSQL table.
 * Authentication state is set on `req.user` by authMiddleware (see
 * src/middlewares/authMiddleware.ts) before any route handler runs.
 *
 * requireAuth    — 401 if no valid session
 * requireAdminAuth — 401 if no session, 403 if not admin
 * requireResolvedAuth — 503 if the lookup failed, for public write routes that
 *                       record the signed-in user as the row's owner
 */
import crypto from 'crypto';
import type { AuthUser } from '@workspace/api-zod';
import { db, sessionsTable } from '@workspace/db';
import { eq } from 'drizzle-orm';
import { type Request, type Response, type NextFunction } from 'express';

export const SESSION_COOKIE = 'sid';
export const SESSION_TTL = 7 * 24 * 60 * 60 * 1000;

/**
 * Everything the session needs to identify its owner. The row is the single
 * source of truth for "is this request signed in"; authMiddleware re-reads the
 * `users` row on each request so a deleted or demoted account takes effect
 * immediately.
 */
export interface SessionData {
  user: AuthUser;
}

export async function createSession(data: SessionData): Promise<string> {
  const sid = crypto.randomBytes(32).toString('hex');
  await db.insert(sessionsTable).values({
    sid,
    sess: data as unknown as Record<string, unknown>,
    expire: new Date(Date.now() + SESSION_TTL),
  });
  return sid;
}

export async function getSession(sid: string): Promise<SessionData | null> {
  const [row] = await db
    .select()
    .from(sessionsTable)
    .where(eq(sessionsTable.sid, sid));

  if (!row || row.expire < new Date()) {
    if (row) await deleteSession(sid);
    return null;
  }

  return row.sess as unknown as SessionData;
}

export async function deleteSession(sid: string): Promise<void> {
  await db.delete(sessionsTable).where(eq(sessionsTable.sid, sid));
}

export async function clearSession(res: Response, sid?: string): Promise<void> {
  if (sid) await deleteSession(sid);
  res.clearCookie(SESSION_COOKIE, { path: '/' });
}

export function getSessionId(req: Request): string | undefined {
  const authHeader = req.headers['authorization'];
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }
  return req.cookies?.[SESSION_COOKIE];
}

// ── Route middleware ──────────────────────────────────────────────────────────

/**
 * Requires an authenticated session.
 * Returns 401 if not signed in.
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: 'Unauthorised' });
    return;
  }
  next();
}

/**
 * Guards a route that is open to anonymous callers but records `req.user` as
 * the owner of what it writes.
 *
 * `requireAuth` fails closed on an unresolvable session, which is correct for a
 * guarded route. These routes cannot: to them "no user" is a legitimate
 * anonymous submission, so an auth lookup that errored would be written as a
 * row with a NULL owner, answered 2xx, and never appear in the submitter's
 * portal. On Netlify that is not a rare case — the database scales to zero
 * after five minutes idle and the first query after wake is this very lookup.
 *
 * So a request whose owner could not be determined is refused with 503, and the
 * caller can retry once the database is awake. A request that genuinely carried
 * no session is untouched and still goes through.
 */
export function requireResolvedAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (req.authLookupFailed === true && !req.isAuthenticated()) {
    res.set('Retry-After', '5');
    res.status(503).json({
      error:
        'Could not verify your session just now — please try again in a moment.',
    });
    return;
  }
  next();
}

/**
 * Requires an authenticated session with role='admin'.
 * Returns 401 if not signed in, 403 if signed in but not admin.
 */
export function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: 'Unauthorised' });
    return;
  }
  if (req.user.role !== 'admin') {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  next();
}
