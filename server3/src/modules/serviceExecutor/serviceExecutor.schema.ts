import { z } from 'zod';

export const executorLoginSchema = z
  .object({
    role: z.string().trim().min(1).optional(),
    employee_id: z.string().trim().min(1).optional(),
    email: z.string().trim().email().optional(),
    password: z.string().min(6),
  })
  .refine((data) => Boolean(data.employee_id || data.email), {
    message: 'employee_id or email is required',
  });

export const bookingParamsSchema = z.object({
  id: z.string().trim().min(1),
});

export const executorListSchema = z.object({
  status: z.string().trim().optional(),
  categories: z.union([z.string(), z.array(z.string())]).optional(),
  subcategories: z.union([z.string(), z.array(z.string())]).optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const executorStatusSchema = z.object({
  status: z.enum([
    'booked',
    'confirmed',
    'assigned',
    'accepted',
    'on_the_way',
    'en_route',
    'reached_location',
    'arrived',
    'service_started',
    'in_progress',
    'ready_for_completion',
    'paused',
    'completed',
    'cancelled',
    'rejected',
    'failed',
    'rescheduled',
  ]),
  otp: z.string().trim().optional(),
  notes: z.string().optional(),
});

export const executorCompleteSchema = z.object({
  otp: z.string().trim().min(4, 'Completion OTP is required'),
  notes: z.string().optional(),
  beforeImages: z.array(z.string()).optional(),
  afterImages: z.array(z.string()).optional(),
  signatureName: z.string().trim().optional(),
  signature_name: z.string().trim().optional(),
});

export const executorProofSchema = z.object({
  beforeImages: z.array(z.string()).optional(),
  afterImages: z.array(z.string()).optional(),
  otp: z.string().optional(),
  signatureName: z.string().optional(),
  note: z.string().optional(),
});

export const executorLocationSchema = z.object({
  bookingId: z.string().trim().min(1),
  latitude: z.coerce.number(),
  longitude: z.coerce.number(),
  accuracy: z.coerce.number().optional(),
});
