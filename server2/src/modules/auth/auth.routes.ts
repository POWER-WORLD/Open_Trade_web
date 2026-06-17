import { Router } from 'express';
import rateLimit from 'express-rate-limit';

import {
  loginController,
  refreshTokenController,
  signupController,
  sendSignupOtpController,
} from './auth.controller';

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

export const authRouter = Router();

authRouter.post('/signup/send-otp', sendSignupOtpController);
authRouter.post('/signup', signupController);
authRouter.post('/login', loginRateLimiter, loginController);
authRouter.post('/refresh-token', refreshTokenController);
