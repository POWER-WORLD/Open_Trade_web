import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import { promisify } from 'node:util';

const pbkdf2Async = promisify(crypto.pbkdf2);
const PBKDF2_PATTERN = /^pbkdf2\$(\d+)\$([a-f0-9]+)\$([a-f0-9]+)$/i;
const BCRYPT_PATTERN = /^\$2[aby]\$\d{2}\$/;
const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;

export async function hashPassword(password: string): Promise<string> {
  const SALT_ROUNDS = 10;
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (!password || !storedHash) return false;

  const match = PBKDF2_PATTERN.exec(storedHash);
  if (match) {
    const iterations = Number(match[1]);
    const salt = match[2];
    const expected = match[3];
    if (!Number.isFinite(iterations) || iterations <= 0 || expected.length % 2 !== 0) {
      return false;
    }
    const derivedBuf = await pbkdf2Async(password, salt, iterations, expected.length / 2, 'sha512');
    const expectedBuf = Buffer.from(expected, 'hex');
    if (derivedBuf.length !== expectedBuf.length) {
      return false;
    }
    return crypto.timingSafeEqual(derivedBuf, expectedBuf);
  }

  if (BCRYPT_PATTERN.test(storedHash)) {
    return bcrypt.compare(password, storedHash);
  }

  // Legacy support: older admin flows in server4 stored base64-encoded temporary passwords.
  // Require canonical base64 round-trip and printable UTF-8 to avoid treating arbitrary strings as plaintext.
  try {
    if (
      storedHash.length >= 8 &&
      storedHash.length % 4 === 0 &&
      BASE64_PATTERN.test(storedHash)
    ) {
      const decoded = Buffer.from(storedHash, 'base64');
      if (decoded.toString('base64') === storedHash) {
        const decodedStr = decoded.toString('utf8');
        if (!/[\x00-\x1f\x7f]/.test(decodedStr)) {
          const a = Buffer.from(decodedStr, 'utf8');
          const b = Buffer.from(password, 'utf8');
          if (a.length === b.length) {
            return crypto.timingSafeEqual(a, b);
          }
          return false;
        }
      }
    }
  } catch {
    // Fall through to bcrypt check on any decoding error
  }

  return bcrypt.compare(password, storedHash);
}