import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

import { sendSuccess } from '../../utils/response';
import { authService } from './auth.service';
import { loginSchema, refreshTokenSchema, signupSchema } from './auth.schema';
import { otpService } from '../../services/otp.service';
import { sendEmail } from '../../services/email.service';
import { authRepository } from './auth.repository';
import { AppError } from '../../utils/appError';
import { logger } from '../../config/logger';

const sendSignupOtpSchema = z.object({
  email: z.string().trim().email(),
  phone: z.string().trim().min(5),
});

export async function sendSignupOtpController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, phone } = sendSignupOtpSchema.parse(req.body);

    const existingUser = await authRepository.findByEmailOrPhone(email, phone);
    if (existingUser) {
      const duplicateField =
        existingUser.email.toLowerCase() === email.toLowerCase() ? 'email' : 'phone';
      throw new AppError(409, `A user with this ${duplicateField} already exists.`);
    }

    const emailOtp = otpService.generateOtp();
    await otpService.setOtp(`signup:email:${email}`, emailOtp);

    // Log the generated OTP for console/Render log debugging
    logger.info(`[OTP] Generated verification code ${emailOtp} for signup of ${email}`);

    // Send email using nodemailer
    try {
      await sendEmail({
        to: email,
        subject: 'Verify your email - openatrade',
        text: `Your email verification code is: ${emailOtp}. This code expires in 5 minutes.`,
        html: `
          <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 10px; max-width: 500px;">
            <h2 style="color: #111;">Verify Your openatrade Account</h2>
            <p>Hello,</p>
            <p>Please use the following verification code to complete your signup process:</p>
            <div style="background-color: #f9f9f9; padding: 15px; border-radius: 8px; margin: 20px 0; text-align: center;">
              <span style="font-family: monospace; font-size: 24px; color: #EAB308; background: #1E293B; padding: 4px 12px; border-radius: 4px; letter-spacing: 2px;">${emailOtp}</span>
            </div>
            <p style="font-size: 12px; color: #666;">This code will expire in 5 minutes. If you did not request this, please ignore this email.</p>
          </div>
        `,
      });
      sendSuccess(res, 200, 'Verification code sent to your email.', null);
    } catch (emailError) {
      logger.error(emailError, `Error sending email to ${email}. Logging code to console instead.`);
      sendSuccess(res, 200, 'Verification code generated. (Note: Email delivery failed. If you are testing this hosted site, please check the Render server console logs for the verification code).', null);
    }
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
