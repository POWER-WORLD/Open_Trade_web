import { Router } from 'express';
import { requireAuth } from '../modules/identity/index.js';
import { asyncHandler } from '../shared/middleware/asyncHandler.js';
import { shopController } from '../modules/account/index.js';
import { validateBody } from '../shared/middleware/validate.js';
import { updateShopSchema, updateShopStatusSchema } from '../modules/account/dtos/shopSchemas.js';

const router = Router();

router.get('/me', requireAuth, asyncHandler(shopController.getMyShop));
router.put('/me', requireAuth, validateBody(updateShopSchema), asyncHandler(shopController.updateMyShop));
router.patch('/me/status', requireAuth, validateBody(updateShopStatusSchema), asyncHandler(shopController.updateMyShopStatus));

export default router;
