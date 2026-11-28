import { Router } from 'express';
import rateLimit from 'express-rate-limit';

import {
  loginController,
  refreshTokenController,
  signupController,
  sendSignupOtpController,
  verifySignupOtpController,
  sendOtpController,
  verifyOtpController,
  resendOtpController,
  forgotPasswordController,
  resetPasswordController,
} from './auth.controller';

// IP-based rate limiting to prevent DDoS or spamming of OTP endpoints
const otpRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many verification requests from this IP. Please try again in 15 minutes.',
    data: null,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
    },
  },
});

const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts. Please try again in 15 minutes.',
    data: null,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
    },
  },
});

const signupRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many signup attempts. Please try again in 15 minutes.',
    data: null,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
    },
  },
});

const refreshRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many token refresh requests. Please try again shortly.',
    data: null,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
    },
  },
});

export const authRouter = Router();

// Legacy signup OTP routes (kept for backward compatibility)
authRouter.post('/signup/send-otp', otpRateLimiter, sendSignupOtpController);
authRouter.post('/signup/verify-otp', otpRateLimiter, verifySignupOtpController);
authRouter.post('/signup', signupRateLimiter, signupController);

// Production OTP and Password Reset Routes
authRouter.post('/send-otp', otpRateLimiter, sendOtpController);
authRouter.post('/verify-otp', otpRateLimiter, verifyOtpController);
authRouter.post('/resend-otp', otpRateLimiter, resendOtpController);
authRouter.post('/forgot-password', otpRateLimiter, forgotPasswordController);
authRouter.post('/reset-password', otpRateLimiter, resetPasswordController);

// Login and Session Routes
authRouter.post('/login', loginRateLimiter, loginController);
authRouter.post('/refresh-token', refreshRateLimiter, refreshTokenController);
