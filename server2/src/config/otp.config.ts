import { env } from './env';

export const otpConfig = {
  expiresMinutes: env.otpExpiresMinutes,
  maxAttempts: env.otpMaxAttempts,
  resendCooldownSeconds: env.otpResendCooldownSeconds,
  maxResendCount: env.otpMaxResendCount,
};

export type OtpConfig = typeof otpConfig;
