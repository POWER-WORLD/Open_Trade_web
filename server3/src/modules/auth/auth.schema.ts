import { z } from 'zod';

export const loginSchema = z
  .object({
    employee_id: z.string().trim().min(1).optional(),
    email: z.string().trim().email().optional(),
    password: z.string().min(6),
    role: z.enum(['delivery_person', 'service_operator']),
  })
  .refine((data) => Boolean(data.employee_id || data.email), {
    message: 'employee_id or email is required',
    path: ['employee_id'],
  });

export const publicLoginSchema = z
  .object({
    employee_id: z.string().trim().min(1).optional(),
    email: z.string().trim().email().optional(),
    password: z.string().min(6),
  })
  .refine((data) => Boolean(data.employee_id || data.email), {
    message: 'employee_id or email is required',
    path: ['employee_id'],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type PublicLoginInput = z.infer<typeof publicLoginSchema>;
