import bcrypt from 'bcrypt';
import crypto from 'node:crypto';

const PBKDF2_PATTERN = /^pbkdf2\$(\d+)\$([a-f0-9]+)\$([a-f0-9]+)$/i;

export async function hashPassword(password: string): Promise<string> {
  const SALT_ROUNDS = 10;
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, storedHash: string) {
  if (!password || !storedHash) return false;

  const match = PBKDF2_PATTERN.exec(storedHash);

  if (match) {
    const iterations = Number(match[1]);
    const salt = match[2];
    const expected = match[3];
    const derived = crypto.pbkdf2Sync(password, salt, iterations, expected.length / 2, 'sha512').toString('hex');
    return crypto.timingSafeEqual(Buffer.from(derived, 'hex'), Buffer.from(expected, 'hex'));
  }

  // Legacy support: some older admin flows stored a base64-encoded plaintext
  // password in the DB (not recommended). Detect that pattern and compare
  // in constant time to allow existing temporary passwords to work.
  try {
    const base64Regex = /^[A-Za-z0-9+/]+={0,2}$/;
    if (base64Regex.test(storedHash)) {
      const decoded = Buffer.from(storedHash, 'base64');
      const decodedStr = decoded.toString('utf8');
      const a = Buffer.from(decodedStr, 'utf8');
      const b = Buffer.from(password, 'utf8');
      if (a.length === b.length) {
        return crypto.timingSafeEqual(a, b);
      }
      return false;
    }
  } catch (err) {
    // fall through to bcrypt check on any error
  }

  return bcrypt.compare(password, storedHash);
}