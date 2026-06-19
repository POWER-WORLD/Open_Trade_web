import { prisma } from '../config/db';
import { logger } from '../config/logger';

// Expiration time in milliseconds (5 minutes)
const OTP_EXPIRATION = 5 * 60 * 1000;

export const otpService = {
  generateOtp(): string {
    // Generate a 6 digit code
    return Math.floor(100000 + Math.random() * 900000).toString();
  },

  async setOtp(key: string, otp: string, meta?: any): Promise<void> {
    const expiresAt = new Date(Date.now() + OTP_EXPIRATION);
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
    logger.debug(`Stored OTP in database for key [${key}] (expires in 5m)`);
  },

  async verifyOtp(key: string, userOtp: string): Promise<{ success: boolean; meta?: any }> {
    const record = await prisma.otp.findUnique({
      where: { key },
    });

    if (!record) {
      logger.warn(`Verification failed: No OTP found in database for key [${key}]`);
      return { success: false };
    }

    if (Date.now() > record.expiresAt.getTime()) {
      await prisma.otp.delete({ where: { key } }).catch(() => {});
      logger.warn(`Verification failed: OTP for key [${key}] has expired`);
      return { success: false };
    }

    if (record.otp !== userOtp) {
      logger.warn(`Verification failed: Incorrect OTP for key [${key}]`);
      return { success: false };
    }

    // Success! Delete OTP so it cannot be reused
    await prisma.otp.delete({ where: { key } }).catch(() => {});
    return { success: true, meta: record.meta ?? undefined };
  },
};

