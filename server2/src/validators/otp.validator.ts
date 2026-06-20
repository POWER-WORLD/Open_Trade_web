import { z } from 'zod';

export const sendOtpSchema = z.object({
  email: z.string().trim().email().transform((e) => e.toLowerCase()),
  purpose: z.enum(['signup', 'login', 'password_reset', 'email_change']),
});

export const verifyOtpSchema = z.object({
  email: z.string().trim().email().transform((e) => e.toLowerCase()),
  otp: z.string().trim().length(6).regex(/^\d+$/, 'OTP must be 6 digits'),
  purpose: z.enum(['signup', 'login', 'password_reset', 'email_change']),
});

export const resendOtpSchema = z.object({
  email: z.string().trim().email().transform((e) => e.toLowerCase()),
  purpose: z.enum(['signup', 'login', 'password_reset', 'email_change']),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email().transform((e) => e.toLowerCase()),
});

export const resetPasswordSchema = z.object({
  email: z.string().trim().email().transform((e) => e.toLowerCase()),
  otp: z.string().trim().length(6).regex(/^\d+$/, 'OTP must be 6 digits'),
  password: z.string().regex(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,128}$/,
    'Password must be 8-128 chars and include upper, lower, number, and special character.'
  ),
});
