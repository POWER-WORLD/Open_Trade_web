import { z } from 'zod';

export const operatorParamsSchema = z.object({
  operator_id: z.string().trim().min(1),
});

export const bookingParamsSchema = z.object({
  id: z.string().trim().min(1),
});

export const completionStatusSchema = z.object({
  status: z.enum(['in_progress', 'completed']),
  otp: z.string().optional(),
  notes: z.string().optional(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
