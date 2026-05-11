import { Router } from 'express';
import { authController, requireAuth } from '../modules/identity/index.js';
import { validateBody } from '../shared/middleware/validate.js';
import {
  changePasswordSchema,
  forgotPasswordRequestOtpSchema,
  forgotPasswordResetSchema,
  loginSchema,
  registerSchema,
  requestContactChangeOtpSchema,
  resendOtpSchema,
  verifyContactChangeOtpSchema,
  verifyRegistrationOtpSchema
} from '../modules/identity/dtos/authSchemas.js';
import { asyncHandler } from '../shared/middleware/asyncHandler.js';

const router = Router();

router.post('/register', validateBody(registerSchema), asyncHandler(authController.registerSeller));
router.post('/login', validateBody(loginSchema), asyncHandler(authController.loginSeller));
router.post('/verify-otp', validateBody(verifyRegistrationOtpSchema), asyncHandler(authController.verifyRegistrationOtp));
router.post('/resend-otp', validateBody(resendOtpSchema), asyncHandler(authController.resendOtp));
router.post('/forgot-password/request-otp', validateBody(forgotPasswordRequestOtpSchema), asyncHandler(authController.requestForgotPasswordOtp));
router.post('/forgot-password/reset', validateBody(forgotPasswordResetSchema), asyncHandler(authController.resetForgotPassword));
router.post('/change-password', requireAuth, validateBody(changePasswordSchema), asyncHandler(authController.changePassword));

router.post(
  '/request-contact-change-otp',
  requireAuth,
  validateBody(requestContactChangeOtpSchema),
  asyncHandler(authController.requestContactChangeOtp)
);

router.post(
  '/verify-contact-change-otp',
  requireAuth,
  validateBody(verifyContactChangeOtpSchema),
  asyncHandler(authController.verifyContactChangeOtp)
);

export default router;
