import { Router } from 'express';
import { requireAuth } from '../modules/identity/index.js';
import { asyncHandler } from '../shared/middleware/asyncHandler.js';
import { profileController } from '../modules/account/index.js';
import { validateBody } from '../shared/middleware/validate.js';
import { updatePaymentDetailsSchema, updateProfileSchema } from '../modules/account/dtos/profileSchemas.js';

const router = Router();

router.get('/me', requireAuth, asyncHandler(profileController.getMyProfile));
router.put('/me', requireAuth, validateBody(updateProfileSchema), asyncHandler(profileController.updateMyProfile));
router.get('/payment-details', requireAuth, asyncHandler(profileController.getMyPaymentDetails));
router.put('/payment-details',requireAuth,validateBody(updatePaymentDetailsSchema),asyncHandler(profileController.updateMyPaymentDetails));
router.delete('/payment-details', requireAuth, asyncHandler(profileController.clearMyPaymentDetails));

export default router;
