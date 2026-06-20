import { EmailVerificationOtpModel } from '../models/emailVerificationOtp.model';
import { generateOtp } from '../utils/generateOtp';
import { hashOtp } from '../utils/hashOtp';
import { compareOtp } from '../utils/compareOtp';
import { otpConfig } from '../config/otp.config';
import { AppError } from '../utils/appError';
import { logger } from '../config/logger';
import { prisma } from '../config/db';

export const otpService = {
  /**
   * Generates a new secure OTP, checks rate limits, invalidates previous codes,
   * hashes the new code, and stores the record in MongoDB.
   */
  async generateAndStoreOtp(
    email: string,
    purpose: 'signup' | 'login' | 'password_reset' | 'email_change',
    userId?: string
  ): Promise<{ code: string; expiresAt: Date }> {
    const normalizedEmail = email.toLowerCase().trim();

    // 1. Fetch latest record for this email and purpose to check cooldowns and resend counts
    const latestRecord = await EmailVerificationOtpModel.findOne({
      email: normalizedEmail,
      purpose,
    }).sort({ createdAt: -1 });

    let nextResendCount = 0;

    if (latestRecord) {
      // Check Resend Cooldown (60 seconds)
      const timeSinceLast = Date.now() - latestRecord.createdAt.getTime();
      const cooldownMs = otpConfig.resendCooldownSeconds * 1000;
      if (timeSinceLast < cooldownMs) {
        const remainingSeconds = Math.ceil((cooldownMs - timeSinceLast) / 1000);
        logger.warn(`OTP request rejected: Cooldown active for ${normalizedEmail}. ${remainingSeconds}s remaining.`);
        throw new AppError(
          429,
          `Please wait ${remainingSeconds} seconds before requesting a new verification code.`
        );
      }

      // Check Max Resend Limit (3 resends allowed, meaning 4 total OTPs in active window)
      const isWindowActive = Date.now() - latestRecord.createdAt.getTime() < otpConfig.expiresMinutes * 60 * 1000;
      if (isWindowActive && latestRecord.resend_count >= otpConfig.maxResendCount) {
        logger.warn(`OTP request rejected: Max resends (${otpConfig.maxResendCount}) exceeded for ${normalizedEmail}`);
        throw new AppError(
          429,
          `Maximum resend limit reached. Please try again in ${otpConfig.expiresMinutes} minutes.`
        );
      }

      nextResendCount = isWindowActive ? latestRecord.resend_count + 1 : 0;

      // Invalidate all previous OTPs for this email & purpose to prevent replay attacks
      await EmailVerificationOtpModel.updateMany(
        { email: normalizedEmail, purpose, is_used: false },
        { $set: { is_used: true } }
      );
    }

    // 2. Generate new OTP
    const code = generateOtp();
    const hashed = hashOtp(code);
    const expiresAt = new Date(Date.now() + otpConfig.expiresMinutes * 60 * 1000);

    // 3. Save to MongoDB
    await EmailVerificationOtpModel.create({
      user_id: userId || null,
      email: normalizedEmail,
      otp_hash: hashed,
      purpose,
      attempt_count: 0,
      resend_count: nextResendCount,
      expires_at: expiresAt,
      is_used: false,
    });

    logger.info(`[OTP] Generated verification code for ${normalizedEmail} (Purpose: ${purpose}, Resend count: ${nextResendCount})`);
    
    return { code, expiresAt };
  },

  /**
   * Verifies the user-submitted OTP against the stored hash.
   * Tracks attempt counts and invalidates/marks as used upon success or failure limits.
   */
  async verifyOtp(
    email: string,
    purpose: 'signup' | 'login' | 'password_reset' | 'email_change',
    otp: string
  ): Promise<boolean> {
    const normalizedEmail = email.toLowerCase().trim();

    // Find the latest active and non-expired OTP record
    const record = await EmailVerificationOtpModel.findOne({
      email: normalizedEmail,
      purpose,
      is_used: false,
      expires_at: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!record) {
      logger.warn(`OTP verification failed: No active/unexpired OTP record found for ${normalizedEmail}`);
      throw new AppError(400, 'Invalid or expired verification code.');
    }

    // Check maximum attempts limit
    if (record.attempt_count >= otpConfig.maxAttempts) {
      record.is_used = true;
      await record.save();
      logger.warn(`OTP verification failed: Max attempts (${otpConfig.maxAttempts}) exceeded for ${normalizedEmail}`);
      throw new AppError(400, 'Too many incorrect attempts. Please request a new code.');
    }

    // Compare values timing-safely
    const isValid = compareOtp(otp, record.otp_hash);

    if (!isValid) {
      record.attempt_count += 1;
      if (record.attempt_count >= otpConfig.maxAttempts) {
        record.is_used = true;
        logger.warn(`OTP verification failed: Wrong code. Max attempts reached. Invalidating record for ${normalizedEmail}`);
      }
      await record.save();

      if (record.is_used) {
        throw new AppError(400, 'Too many incorrect attempts. Please request a new code.');
      } else {
        const attemptsLeft = otpConfig.maxAttempts - record.attempt_count;
        logger.warn(`OTP verification failed: Incorrect code for ${normalizedEmail}. ${attemptsLeft} attempts left.`);
        throw new AppError(400, `Incorrect verification code. You have ${attemptsLeft} attempts remaining.`);
      }
    }

    // Successful verification! Mark OTP as used to prevent replay attacks
    record.is_used = true;
    await record.save();
    logger.info(`[OTP] Successfully verified OTP for ${normalizedEmail} (Purpose: ${purpose})`);

    return true;
  },

  /**
   * Checks if there is a recently verified (is_used: true) OTP record
   * within its expiration window.
   */
  async isEmailVerified(
    email: string,
    purpose: 'signup' | 'login' | 'password_reset' | 'email_change'
  ): Promise<boolean> {
    const normalizedEmail = email.toLowerCase().trim();
    const count = await EmailVerificationOtpModel.countDocuments({
      email: normalizedEmail,
      purpose,
      is_used: true,
      expires_at: { $gt: new Date() },
    });
    return count > 0;
  },

  /**
   * Consumes/Deletes the verified OTP documents for a given email and purpose.
   */
  async consumeVerifiedOtp(
    email: string,
    purpose: 'signup' | 'login' | 'password_reset' | 'email_change'
  ): Promise<void> {
    const normalizedEmail = email.toLowerCase().trim();
    await EmailVerificationOtpModel.deleteMany({
      email: normalizedEmail,
      purpose,
    });
    logger.info(`[OTP] Consumed and cleared verified OTPs for ${normalizedEmail} (Purpose: ${purpose})`);
  },

  // --- Legacy Methods for Profile/Phone Updates (PostgreSQL-backed) ---

  generateOtp(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  },

  async setOtp(key: string, otp: string, meta?: any): Promise<void> {
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes expiration
    await prisma.otp.upsert({
      where: { key },
      update: {
        otp,
        expiresAt,
        meta: meta ?? undefined,
      },
      create: {
        key,
        otp,
        expiresAt,
        meta: meta ?? undefined,
      },
    });
    logger.debug(`Stored legacy OTP in Postgres for key [${key}] (expires in 5m)`);
  },

  async verifyLegacyOtp(key: string, userOtp: string): Promise<{ success: boolean; meta?: any }> {
    const record = await prisma.otp.findUnique({
      where: { key },
    });

    if (!record) {
      logger.warn(`Legacy Verification failed: No OTP found for key [${key}]`);
      return { success: false };
    }

    if (Date.now() > record.expiresAt.getTime()) {
      await prisma.otp.delete({ where: { key } }).catch(() => {});
      logger.warn(`Legacy Verification failed: OTP for key [${key}] has expired`);
      return { success: false };
    }

    if (record.otp !== userOtp) {
      logger.warn(`Legacy Verification failed: Incorrect OTP for key [${key}]`);
      return { success: false };
    }

    // Success! Delete OTP so it cannot be reused
    await prisma.otp.delete({ where: { key } }).catch(() => {});
    return { success: true, meta: record.meta ?? undefined };
  },
};

// Backward compatibility generation function export
export function generateOtpCode(): string {
  return generateOtp();
}
