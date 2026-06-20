import crypto from 'node:crypto';

/**
 * Generates a secure, 6-digit numeric OTP code.
 * E.g., "384251"
 */
export function generateOtp(): string {
  return crypto.randomInt(100000, 1000000).toString();
}
