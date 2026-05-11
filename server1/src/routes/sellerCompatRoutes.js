import { Router } from 'express';
import { authController } from '../modules/identity/index.js';
import { asyncHandler } from '../shared/middleware/asyncHandler.js';
import { validateBody } from '../shared/middleware/validate.js';
import { resendOtpSchema } from '../modules/identity/dtos/authSchemas.js';

const router = Router();

router.post('/resend-otp', validateBody(resendOtpSchema), asyncHandler(authController.resendOtp));

export default router;
