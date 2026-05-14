import bcrypt from 'bcrypt';
import crypto from 'node:crypto';

const PBKDF2_PATTERN = /^pbkdf2\$(\d+)\$([a-f0-9]+)\$([a-f0-9]+)$/i;

export async function verifyPassword(password: string, storedHash: string) {
  const match = PBKDF2_PATTERN.exec(storedHash);

  if (match) {
    const iterations = Number(match[1]);
    const salt = match[2];
    const expected = match[3];
    const derived = crypto.pbkdf2Sync(password, salt, iterations, expected.length / 2, 'sha512').toString('hex');
    return crypto.timingSafeEqual(Buffer.from(derived, 'hex'), Buffer.from(expected, 'hex'));
  }

  return bcrypt.compare(password, storedHash);
}