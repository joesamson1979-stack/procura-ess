/**
 * Validation for the `returnTo` query parameter the login page honours.
 *
 * `returnTo` is set by `useAuth().login()` when an auth wall bounces someone to
 * /login, but anyone can put anything there. Navigating to it unchecked makes
 * the sign-in form an open redirect — `/login?returnTo=https://evil.example`
 * would send a visitor who trusted this domain somewhere else, and a phishing
 * page reached from a real procuraess.fi link is far more convincing than one
 * reached from an email.
 *
 * The rule is deliberately narrow: an application-rooted path and nothing else.
 */

/** Longer than any real route; a path past this is junk or an attack. */
const MAX_LENGTH = 2048;

/**
 * Returns `raw` if it is a path inside this application, otherwise `fallback`.
 *
 * Accepted: a single leading `/`, then anything printable — query string and
 * fragment included.
 *
 * Refused: absolute URLs, protocol-relative URLs (`//host`, and the `\` and
 * percent-encoded forms browsers normalise into one), anything not rooted at
 * `/`, control characters, and absurd lengths.
 */
export function safeReturnTo(
  raw: string | null | undefined,
  fallback = '/',
): string {
  if (typeof raw !== 'string') return fallback;

  const candidate = raw.trim();
  if (candidate.length === 0 || candidate.length > MAX_LENGTH) return fallback;

  // Control characters can split a header or smuggle a second target past a
  // naive check; nothing legitimate contains them.
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(candidate)) return fallback;

  if (!candidate.startsWith('/')) return fallback;

  // Everything that can act as `//` once a browser normalises the authority:
  // a literal second slash or backslash, or either of them percent-encoded.
  if (/^[/\\]{2}/.test(candidate)) return fallback;
  if (/^\/(?:%2f|%5c)/i.test(candidate)) return fallback;

  return candidate;
}
