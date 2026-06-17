import { logger } from '../config/logger';

// Store in-memory OTPs
// key: string (e.g. "signup:email:john@example.com")
// value: { otp: string, expiresAt: number, meta?: any }
const otpStore = new Map<string, { otp: string; expiresAt: number; meta?: any }>();

// Expiration time in milliseconds (5 minutes)
const OTP_EXPIRATION = 5 * 60 * 1000;

export const otpService = {
  generateOtp(): string {
    // Generate a 6 digit code
    return Math.floor(100000 + Math.random() * 900000).toString();
  },

  setOtp(key: string, otp: string, meta?: any): void {
    const expiresAt = Date.now() + OTP_EXPIRATION;
    otpStore.set(key, { otp, expiresAt, meta });
    logger.debug(`Stored OTP for key [${key}] (expires in 5m)`);
  },

  verifyOtp(key: string, userOtp: string): { success: boolean; meta?: any } {
    const record = otpStore.get(key);
    if (!record) {
      logger.warn(`Verification failed: No OTP found for key [${key}]`);
      return { success: false };
    }

    if (Date.now() > record.expiresAt) {
      otpStore.delete(key);
      logger.warn(`Verification failed: OTP for key [${key}] has expired`);
      return { success: false };
    }

    if (record.otp !== userOtp) {
      logger.warn(`Verification failed: Incorrect OTP for key [${key}]`);
      return { success: false };
    }

    // Success! Delete OTP so it cannot be reused
    otpStore.delete(key);
    return { success: true, meta: record.meta };
  },
};
