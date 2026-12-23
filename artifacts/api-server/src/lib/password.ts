/**
 * Password hashing for credential login.
 *
 * Uses `scrypt` from Node's built-in `crypto` — deliberately not bcrypt or
 * argon2, which are native modules that `build.mjs` externalises and that are
 * not guaranteed to survive the hosting runtime.
 *
 * Stored format: `scrypt$<N>$<r>$<p>$<saltHex>$<keyHex>`
 *   salt — 16 random bytes
 *   key  — 64 bytes derived with the parameters named in the string
 *
 * The cost parameters are part of the stored value, so raising them later only
 * affects newly written hashes; existing rows keep verifying at the cost they
 * were written with and can be re-hashed whenever their owner next signs in.
 *
 * The original format had no parameters (`scrypt$<saltHex>$<keyHex>`) and was
 * always N=16384, r=8, p=1. Such values still verify, at those parameters.
 */
import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(crypto.scrypt) as (
  password: crypto.BinaryLike,
  salt: crypto.BinaryLike,
  keylen: number,
  options: crypto.ScryptOptions,
) => Promise<Buffer>;

const SCHEME = 'scrypt';
const SALT_BYTES = 16;
const KEY_BYTES = 64;

interface ScryptParams {
  N: number;
  r: number;
  p: number;
}

/**
 * OWASP guidance as of this change: N=2^17, r=8, p=1. Measured at ~316ms per
 * hash on the deployment target, which is acceptable for a login endpoint.
 */
const CURRENT_PARAMS: ScryptParams = { N: 131072, r: 8, p: 1 };

/** The parameters every hash written in the original format was made with. */
const LEGACY_PARAMS: ScryptParams = { N: 16384, r: 8, p: 1 };

/**
 * scrypt needs 128 * N * r bytes, so N=2^17, r=8 needs 128 MiB. Node's default
 * `maxmem` is 32 MiB, far too little, so it is set explicitly — and generously
 * enough that a future bump of N does not have to touch it.
 */
const MAXMEM = 256 * 1024 * 1024;

/**
 * Upper bound on the work a *stored* string may ask for. The parameters now
 * come out of the database rather than out of this file, and a row asking for
 * N=2^30 would otherwise have the process try to allocate ~1 TiB. Anything
 * above the bound is treated as a malformed hash.
 */
const MAX_STORED_N = 1 << 20;
const MAX_STORED_R = 32;
const MAX_STORED_P = 16;

function scryptOptions(params: ScryptParams): crypto.ScryptOptions {
  return { ...params, maxmem: MAXMEM };
}

/**
 * A valid hash of a random throwaway string, used to equalise the work done on
 * the unknown-email login path so that it cannot be distinguished from a wrong
 * password by response timing. It is not a credential for anything.
 *
 * It must be kept at CURRENT_PARAMS: a dummy left at a lower cost would make
 * the unknown-email path measurably faster than a real one, which is the exact
 * account-enumeration oracle it exists to close. password.test.ts asserts this.
 */
export const DUMMY_PASSWORD_HASH =
  'scrypt$131072$8$1$739b718b61a6e8a6d208aa8bdac5389f$c6ff7cd9e3482c7b21cfc8ab9f557e050b20f6745fa21f991f0fde134b115dc979a0dfb4dcaf92f9690e38631ffff393fced7e3d2e5a88f1451bc8a2d06a33cc';

/** Hashes a plaintext password into the storable form. */
export async function hashPassword(plain: string): Promise<string> {
  const salt = crypto.randomBytes(SALT_BYTES);
  const key = await scryptAsync(
    plain,
    salt,
    KEY_BYTES,
    scryptOptions(CURRENT_PARAMS),
  );
  const { N, r, p } = CURRENT_PARAMS;
  return `${SCHEME}$${N}$${r}$${p}$${salt.toString('hex')}$${key.toString('hex')}`;
}

/**
 * Verifies a plaintext password against a stored hash.
 *
 * Returns `false` — never throws — for an empty, malformed or unknown-scheme
 * stored value, so a corrupt row cannot turn a failed login into a 500.
 */
export async function verifyPassword(
  plain: string,
  stored: string,
): Promise<boolean> {
  const parsed = parseStoredHash(stored);
  if (!parsed) return false;

  let key: Buffer;
  try {
    key = await scryptAsync(
      plain,
      parsed.salt,
      parsed.key.length,
      scryptOptions(parsed.params),
    );
  } catch {
    // Parameters that the runtime refuses (e.g. an N that overflows maxmem) are
    // a corrupt row, not a server fault.
    return false;
  }
  return crypto.timingSafeEqual(key, parsed.key);
}

function parseStoredHash(
  stored: string,
): { salt: Buffer; key: Buffer; params: ScryptParams } | null {
  if (typeof stored !== 'string') return null;

  const parts = stored.split('$');

  // `scrypt$salt$key` — the original parameterless format.
  if (parts.length === 3) {
    const [scheme, saltHex, keyHex] = parts as [string, string, string];
    if (scheme !== SCHEME) return null;
    const material = decodeMaterial(saltHex, keyHex);
    return material ? { ...material, params: LEGACY_PARAMS } : null;
  }

  // `scrypt$N$r$p$salt$key` — the current format.
  if (parts.length === 6) {
    const [scheme, nRaw, rRaw, pRaw, saltHex, keyHex] = parts as [
      string,
      string,
      string,
      string,
      string,
      string,
    ];
    if (scheme !== SCHEME) return null;

    const params = parseParams(nRaw, rRaw, pRaw);
    if (!params) return null;

    const material = decodeMaterial(saltHex, keyHex);
    return material ? { ...material, params } : null;
  }

  return null;
}

function parseParams(
  nRaw: string,
  rRaw: string,
  pRaw: string,
): ScryptParams | null {
  const N = parsePositiveInt(nRaw);
  const r = parsePositiveInt(rRaw);
  const p = parsePositiveInt(pRaw);
  if (N === null || r === null || p === null) return null;

  // N must be a power of two; scrypt rejects anything else.
  if ((N & (N - 1)) !== 0) return null;
  if (N > MAX_STORED_N || r > MAX_STORED_R || p > MAX_STORED_P) return null;

  return { N, r, p };
}

function parsePositiveInt(value: string): number | null {
  if (!/^[0-9]+$/.test(value)) return null;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) return null;
  return parsed;
}

function decodeMaterial(
  saltHex: string,
  keyHex: string,
): { salt: Buffer; key: Buffer } | null {
  const salt = decodeHex(saltHex);
  const key = decodeHex(keyHex);
  if (!salt || !key) return null;
  if (salt.length !== SALT_BYTES || key.length !== KEY_BYTES) return null;

  return { salt, key };
}

function decodeHex(value: string): Buffer | null {
  if (value.length === 0 || value.length % 2 !== 0) return null;
  if (!/^[0-9a-fA-F]+$/.test(value)) return null;
  return Buffer.from(value, 'hex');
}
