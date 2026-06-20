import crypto from 'node:crypto';

/**
 * Deterministically hashes the OTP value using SHA-256.
 * Used for storing and indexing OTP values securely in MongoDB.
 */
export function hashOtp(otp: string): string {
  return crypto.createHash('sha256').update(otp).digest('hex');
}
