import { OtpVerificationModel } from '../../models/otpVerification.model';
import { generateOtp } from '../../utils/generateOtp';
import { hashOtp } from '../../utils/hashOtp';
import { compareOtp } from '../../utils/compareOtp';
import { emailService } from './email.service';
import { getOtpTemplate } from './email.templates';
import { OTP_CONSTANTS } from './email.constants';
import { OtpPurpose } from './email.types';
import { AppError } from '../../utils/appError';
import { logger } from '../../config/logger';
import { prisma } from '../../config/db';

export const otpService = {
  /**
   * Generates a new secure OTP, validates cooldown and resend limits,
   * hashes the new code, stores it in MongoDB, and triggers email transmission.
   */
  async sendOTP(email: string, purpose: OtpPurpose): Promise<void> {
    const normalizedEmail = email.toLowerCase().trim();

    // 1. Fetch latest record for rate-limiting verification
    const latestRecord = await OtpVerificationModel.findOne({
      email: normalizedEmail,
      purpose,
    }).sort({ createdAt: -1 });

    if (latestRecord) {
      // Cooldown validation: 60 seconds
      const timeSinceLast = Date.now() - latestRecord.createdAt.getTime();
      const cooldownMs = OTP_CONSTANTS.COOLDOWN_SECONDS * 1000;
      if (timeSinceLast < cooldownMs) {
        const remainingSeconds = Math.ceil((cooldownMs - timeSinceLast) / 1000);
        logger.warn(`OTP request rejected: Cooldown active for ${normalizedEmail}. ${remainingSeconds}s remaining.`);
        throw new AppError(
          429,
          `Please wait ${remainingSeconds} seconds before requesting a new verification code.`
        );
      }

      // Max Resend Limit: Max 3 resends allowed (4 total records in 10-minute window)
      const windowStart = new Date(Date.now() - OTP_CONSTANTS.EXPIRY_MINUTES * 60 * 1000);
      const sentInWindow = await OtpVerificationModel.countDocuments({
        email: normalizedEmail,
        purpose,
        createdAt: { $gte: windowStart },
      });

      if (sentInWindow > OTP_CONSTANTS.MAX_RESEND_COUNT) {
        logger.warn(`OTP request rejected: Max resends (${OTP_CONSTANTS.MAX_RESEND_COUNT}) exceeded for ${normalizedEmail}`);
        throw new AppError(
          429,
          `Maximum resend limit reached. Please try again in ${OTP_CONSTANTS.EXPIRY_MINUTES} minutes.`
        );
      }
    }

    // 2. Generate new OTP details
    const code = generateOtp();
    const hashed = hashOtp(code);
    const expiresAt = new Date(Date.now() + OTP_CONSTANTS.EXPIRY_MINUTES * 60 * 1000);

    // 3. Save to MongoDB collection otp_verifications
    await OtpVerificationModel.create({
      email: normalizedEmail,
      otpHash: hashed,
      purpose,
      attempts: 0,
      expiresAt,
      isVerified: false,
    });

    logger.info(`[OTP] Generated verification code for ${normalizedEmail} (Purpose: ${purpose})`);

    // 4. Generate template and send email through emailService
    const { subject, html, text } = getOtpTemplate(code, purpose, OTP_CONSTANTS.EXPIRY_MINUTES);
    await emailService.sendEmail({
      to: normalizedEmail,
      subject,
      html,
      text,
    });
  },

  /**
   * Verifies the user-submitted OTP against the stored hash.
   * Tracks attempt counts and invalidates/marks verified on match.
   */
  async verifyOTP(email: string, purpose: OtpPurpose, code: string): Promise<boolean> {
    const normalizedEmail = email.toLowerCase().trim();

    // Find the latest active, non-expired record
    const record = await OtpVerificationModel.findOne({
      email: normalizedEmail,
      purpose,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!record) {
      logger.warn(`OTP verification failed: No active/unexpired OTP record found for ${normalizedEmail}`);
      throw new AppError(400, 'Invalid or expired verification code.');
    }

    // Check if the record is already verified (allows sequential verification APIs)
    if (record.isVerified) {
      const isValid = compareOtp(code, record.otpHash);
      if (!isValid) {
        throw new AppError(400, 'Incorrect verification code.');
      }
      return true;
    }

    // Check maximum attempts limit
    if (record.attempts >= OTP_CONSTANTS.MAX_ATTEMPTS) {
      logger.warn(`OTP verification failed: Max attempts (${OTP_CONSTANTS.MAX_ATTEMPTS}) exceeded for ${normalizedEmail}`);
      throw new AppError(400, 'Too many incorrect attempts. Please request a new code.');
    }

    // Compare timing-safely
    const isValid = compareOtp(code, record.otpHash);

    if (!isValid) {
      record.attempts += 1;
      await record.save();

      if (record.attempts >= OTP_CONSTANTS.MAX_ATTEMPTS) {
        logger.warn(`OTP verification failed: Wrong code. Max attempts reached for ${normalizedEmail}`);
        throw new AppError(400, 'Too many incorrect attempts. Please request a new code.');
      } else {
        const attemptsLeft = OTP_CONSTANTS.MAX_ATTEMPTS - record.attempts;
        logger.warn(`OTP verification failed: Incorrect code for ${normalizedEmail}. ${attemptsLeft} attempts left.`);
        throw new AppError(400, `Incorrect verification code. You have ${attemptsLeft} attempts remaining.`);
      }
    }

    // Mark as verified
    record.isVerified = true;
    await record.save();
    logger.info(`[OTP] Successfully verified OTP for ${normalizedEmail} (Purpose: ${purpose})`);

    return true;
  },

  /**
   * Checks if an email is marked verified within its active expiration window.
   */
  async isEmailVerified(email: string, purpose: OtpPurpose): Promise<boolean> {
    const normalizedEmail = email.toLowerCase().trim();
    const count = await OtpVerificationModel.countDocuments({
      email: normalizedEmail,
      purpose,
      isVerified: true,
      expiresAt: { $gt: new Date() },
    });
    return count > 0;
  },

  /**
   * Consumes/Deletes verified records for a given email and purpose to prevent replays.
   */
  async consumeVerifiedOtp(email: string, purpose: OtpPurpose): Promise<void> {
    const normalizedEmail = email.toLowerCase().trim();
    await OtpVerificationModel.deleteMany({
      email: normalizedEmail,
      purpose,
    });
    logger.info(`[OTP] Consumed and cleared verified OTPs for ${normalizedEmail} (Purpose: ${purpose})`);
  },

  // --- Legacy Adapters and PostgreSQL Methods (Maintained for profile/phone updates) ---

  generateOtp(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  },

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async setOtp(key: string, otp: string, meta?: any): Promise<void> {
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes expiration
    await prisma.otp.upsert({
      where: { key },
      update: {
        otp,
        expiresAt,
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        meta: meta ?? undefined,
      },
      create: {
        key,
        otp,
        expiresAt,
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        meta: meta ?? undefined,
      },
    });
    logger.debug(`Stored legacy OTP in Postgres for key [${key}] (expires in 5m)`);
  },

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
export default otpService;
