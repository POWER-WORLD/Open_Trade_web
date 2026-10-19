import { z } from 'zod';

export const listApplicationsSchema = z.object({
  q: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  category: z.string().optional(),
  page: z.string().optional(),
  limit: z.string().optional(),
});

export const approveApplicationSchema = z
  .object({
    password: z.string().min(6).optional(),
    tempPassword: z.string().min(6).optional(),
    assignedZones: z.array(z.string()).optional().default(['Central Zone']),
    assignedCategories: z.array(z.string()).optional().default(['General Service']),
  })
  .refine((data) => Boolean(data.password || data.tempPassword), {
    message: 'password or tempPassword is required (min 6 characters)',
    path: ['tempPassword'],
  });

export const rejectApplicationSchema = z.object({
  reason: z.string().min(5),
  resubmissionRequiredFor: z.array(z.string()).optional(),
});

export const createAssignmentSchema = z.object({
  order_id: z.string().min(1),
  employeeId: z.string().min(1),
  customerName: z.string().min(1),
  customerPhone: z.string().min(6),
  pickupAddress: z.string().min(5),
  deliveryAddress: z.string().min(5),
  isCOD: z.boolean().optional(),
  codAmount: z.number().optional(),
});
