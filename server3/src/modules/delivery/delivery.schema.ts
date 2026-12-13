import { z } from 'zod';

export const deliveryParamsSchema = z.object({
  delivery_id: z.string().trim().min(1).optional(),
  agent_id: z.string().trim().min(1).optional(),
});

export const orderParamsSchema = z.object({
  order_id: z.string().trim().min(1).optional(),
  id: z.string().trim().min(1).optional(),
});

const DELIVERY_STATUS_ENUM = z.enum([
  'assigned',
  'accepted',
  'picked_up',
  'out_for_delivery',
  'in_transit',
  'reached_location',
  'arrived',
  'delivered',
  'rejected',
  'failed',
]);

export const deliveryStatusSchema = z
  .object({
    delivery_status: DELIVERY_STATUS_ENUM.optional(),
    status: DELIVERY_STATUS_ENUM.optional(),
    otp: z.string().trim().optional(),
    notes: z.string().optional(),
    payment_cod_collected_amount: z.coerce.number().optional(),
    codCollectedAmount: z.coerce.number().optional(),
  })
  .refine((data) => Boolean(data.delivery_status || data.status), {
    message: 'delivery_status is required',
  });

export const deliveryCompleteSchema = z.object({
  otp: z.string().trim().min(4, 'Completion OTP is required'),
  notes: z.string().optional(),
  payment_cod_collected_amount: z.coerce.number().optional(),
  codCollectedAmount: z.coerce.number().optional(),
  photoUrl: z.string().trim().url().optional(),
  delivery_proof_image_url: z.string().trim().url().optional(),
  signatureName: z.string().trim().optional(),
  signature_name: z.string().trim().optional(),
});

export const deliveryListSchema = z.object({
  delivery_status: z.string().trim().optional(),
  status: z.string().trim().optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const deliveryProofSchema = z.object({
  delivery_proof_image_url: z.string().trim().url().optional(),
  photoUrl: z.string().trim().url().optional(),
  otp: z.string().optional(),
  signature_name: z.string().trim().optional(),
  signatureName: z.string().trim().optional(),
  note: z.string().trim().optional(),
  delivery_proof_notes: z.string().trim().optional(),
});

export const deliveryLocationSchema = z
  .object({
    order_id: z.string().trim().min(1).optional(),
    orderId: z.string().trim().min(1).optional(),
    delivery_latitude: z.coerce.number().optional(),
    latitude: z.coerce.number().optional(),
    delivery_longitude: z.coerce.number().optional(),
    longitude: z.coerce.number().optional(),
    accuracy: z.coerce.number().optional(),
  })
  .refine((data) => Boolean(data.order_id || data.orderId), {
    message: 'order_id is required',
  })
  .refine((data) => data.delivery_latitude !== undefined || data.latitude !== undefined, {
    message: 'delivery_latitude is required',
  })
  .refine((data) => data.delivery_longitude !== undefined || data.longitude !== undefined, {
    message: 'delivery_longitude is required',
  });

export const deliveryLoginSchema = z
  .object({
    delivery_id: z.string().trim().min(1).optional(),
    employee_id: z.string().trim().min(1).optional(),
    email: z.string().trim().email().optional(),
    password: z.string().min(6),
  })
  .refine((data) => Boolean(data.delivery_id || data.employee_id || data.email), {
    message: 'delivery_id, employee_id, or email is required',
  });

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
