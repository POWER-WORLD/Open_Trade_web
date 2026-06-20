import { otpConfig } from '../../config/otp.config';

export const OTP_CONSTANTS = {
  // Cooldown in seconds before allowing resend
  COOLDOWN_SECONDS: otpConfig.resendCooldownSeconds || 60,
  
  // OTP expiration time in minutes
  EXPIRY_MINUTES: otpConfig.expiresMinutes || 10,
  
  // Maximum incorrect verification attempts before OTP is invalidated
  MAX_ATTEMPTS: otpConfig.maxAttempts || 5,
  
  // Maximum resends allowed in the sliding expiration window (1 initial + 3 resends = 4 total)
  MAX_RESEND_COUNT: otpConfig.maxResendCount || 3,
};
