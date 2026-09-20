import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../identity/index.js';
import { asyncHandler } from '../../shared/middleware/asyncHandler.js';
import { validateBody } from '../../shared/middleware/validate.js';

const upsertSchema = z.object({
  sku_code: z.string().trim().min(1).max(120).optional(),
  barcode: z.string().trim().max(160).optional(),
  hsn_code: z.string().trim().max(80).optional(),
  gtin: z.string().trim().max(80).optional(),
  internal_reference: z.string().trim().max(180).optional(),
  status: z.enum(['active', 'inactive']).optional()
});

export function createSkuManagementRouter({ controller }) {
  const router = Router();

  router.use(requireAuth);

  router.get('/rows', asyncHandler(controller.getRows));
  router.put('/rows/:product_id', validateBody(upsertSchema), asyncHandler(controller.upsertByProductId));

  return router;
}
