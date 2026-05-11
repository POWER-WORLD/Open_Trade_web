import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../identity/index.js';
import { asyncHandler } from '../../shared/middleware/asyncHandler.js';
import { validateBody } from '../../shared/middleware/validate.js';

const packageSchema = z.object({
  packageName: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional().default(''),
  price: z.coerce.number().min(0).optional().default(0),
  durationDays: z.coerce.number().int().min(0).optional().default(0),
  maxBookings: z.coerce.number().int().min(0).optional().default(0),
  isActive: z.boolean().optional().default(true)
});

const upsertSchema = z.object({
  pricing: z
    .object({
      currency: z.string().trim().min(3).max(8).optional(),
      listPrice: z.coerce.number().min(0).optional(),
      salePrice: z.coerce.number().min(0).optional(),
      taxRate: z.coerce.number().min(0).max(100).optional(),
      advancePaymentPercent: z.coerce.number().min(0).max(100).optional(),
      billingCycle: z.enum(['one_time', 'hourly', 'daily', 'weekly', 'monthly', 'yearly']).optional()
    })
    .optional(),
  policies: z
    .object({
      cancellationWindowHours: z.coerce.number().int().min(0).optional(),
      cancellationFeeType: z.enum(['none', 'percentage', 'flat']).optional(),
      cancellationFeeValue: z.coerce.number().min(0).optional(),
      rescheduleAllowed: z.boolean().optional(),
      rescheduleWindowHours: z.coerce.number().int().min(0).optional(),
      refundPolicyText: z.string().max(2000).optional(),
      termsAndConditions: z.string().max(3000).optional()
    })
    .optional(),
  packages: z.array(packageSchema).optional(),
  status: z.enum(['active', 'inactive', 'draft']).optional()
});

export function createPricePoliciesManagementRouter({ controller }) {
  const router = Router();

  router.use(requireAuth);

  router.get('/rows', asyncHandler(controller.getRows));
  router.put('/rows/:serviceId', validateBody(upsertSchema), asyncHandler(controller.upsertByServiceId));

  return router;
}
