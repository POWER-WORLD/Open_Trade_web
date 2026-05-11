import { z } from 'zod';

export const deliveryParamsSchema = z.object({
  agent_id: z.string().trim().min(1),
});

export const orderParamsSchema = z.object({
  id: z.string().trim().min(1),
});

export const deliveryStatusSchema = z.object({
  status: z.enum(['out_for_delivery', 'delivered']),
  otp: z.string().optional(),
  notes: z.string().optional(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
