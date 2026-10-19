import { Router } from 'express';
import { requireAuth } from '../identity/index.js';
import { asyncHandler } from '../../shared/middleware/asyncHandler.js';
import { validateBody } from '../../shared/middleware/validate.js';
import { z } from 'zod';

const upsertSchema = z.object({
  pricing: z
    .object({
      currency: z.string().trim().min(3).max(8).optional(),
      listPrice: z.coerce.number().min(0).optional(),
      salePrice: z.coerce.number().min(0).optional(),
      costPrice: z.coerce.number().min(0).optional(),
      taxRate: z.coerce.number().min(0).max(100).optional(),
      discountType: z.enum(['none', 'percentage', 'flat']).optional(),
      discountValue: z.coerce.number().min(0).optional()
    })
    .optional(),
  inventory: z
    .object({
      inventory_available_quantity: z.coerce.number().int().min(0).optional(),
      inventory_reserved_quantity: z.coerce.number().int().min(0).optional(),
      incomingStock: z.coerce.number().int().min(0).optional(),
      inventory_reorder_level: z.coerce.number().int().min(0).optional(),
      safetyStock: z.coerce.number().int().min(0).optional(),
      allowBackorder: z.boolean().optional(),
      minOrderQty: z.coerce.number().int().min(1).optional(),
      maxOrderQty: z.coerce.number().int().min(0).optional()
    })
    .optional(),
  status: z.enum(['active', 'inactive', 'out_of_stock', 'preorder']).optional()
});

export function createPriceInventoryManagementRouter({ controller }) {
  const router = Router();

  router.use(requireAuth);

  router.get('/rows', asyncHandler(controller.getRows));
  router.put(
    '/rows/:product_id',
    validateBody(upsertSchema),
    asyncHandler(controller.upsertByProductId)
  );

  return router;
}
