/**
 * Password hashing for credential login.
 *
 * Uses `scrypt` from Node's built-in `crypto` — deliberately not bcrypt or
 * argon2, which are native modules that `build.mjs` externalises and that are
 * not guaranteed to survive the hosting runtime.
 *
 * Stored format: `scrypt$<saltHex>$<keyHex>`
 *   salt — 16 random bytes
 *   key  — 64 bytes derived with N=16384, r=8, p=1
 *
 * The parameters are fixed constants rather than encoded in the string. If they
 * ever change, every stored hash must be regenerated (there are only seeded
 * demo accounts, so that is a seed re-run).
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

/**
 * N=16384, r=8, p=1 needs 128 * N * r = 16 MiB of memory. Node's default
 * `maxmem` is 32 MiB, which is enough, but it is set explicitly so a change to
 * the cost parameters fails loudly rather than silently depending on the
 * default.
 */
const SCRYPT_OPTIONS: crypto.ScryptOptions = {
  N: 16384,
  r: 8,
  p: 1,
  maxmem: 64 * 1024 * 1024,
};

/**
 * A valid hash of a random throwaway string, used to equalise the work done on
 * the unknown-email login path so that it cannot be distinguished from a wrong
 * password by response timing. It is not a credential for anything.
 */
export const DUMMY_PASSWORD_HASH =
  'scrypt$74da4a0939edbb30535afb78f2f8d61c$960899188c75a432f36a805e8c0d84d0b013d59f17125006e3c996969ee52c8cbd97362a092d609c28c960e4a5a206baa9f9f2a7ade6ba583ebea3472af0ecad';

/** Hashes a plaintext password into the storable `scrypt$salt$key` form. */
export async function hashPassword(plain: string): Promise<string> {
  const salt = crypto.randomBytes(SALT_BYTES);
  const key = await scryptAsync(plain, salt, KEY_BYTES, SCRYPT_OPTIONS);
  return `${SCHEME}$${salt.toString('hex')}$${key.toString('hex')}`;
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

  const key = await scryptAsync(
    plain,
    parsed.salt,
    parsed.key.length,
    SCRYPT_OPTIONS,
  );
  return crypto.timingSafeEqual(key, parsed.key);
}

function parseStoredHash(
  stored: string,
): { salt: Buffer; key: Buffer } | null {
  if (typeof stored !== 'string') return null;

  const parts = stored.split('$');
  if (parts.length !== 3) return null;

  const [scheme, saltHex, keyHex] = parts as [string, string, string];
  if (scheme !== SCHEME) return null;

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
