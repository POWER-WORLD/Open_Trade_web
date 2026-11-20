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
    role: z.enum(['delivery_person', 'service_operator', 'delivery-agent', 'service-executor']).optional(),
  })
  .refine((data) => Boolean(data.employee_id || data.email), {
    message: 'employee_id or email is required',
    path: ['employee_id'],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type PublicLoginInput = z.infer<typeof publicLoginSchema>;

export const updateInitialPasswordSchema = z
  .object({
    employee_id: z.string().trim().min(1).optional(),
    employeeId: z.string().trim().min(1).optional(),
    email: z.string().trim().email().optional(),
    current_password: z.string().min(1).optional(),
    currentPassword: z.string().min(1).optional(),
    new_password: z.string().min(6).optional(),
    newPassword: z.string().min(6).optional(),
    role: z.enum(['delivery_person', 'service_operator', 'delivery-agent', 'service-executor']).optional(),
  })
  .refine(
    (data) => Boolean((data.employee_id || data.employeeId || data.email) && (data.current_password || data.currentPassword) && (data.new_password || data.newPassword)),
    {
      message: 'employee_id, current_password, and new_password (min 6 characters) are required',
      path: ['new_password'],
    }
  );

export type UpdateInitialPasswordInput = z.infer<typeof updateInitialPasswordSchema>;
