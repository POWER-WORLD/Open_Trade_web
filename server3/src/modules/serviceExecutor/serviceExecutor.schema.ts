import { z } from 'zod';

export const executorLoginSchema = z.object({
  role: z.string().trim().min(1),
  employee_id: z.string().trim().min(1),
  password: z.string().min(6),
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
    'reached_location',
    'service_started',
    'in_progress',
    'paused',
    'completed',
    'cancelled',
    'rejected',
    'failed',
    'rescheduled'
  ]),
  otp: z.string().optional(),
  notes: z.string().optional(),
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
