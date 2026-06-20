import crypto from 'node:crypto';
import { hashOtp } from './hashOtp';

/**
 * Timing-safe comparison of user-submitted OTP vs stored hashed OTP.
 * Protects against timing side-channel attacks.
 */
export function compareOtp(otp: string, hashedOtp: string): boolean {
  const currentHash = hashOtp(otp);

  try {
    return crypto.timingSafeEqual(
      Buffer.from(currentHash, 'utf-8'),
      Buffer.from(hashedOtp, 'utf-8')
    );
  } catch {
    return false;
  }
}
