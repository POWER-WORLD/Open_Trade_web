/**
 * OTP Cleanup Scheduled Job — server2 (Buyer Service)
 *
 * Purpose: Prevents table bloat from expired OTPs (Diagnostic C-4 fix).
 * Runs every 15 minutes to purge expired records from:
 *  - Neon PostgreSQL `otps` table (phone/legacy key-based OTPs)
 *  - MongoDB `otp_verifications` collection (email OTPs via OtpVerificationModel)
 *
 * Wire into server.ts:  scheduleOtpCleanup();
 */
import { prisma } from '../config/db';
import { OtpVerificationModel } from '../models/otpVerification.model';
import { logger } from '../config/logger';

const INTERVAL_MS = 15 * 60 * 1000; // 15 minutes

let cleanupTimer: ReturnType<typeof setInterval> | null = null;

async function runOtpCleanup(): Promise<void> {
  const now = new Date();

  try {
    // 1. Purge expired Neon PostgreSQL OTPs (legacy/phone)
    const pgResult = await prisma.otp.deleteMany({
      where: { expiresAt: { lt: now } },
    });

    if (pgResult.count > 0) {
      logger.info(`[OTP Cleanup] Deleted ${pgResult.count} expired OTP(s) from PostgreSQL otps table.`);
    }
  } catch (err) {
    logger.error(`[OTP Cleanup] Failed to purge PostgreSQL otps table: ${String(err)}`);
  }

  try {
    // 2. Purge expired MongoDB OTP verification records
    const mongoResult = await OtpVerificationModel.deleteMany({
      expiresAt: { $lt: now },
    });

    if (mongoResult.deletedCount > 0) {
      logger.info(`[OTP Cleanup] Deleted ${mongoResult.deletedCount} expired OTP(s) from MongoDB otp_verifications.`);
    }
  } catch (err) {
    logger.error(`[OTP Cleanup] Failed to purge MongoDB otp_verifications collection: ${String(err)}`);
  }
}

/**
 * Starts the recurring OTP cleanup job.
 * Call once during server bootstrap after DB connections are established.
 */
export function scheduleOtpCleanup(): void {
  if (cleanupTimer) return; // prevent double-scheduling

  // Run immediately on startup to clear any backlog
  void runOtpCleanup();

  cleanupTimer = setInterval(() => {
    void runOtpCleanup();
  }, INTERVAL_MS);

  logger.info(`[OTP Cleanup] Scheduled OTP purge job — runs every ${INTERVAL_MS / 60000} minutes.`);
}

/**
 * Stops the cleanup job gracefully (call in shutdown handler).
 */
export function stopOtpCleanup(): void {
  if (cleanupTimer) {
    clearInterval(cleanupTimer);
    cleanupTimer = null;
    logger.info('[OTP Cleanup] OTP cleanup job stopped.');
  }
}
