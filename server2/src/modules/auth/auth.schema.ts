import { z } from 'zod';

const PHONE_REGEX = /^\+?[1-9]\d{9,14}$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,128}$/;

export const signupSchema = z.object({
  buyer_full_name: z.string().trim().min(2).max(120),
  buyer_email: z.string().trim().email().transform((value) => value.toLowerCase()),
  buyer_phone_number: z
    .string()
    .trim()
    .regex(PHONE_REGEX, 'Phone must be in a valid international format.'),
  password: z.string().regex(
    PASSWORD_REGEX,
    'Password must be 8-128 chars and include upper, lower, number, and special character.',
  ),
  buyer_email_otp: z.string().min(6).max(6),
});

export const loginSchema = z
  .object({
    buyer_email: z.string().trim().email().transform((value) => value.toLowerCase()).optional(),
    buyer_phone_number: z
      .string()
      .trim()
      .regex(PHONE_REGEX, 'Phone must be in a valid international format.')
      .optional(),
    identifier: z.string().trim().min(3).optional(),
    password: z.string().min(8).max(128),
  })
  .superRefine((value, ctx) => {
    if (!value.buyer_email && !value.buyer_phone_number && !value.identifier) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Provide email or phone for login.',
        path: ['identifier'],
      });
    }
  });

export const refreshTokenSchema = z.object({
  refresh_token: z.string().min(10),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
