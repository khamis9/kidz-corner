import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

// scrypt cost parameters. Fixed and versioned into the hash string itself
// (rather than assumed) so a future tuning change never breaks verifying
// hashes generated under the old parameters.
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;

// Delimiter is ":" and both binary fields are base64url — NOT the more
// common "$"-delimited, standard-base64 crypt format. This hash string
// gets stored as an .env value, and Vite's .env loader performs
// shell-style "$VAR" expansion: a "$"-delimited, standard-base64 hash
// (which can itself contain "$"-adjacent alphanumeric runs that look like
// variable references, and "+", "/", "=" from standard base64) gets
// silently corrupted on load. ":" and base64url (A-Za-z0-9-_) sidestep
// this entirely.
const DELIMITER = ":";

/** Produces a self-describing hash string: scrypt:N:r:p:saltBase64Url:hashBase64Url. */
export function hashPassword(password: string): string {
  const salt = randomBytes(SALT_LENGTH);
  const derivedKey = scryptSync(password, salt, KEY_LENGTH, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P });
  return [
    "scrypt",
    SCRYPT_N,
    SCRYPT_R,
    SCRYPT_P,
    salt.toString("base64url"),
    derivedKey.toString("base64url"),
  ].join(DELIMITER);
}

/** Verifies `password` against a hash produced by hashPassword, using timingSafeEqual. */
export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(DELIMITER);
  if (parts.length !== 6 || parts[0] !== "scrypt") {
    return false;
  }

  const [, nStr, rStr, pStr, saltB64, hashB64] = parts;
  const N = Number(nStr);
  const r = Number(rStr);
  const p = Number(pStr);
  if (!Number.isInteger(N) || !Number.isInteger(r) || !Number.isInteger(p) || N <= 0 || r <= 0 || p <= 0) {
    return false;
  }

  let salt: Buffer;
  let expected: Buffer;
  try {
    salt = Buffer.from(saltB64, "base64url");
    expected = Buffer.from(hashB64, "base64url");
  } catch {
    return false;
  }
  if (salt.length === 0 || expected.length === 0) {
    return false;
  }

  const actual = scryptSync(password, salt, expected.length, { N, r, p });
  // Lengths always match here since we derive `actual` at `expected.length`,
  // but timingSafeEqual throws on mismatched lengths, so guard explicitly.
  if (actual.length !== expected.length) {
    return false;
  }
  return timingSafeEqual(actual, expected);
}
