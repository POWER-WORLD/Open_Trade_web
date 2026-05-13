import { z } from 'zod';

export const listApplicationsSchema = z.object({
  q: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  category: z.string().optional(),
  page: z.string().optional(),
  limit: z.string().optional(),
});

export const approveApplicationSchema = z.object({
  password: z.string().min(8),
  assignedZones: z.array(z.string()).min(1),
  assignedCategories: z.array(z.string()).min(1),
});

export const rejectApplicationSchema = z.object({
  reason: z.string().min(5),
  resubmissionRequiredFor: z.array(z.string()).optional(),
});

export const createAssignmentSchema = z.object({
  orderId: z.string().min(1),
  employeeId: z.string().min(1),
  customerName: z.string().min(1),
  customerPhone: z.string().min(6),
  pickupAddress: z.string().min(5),
  deliveryAddress: z.string().min(5),
  isCOD: z.boolean().optional(),
  codAmount: z.number().optional(),
});
