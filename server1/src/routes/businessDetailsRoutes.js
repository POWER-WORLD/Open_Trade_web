import { Router } from 'express';
import { requireAuth } from '../modules/identity/index.js';
import { asyncHandler } from '../shared/middleware/asyncHandler.js';
import { validateBody } from '../shared/middleware/validate.js';
import { upsertBusinessDetailsSchema } from '../modules/account/dtos/businessDetailsSchemas.js';
import { businessDetailsController } from '../modules/account/index.js';

const router = Router();

router.get('/me', requireAuth, asyncHandler(businessDetailsController.getMyBusinessDetails));
router.put('/me', requireAuth, validateBody(upsertBusinessDetailsSchema), asyncHandler(businessDetailsController.upsertMyBusinessDetails));
router.delete('/me', requireAuth, asyncHandler(businessDetailsController.clearMyBusinessDetails));

export default router;
