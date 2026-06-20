import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

import { sendSuccess } from '../../utils/response';
import { authService } from './auth.service';
import { loginSchema, refreshTokenSchema, signupSchema } from './auth.schema';
import { authRepository } from './auth.repository';
import { AppError } from '../../utils/appError';
import { logger } from '../../config/logger';
import { verificationService } from '../../services/verification.service';
import { hashPassword } from '../../utils/hash';
import {
  sendOtpSchema,
  verifyOtpSchema,
  resendOtpSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../../validators/otp.validator';

const sendSignupOtpSchema = z.object({
  email: z.string().trim().email(),
  phone: z.string().trim().min(5),
});

/**
 * Legacy signup OTP controller (used by original signup form).
 * Redirects logic to the new verificationService.
 */
export async function sendSignupOtpController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, phone } = sendSignupOtpSchema.parse(req.body);

    const existingUser = await authRepository.findByEmailOrPhone(email, phone);
    if (existingUser) {
      const duplicateField =
        existingUser.email.toLowerCase() === email.toLowerCase() ? 'email' : 'phone';
      throw new AppError(409, `A user with this ${duplicateField} already exists.`);
    }

    await verificationService.sendVerificationOtp(email, 'signup');
    sendSuccess(res, 200, 'Verification code sent to your email.', null);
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

    await verificationService.sendVerificationOtp(email, purpose, existingUser?.userId);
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

    const verified = await verificationService.verifyOtpCode(email, purpose, otp);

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

    await verificationService.sendVerificationOtp(email, purpose, existingUser?.userId);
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

    await verificationService.sendVerificationOtp(email, 'password_reset', existingUser.userId);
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

    // Verify and consume the OTP code
    const isValid = await verificationService.verifyOtpCode(email, 'password_reset', otp);
    if (!isValid) {
      throw new AppError(400, 'Invalid or expired verification code.');
    }

    const passwordHash = await hashPassword(password);
    await authRepository.updateBuyerPassword(existingUser.userId, passwordHash);

    // Consume/clean up all active reset codes for this user
    await verificationService.consumeVerifiedOtp(email, 'password_reset');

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
