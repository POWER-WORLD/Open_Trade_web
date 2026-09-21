import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

import { sendSuccess } from '../../utils/response';
import { authService } from './auth.service';
import { loginSchema, refreshTokenSchema, signupSchema } from './auth.schema';
import { authRepository } from './auth.repository';
import { AppError } from '../../utils/appError';
import { logger } from '../../config/logger';
import { otpService } from '../../services/email/otp.service';
import { hashPassword } from '../../utils/hash';
import {
  sendOtpSchema,
  verifyOtpSchema,
  resendOtpSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../../validators/otp.validator';

const sendSignupOtpSchema = z.object({
  buyer_email: z.string().trim().email(),
  buyer_phone_number: z.string().trim().min(5),
});

const verifySignupOtpSchema = z.object({
  buyer_email: z.string().trim().email().transform((e) => e.toLowerCase()),
  otp: z.string().trim().length(6).regex(/^\d+$/, 'OTP must be 6 digits'),
});

// Purpose mapper from API-exposed schema to MongoDB collection schema purposes
const purposeMap: Record<'signup' | 'login' | 'password_reset' | 'email_change', 'signup' | 'login' | 'forgot_password' | 'email_verification'> = {
  'signup': 'signup',
  'login': 'login',
  'password_reset': 'forgot_password',
  'email_change': 'email_verification',
};

/**
 * Legacy signup OTP controller (used by original signup form).
 */
export async function sendSignupOtpController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { buyer_email, buyer_phone_number } = sendSignupOtpSchema.parse(req.body);

    const existingUser = await authRepository.findByEmailOrPhone(buyer_email, buyer_phone_number);
    if (existingUser) {
      const duplicateField =
        existingUser.buyer_email.toLowerCase() === buyer_email.toLowerCase() ? 'email' : 'phone';
      throw new AppError(409, `A user with this ${duplicateField} already exists.`);
    }

    await otpService.sendOTP(buyer_email, 'signup');
    sendSuccess(res, 200, 'Verification code sent to your email.', null);
  } catch (error) {
    next(error);
  }
}

/**
 * Controller to verify signup OTP.
 */
export async function verifySignupOtpController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { buyer_email, otp } = verifySignupOtpSchema.parse(req.body);
    await otpService.verifyOTP(buyer_email, 'signup', otp);
    sendSuccess(res, 200, 'OTP verified successfully.', null);
  } catch (error) {
    next(error);
  }
}

/**
 * Generic controller to send OTP for various purposes (signup, login, email_change, password_reset).
 */
export async function sendOtpController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, purpose } = sendOtpSchema.parse(req.body);

    const existingUser = await authRepository.findByEmail(email);

    // Anti-Enumeration check for signup
    if (purpose === 'signup' && existingUser) {
      logger.info(`[Anti-Enumeration] sendOtp: User ${email} already exists for signup. Returning generic success.`);
      sendSuccess(res, 200, 'Verification code sent to your email.', null);
      return;
    }

    // Anti-Enumeration check for password reset
    if (purpose === 'password_reset' && !existingUser) {
      logger.info(`[Anti-Enumeration] sendOtp: User ${email} does not exist for password_reset. Returning generic success.`);
      sendSuccess(res, 200, 'Verification code sent to your email.', null);
      return;
    }

    const mappedPurpose = purposeMap[purpose];
    await otpService.sendOTP(email, mappedPurpose);
    sendSuccess(res, 200, 'Verification code sent to your email.', null);
  } catch (error) {
    next(error);
  }
}

/**
 * Generic controller to verify OTP.
 */
export async function verifyOtpController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, otp, purpose } = verifyOtpSchema.parse(req.body);
    const mappedPurpose = purposeMap[purpose];
    const verified = await otpService.verifyOTP(email, mappedPurpose, otp);

    if (verified) {
      sendSuccess(res, 200, 'OTP verified successfully.', null);
    } else {
      throw new AppError(400, 'Invalid or expired verification code.');
    }
  } catch (error) {
    next(error);
  }
}

/**
 * Generic controller to resend OTP.
 */
export async function resendOtpController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, purpose } = resendOtpSchema.parse(req.body);

    const existingUser = await authRepository.findByEmail(email);

    // Anti-Enumeration
    if (purpose === 'signup' && existingUser) {
      logger.info(`[Anti-Enumeration] resendOtp: User ${email} already exists for signup. Returning generic success.`);
      sendSuccess(res, 200, 'Verification code resent to your email.', null);
      return;
    }

    if (purpose === 'password_reset' && !existingUser) {
      logger.info(`[Anti-Enumeration] resendOtp: User ${email} does not exist for password_reset. Returning generic success.`);
      sendSuccess(res, 200, 'Verification code resent to your email.', null);
      return;
    }

    const mappedPurpose = purposeMap[purpose];
    await otpService.sendOTP(email, mappedPurpose);
    sendSuccess(res, 200, 'Verification code resent to your email.', null);
  } catch (error) {
    next(error);
  }
}

/**
 * Controller for initiating forgot password flow.
 */
export async function forgotPasswordController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email } = forgotPasswordSchema.parse(req.body);

    const existingUser = await authRepository.findByEmail(email);

    if (!existingUser) {
      logger.info(`[Anti-Enumeration] forgotPassword: User ${email} does not exist. Returning generic success.`);
      sendSuccess(res, 200, 'If your email is registered, we have sent a reset code.', null);
      return;
    }

    await otpService.sendOTP(email, 'forgot_password');
    sendSuccess(res, 200, 'If your email is registered, we have sent a reset code.', null);
  } catch (error) {
    next(error);
  }
}

/**
 * Controller for resetting password using verified OTP.
 */
export async function resetPasswordController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, otp, password } = resetPasswordSchema.parse(req.body);

    const existingUser = await authRepository.findByEmail(email);
    if (!existingUser) {
      throw new AppError(404, 'User not found.');
    }

    // Verify the OTP code
    const isValid = await otpService.verifyOTP(email, 'forgot_password', otp);
    if (!isValid) {
      throw new AppError(400, 'Invalid or expired verification code.');
    }

    const buyer_password_hash = await hashPassword(password);
    await authRepository.updateBuyerPassword(existingUser.buyer_id, buyer_password_hash);

    // Consume/clean up all active reset codes for this user
    await otpService.consumeVerifiedOtp(email, 'forgot_password');

    sendSuccess(res, 200, 'Password reset successful. You can now login with your new password.', null);
  } catch (error) {
    next(error);
  }
}

export async function signupController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const payload = signupSchema.parse(req.body);
    const user = await authService.signup(payload);

    sendSuccess(res, 201, 'Signup successful.', { user });
  } catch (error) {
    next(error);
  }
}

export async function loginController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const payload = loginSchema.parse(req.body);
    const authData = await authService.login(payload);

    sendSuccess(res, 200, 'Login successful.', authData);
  } catch (error) {
    next(error);
  }
}

export async function refreshTokenController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = refreshTokenSchema.parse(req.body);
    const authData = await authService.refreshToken(payload);

    sendSuccess(res, 200, 'Token refreshed successfully.', authData);
  } catch (error) {
    next(error);
  }
}
