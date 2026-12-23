/**
 * Resolves the `sid` cookie (or `Authorization: Bearer <sid>`) into `req.user`.
 *
 * Runs on every request. A request with no session, an unknown or expired
 * session, or a session whose `users` row has since been deleted continues
 * unauthenticated — route guards (requireAuth / requireAdminAuth) decide what
 * that means. Nothing here throws on a bad session; a 500 on a stale cookie
 * would lock a user out of the whole site.
 *
 * "Not signed in" and "could not tell" are different answers, though, and a
 * route that writes a row owned by `req.user` has to be able to distinguish
 * them. When a lookup errors — rather than returning no row — this sets
 * `req.authLookupFailed`, and a route that would otherwise record an unowned
 * submission can refuse instead of silently dropping the owner.
 */
import type { AuthUser } from '@workspace/api-zod';
import { db, usersTable } from '@workspace/db';
import { eq } from 'drizzle-orm';
import { type NextFunction, type Request, type Response } from 'express';

import { clearSession, getSession, getSessionId } from '../lib/auth';

declare global {
  namespace Express {
    interface User extends AuthUser {}

    interface Request {
      isAuthenticated(): this is AuthedRequest;
      user?: User | undefined;
      /**
       * True when resolving the session or the `users` row threw, so this
       * request is unauthenticated only because the answer is unknown. Absent
       * (not false) on a request that resolved normally or carried no session.
       */
      authLookupFailed?: boolean | undefined;
    }

    export interface AuthedRequest {
      user: User;
    }
  }
}

export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  req.isAuthenticated = function (this: Request) {
    return this.user != null;
  } as Request['isAuthenticated'];

  const sid = getSessionId(req);
  if (!sid) {
    next();
    return;
  }

  let session: Awaited<ReturnType<typeof getSession>>;
  try {
    session = await getSession(sid);
  } catch (err) {
    // Database unreachable (e.g. a cold start). Continue unauthenticated rather
    // than 500-ing, and leave the session row alone so it survives the blip —
    // but mark the request, because a caller who presented a session is not the
    // same as a caller who presented none.
    req.log?.error({ err }, 'Session lookup failed');
    req.authLookupFailed = true;
    next();
    return;
  }

  if (!session?.user?.id) {
    await clearSession(res, sid);
    next();
    return;
  }

  // The session blob is a snapshot taken at login. Re-read the row so a
  // deleted account loses access and a role change takes effect at once.
  let row: typeof usersTable.$inferSelect | undefined;
  try {
    [row] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, session.user.id))
      .limit(1);
  } catch (err) {
    req.log?.error({ err }, 'User lookup failed');
    req.authLookupFailed = true;
    next();
    return;
  }

  if (!row) {
    // The account is gone. Destroy the session and clear the cookie.
    await clearSession(res, sid);
    next();
    return;
  }

  req.user = {
    id: row.id,
    email: row.email,
    firstName: row.firstName,
    lastName: row.lastName,
    profileImageUrl: row.profileImageUrl,
    role: row.role,
  };
  next();
}
