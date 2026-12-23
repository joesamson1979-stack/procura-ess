/**
 * `returnTo` is attacker-controllable: it arrives on the login page as a query
 * parameter and the page navigates to it once the credentials are accepted.
 * Anything that is not a path inside this application has to be refused, or
 * `/login?returnTo=https://evil.example` turns the sign-in form into an open
 * redirect that borrows the site's credibility.
 */
import { describe, expect, it } from 'vitest';

import { safeReturnTo } from '../return-to';

describe('safeReturnTo', () => {
  it('keeps an ordinary in-app path', () => {
    expect(safeReturnTo('/admin')).toBe('/admin');
    expect(safeReturnTo('/procura-ess/admin/rfqs')).toBe('/procura-ess/admin/rfqs');
  });

  it('preserves the query string and fragment', () => {
    expect(safeReturnTo('/quote-request?type=commercial&kw=500')).toBe(
      '/quote-request?type=commercial&kw=500',
    );
    expect(safeReturnTo('/knowledge/article#section-2')).toBe(
      '/knowledge/article#section-2',
    );
  });

  it('falls back when nothing was supplied', () => {
    expect(safeReturnTo(null)).toBe('/');
    expect(safeReturnTo(undefined)).toBe('/');
    expect(safeReturnTo('')).toBe('/');
    expect(safeReturnTo('   ')).toBe('/');
  });

  it('uses the caller-supplied fallback', () => {
    expect(safeReturnTo(null, '/procura-ess/')).toBe('/procura-ess/');
    expect(safeReturnTo('https://evil.example', '/procura-ess/')).toBe('/procura-ess/');
  });

  it('rejects an absolute URL', () => {
    expect(safeReturnTo('https://evil.example/admin')).toBe('/');
    expect(safeReturnTo('http://evil.example')).toBe('/');
    expect(safeReturnTo('javascript:alert(1)')).toBe('/');
    expect(safeReturnTo('data:text/html,<script>alert(1)</script>')).toBe('/');
  });

  it('rejects a protocol-relative URL', () => {
    // `//evil.example` is a same-scheme absolute URL, not a local path.
    expect(safeReturnTo('//evil.example/admin')).toBe('/');
    expect(safeReturnTo('///evil.example')).toBe('/');
  });

  it('rejects backslash and encoded-slash variants of a protocol-relative URL', () => {
    // Browsers normalise `\` to `/` in the authority position.
    expect(safeReturnTo('/\\evil.example')).toBe('/');
    expect(safeReturnTo('\\\\evil.example')).toBe('/');
    expect(safeReturnTo('/%2fevil.example')).toBe('/');
    expect(safeReturnTo('/%5cevil.example')).toBe('/');
  });

  it('rejects anything that is not rooted at /', () => {
    expect(safeReturnTo('admin')).toBe('/');
    expect(safeReturnTo('../admin')).toBe('/');
  });

  it('rejects a path carrying control characters', () => {
    expect(safeReturnTo('/admin\n/evil')).toBe('/');
    expect(safeReturnTo('/admin\u0000')).toBe('/');
  });

  it('rejects an absurdly long path rather than navigating to it', () => {
    expect(safeReturnTo(`/${'a'.repeat(4096)}`)).toBe('/');
  });
});
