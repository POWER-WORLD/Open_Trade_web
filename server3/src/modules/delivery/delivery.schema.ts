import { z } from 'zod';

export const deliveryParamsSchema = z.object({
  agent_id: z.string().trim().min(1),
});

export const orderParamsSchema = z.object({
  id: z.string().trim().min(1),
});

export const deliveryStatusSchema = z.object({
  status: z.enum([
    'assigned',
    'accepted',
    'picked_up',
    'out_for_delivery',
    'reached_location',
    'delivered',
    'rejected',
    'failed',
  ]),
  otp: z.string().optional(),
  notes: z.string().optional(),
  codCollectedAmount: z.coerce.number().optional(),
});

export const deliveryListSchema = z.object({
  status: z.string().trim().optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const deliveryProofSchema = z.object({
  photoUrl: z.string().trim().url().optional(),
  otp: z.string().optional(),
  signatureName: z.string().trim().optional(),
  note: z.string().trim().optional(),
});

export const deliveryLocationSchema = z.object({
  orderId: z.string().trim().min(1),
  latitude: z.coerce.number(),
  longitude: z.coerce.number(),
  accuracy: z.coerce.number().optional(),
});

export const deliveryLoginSchema = z.object({
  employee_id: z.string().trim().min(1),
  password: z.string().min(6),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
