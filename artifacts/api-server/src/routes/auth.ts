/**
 * Credential authentication routes.
 *
 *   POST /auth/login  — email + password → session cookie
 *   POST /auth/logout — destroys the session, clears the cookie
 *   GET  /auth/user   — returns the current user from the session (JSON)
 *
 * Accounts are rows in the `users` table with a scrypt `password_hash`; see
 * lib/password.ts. Sessions are rows in `sessions` behind an opaque `sid`
 * cookie; see lib/auth.ts. Everything downstream of `req.user` is unchanged by
 * how the session was minted.
 */
import { GetCurrentAuthUserResponse } from '@workspace/api-zod';
import { db, usersTable } from '@workspace/db';
import { sql } from 'drizzle-orm';
import { Router, type IRouter, type Request, type Response } from 'express';

import {
  clearSession,
  createSession,
  getSessionId,
  SESSION_COOKIE,
  SESSION_TTL,
} from '../lib/auth';
import { DUMMY_PASSWORD_HASH, verifyPassword } from '../lib/password';

/**
 * One message for every failure. A caller must not be able to tell an unknown
 * email from a known email with the wrong password.
 */
const INVALID_CREDENTIALS = 'Invalid email or password';

const router: IRouter = Router();

/**
 * Whether the `sid` cookie should carry `Secure`.
 *
 * It must in production: the cookie is a bearer credential and has no business
 * travelling in clear. But it cannot be set unconditionally, because a browser
 * silently *discards* a `Secure` cookie that arrived over plain http. Hard-code
 * it and local development breaks in the most confusing way available — the
 * login answers 200 with a `Set-Cookie` visibly on the wire, and the very next
 * request arrives with no session, as though the credentials had been wrong.
 *
 * So the flag follows the connection. In production it is always set: Netlify
 * terminates TLS and forwards `x-forwarded-proto: https`, which the app's
 * `trust proxy` setting turns into `req.secure`, so this is belt and braces
 * rather than a second chance to get it wrong. Outside production it is set
 * only when the request itself arrived over TLS, which leaves `pnpm dev` and
 * the Playwright suite on http://localhost working.
 */
function shouldUseSecureCookie(req: Request): boolean {
  return process.env.NODE_ENV === 'production' || req.secure;
}

function setSessionCookie(req: Request, res: Response, sid: string) {
  res.cookie(SESSION_COOKIE, sid, {
    httpOnly: true,
    secure: shouldUseSecureCookie(req),
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL,
  });
}

function parseLoginBody(
  body: unknown,
): { email: string; password: string } | null {
  if (typeof body !== 'object' || body === null) return null;
  const { email, password } = body as Record<string, unknown>;
  if (typeof email !== 'string' || typeof password !== 'string') return null;

  const trimmed = email.trim();
  if (trimmed.length === 0 || trimmed.length > 320) return null;
  if (password.length === 0 || password.length > 1024) return null;

  return { email: trimmed, password };
}

router.get('/auth/user', (req: Request, res: Response) => {
  res.json(
    GetCurrentAuthUserResponse.parse({
      user: req.isAuthenticated() ? req.user : null,
    }),
  );
});

router.post('/auth/login', async (req: Request, res: Response) => {
  const parsed = parseLoginBody(req.body);
  if (!parsed) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }

  const { email, password } = parsed;

  // Case-insensitive lookup: an address typed with different capitalisation is
  // the same account.
  const [user] = await db
    .select()
    .from(usersTable)
    .where(sql`lower(${usersTable.email}) = lower(${email})`)
    .limit(1);

  // Verify against a fixed dummy hash when there is no account or no password,
  // so the failure path costs the same work as a wrong password and the two
  // cannot be told apart by response timing.
  const storedHash = user?.passwordHash ?? DUMMY_PASSWORD_HASH;
  const ok = await verifyPassword(password, storedHash);

  if (!ok || !user?.passwordHash) {
    res.status(401).json({ error: INVALID_CREDENTIALS });
    return;
  }

  const authUser = {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    profileImageUrl: user.profileImageUrl,
    role: user.role,
  };

  // Serialise and validate BEFORE anything is written. `users.email` is a
  // nullable TEXT column with no format constraint, while the response schema
  // validates it with a strict `zod.email()`, so a malformed stored address
  // makes this throw. Validating after createSession would leave the caller
  // signed in — session row written, `Set-Cookie` already on the response —
  // and still answer 500: a login that both succeeded and failed.
  //
  // A stored address that is not an address is a server-side data fault, not
  // something the caller got wrong: the credentials were correct. So it is a
  // 500, not a 401. A 401 would be a lie, and would make the account silently
  // unloginable with nothing in the logs to say why.
  let body: unknown;
  try {
    body = GetCurrentAuthUserResponse.parse({ user: authUser });
  } catch (err) {
    req.log?.error(
      { err, userId: user.id },
      'Stored user row failed response validation — no session minted',
    );
    res.status(500).json({ error: 'Account record is invalid' });
    return;
  }

  // A fresh random sid every time: an existing session id presented by the
  // caller is never reused or extended.
  const sid = await createSession({ user: authUser });
  setSessionCookie(req, res, sid);

  res.status(200).json(body);
});

router.post('/auth/logout', async (req: Request, res: Response) => {
  const sid = getSessionId(req);
  await clearSession(res, sid);
  res.status(204).end();
});

export default router;
