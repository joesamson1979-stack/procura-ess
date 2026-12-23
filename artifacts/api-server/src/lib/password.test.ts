/**
 * Fix 4 — scrypt cost and parameter encoding.
 *
 * Two properties are asserted here:
 *
 *   1. New hashes are minted at the current OWASP guidance (N=2^17, r=8, p=1)
 *      and carry their parameters in the stored string, so the cost can be
 *      raised again later without reseeding every row.
 *   2. Hashes stored in the original parameterless `scrypt$salt$key` form still
 *      verify, at the parameters they were made with.
 *
 * No database is touched — password.ts is pure.
 */
import crypto from 'node:crypto';
import { promisify } from 'node:util';

import { describe, expect, it } from 'vitest';

import {
  DUMMY_PASSWORD_HASH,
  hashPassword,
  verifyPassword,
} from './password';

const scryptAsync = promisify(crypto.scrypt) as (
  password: crypto.BinaryLike,
  salt: crypto.BinaryLike,
  keylen: number,
  options: crypto.ScryptOptions,
) => Promise<Buffer>;

/** OWASP, as of this change: N=2^17, r=8, p=1. */
const EXPECTED_N = 131072;
const EXPECTED_R = 8;
const EXPECTED_P = 1;

/** A hash in the original parameterless format, at the old N=16384 cost. */
async function legacyHash(plain: string): Promise<string> {
  const salt = crypto.randomBytes(16);
  const key = await scryptAsync(plain, salt, 64, {
    N: 16384,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
  });
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`;
}

describe('stored hash format', () => {
  it('encodes N, r and p alongside the salt and key', async () => {
    const stored = await hashPassword('hunter2');
    const parts = stored.split('$');

    expect(parts).toHaveLength(6);
    expect(parts[0]).toBe('scrypt');
    expect(Number(parts[1])).toBe(EXPECTED_N);
    expect(Number(parts[2])).toBe(EXPECTED_R);
    expect(Number(parts[3])).toBe(EXPECTED_P);
    expect(parts[4]).toMatch(/^[0-9a-f]{32}$/);
    expect(parts[5]).toMatch(/^[0-9a-f]{128}$/);
  });

  it('round-trips through verifyPassword', async () => {
    const stored = await hashPassword('hunter2');
    expect(await verifyPassword('hunter2', stored)).toBe(true);
    expect(await verifyPassword('hunter3', stored)).toBe(false);
  });

  it('mints the dummy hash at the same cost as a real one', () => {
    // The unknown-email login path verifies against DUMMY_PASSWORD_HASH. If it
    // were left at the old cost the two failure paths would differ by ~280ms
    // and an attacker could enumerate accounts by response timing.
    const parts = DUMMY_PASSWORD_HASH.split('$');
    expect(parts).toHaveLength(6);
    expect(Number(parts[1])).toBe(EXPECTED_N);
    expect(Number(parts[2])).toBe(EXPECTED_R);
    expect(Number(parts[3])).toBe(EXPECTED_P);
  });
});

describe('backward compatibility', () => {
  it('verifies a hash stored in the parameterless legacy format', async () => {
    const stored = await legacyHash('hunter2');
    expect(stored.split('$')).toHaveLength(3);
    expect(await verifyPassword('hunter2', stored)).toBe(true);
    expect(await verifyPassword('wrong', stored)).toBe(false);
  });
});

describe('malformed stored values', () => {
  it('returns false rather than throwing', async () => {
    expect(await verifyPassword('hunter2', '')).toBe(false);
    expect(await verifyPassword('hunter2', 'not-a-hash')).toBe(false);
    expect(await verifyPassword('hunter2', 'scrypt$zz$zz')).toBe(false);
    expect(await verifyPassword('hunter2', 'bcrypt$aa$bb')).toBe(false);
    expect(await verifyPassword('hunter2', 'scrypt$x$8$1$aa$bb')).toBe(false);
    expect(await verifyPassword('hunter2', 'scrypt$16384$8$1$$')).toBe(false);
  });

  it('refuses parameters that would exhaust memory instead of attempting them', async () => {
    // A stored string is data, and with the parameters now read from it a row
    // saying N=2^30 would otherwise ask scrypt for ~1 TiB.
    const salt = 'aa'.repeat(16);
    const key = 'bb'.repeat(64);
    const started = performance.now();
    expect(
      await verifyPassword('hunter2', `scrypt$1073741824$8$1$${salt}$${key}`),
    ).toBe(false);
    expect(performance.now() - started).toBeLessThan(1000);
  });
});
