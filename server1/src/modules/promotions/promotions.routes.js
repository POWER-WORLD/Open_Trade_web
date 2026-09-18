import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../identity/index.js';
import { asyncHandler } from '../../shared/middleware/asyncHandler.js';
import { validateBody } from '../../shared/middleware/validate.js';

// Coupon schemas
const createCouponSchema = z.object({
  code: z.string().trim().min(1, 'code is required').max(40),
  description: z.string().optional().default(''),
  discountType: z.enum(['percentage', 'flat']),
  discountValue: z.number().min(0, 'discountValue cannot be negative'),
  minOrderAmount: z.number().min(0).optional(),
  maxDiscountAmount: z.number().min(0).nullable().optional(),
  usageLimit: z.number().int().min(1).nullable().optional(),
  validFrom: z.string().trim().optional().nullable(),
  validUntil: z.string().trim().optional().nullable(),
  status: z.enum(['active', 'inactive', 'expired']).optional().default('active')
});

const updateCouponSchema = createCouponSchema.partial();

const changeCouponStatusSchema = z.object({
  status: z.enum(['active', 'inactive', 'expired'])
});

// Offer schemas
const createOfferSchema = z.object({
  title: z.string().trim().min(1).max(180).optional(),
  offer_title: z.string().trim().min(1).max(180).optional(),
  description: z.string().optional().default(''),
  offer_description: z.string().optional(),
  discountType: z.enum(['percentage', 'flat', 'buy_x_get_y']).optional(),
  offer_discount_type: z.enum(['percentage', 'flat', 'buy_x_get_y']).optional(),
  discountValue: z.number().min(0, 'discountValue cannot be negative').optional(),
  offer_discount_value: z.number().min(0, 'offer_discount_value cannot be negative').optional(),
  applicableTo: z.enum(['all', 'products', 'services', 'categories']).optional().default('all'),
  targetIds: z.array(z.string().trim()).optional().default([]),
  validFrom: z.string().trim().optional().nullable(),
  offer_valid_from: z.string().trim().optional().nullable(),
  validUntil: z.string().trim().optional().nullable(),
  offer_valid_until: z.string().trim().optional().nullable(),
  status: z.enum(['active', 'inactive', 'expired']).optional().default('active'),
  offer_status: z.enum(['active', 'inactive', 'expired']).optional()
}).refine((data) => Boolean(data.title || data.offer_title), {
  message: 'title or offer_title is required'
}).refine((data) => Boolean(data.discountType || data.offer_discount_type), {
  message: 'discountType or offer_discount_type is required'
}).refine((data) => data.discountValue !== undefined || data.offer_discount_value !== undefined, {
  message: 'discountValue or offer_discount_value is required'
});

const updateOfferSchema = z.object({
  title: z.string().trim().min(1).max(180).optional(),
  offer_title: z.string().trim().min(1).max(180).optional(),
  description: z.string().optional(),
  offer_description: z.string().optional(),
  discountType: z.enum(['percentage', 'flat', 'buy_x_get_y']).optional(),
  offer_discount_type: z.enum(['percentage', 'flat', 'buy_x_get_y']).optional(),
  discountValue: z.number().min(0).optional(),
  offer_discount_value: z.number().min(0).optional(),
  applicableTo: z.enum(['all', 'products', 'services', 'categories']).optional(),
  targetIds: z.array(z.string().trim()).optional(),
  validFrom: z.string().trim().optional().nullable(),
  offer_valid_from: z.string().trim().optional().nullable(),
  validUntil: z.string().trim().optional().nullable(),
  offer_valid_until: z.string().trim().optional().nullable(),
  status: z.enum(['active', 'inactive', 'expired']).optional(),
  offer_status: z.enum(['active', 'inactive', 'expired']).optional()
});

const changeOfferStatusSchema = z.object({
  status: z.enum(['active', 'inactive', 'expired']).optional(),
  offer_status: z.enum(['active', 'inactive', 'expired']).optional()
}).refine((data) => Boolean(data.status || data.offer_status), {
  message: 'status or offer_status is required'
});

export function createPromotionsRouter({ controller }) {
  const router = Router();

  router.use(requireAuth);

  // Coupons endpoints
  router.post('/coupons', validateBody(createCouponSchema), asyncHandler(controller.addCoupon));
  router.get('/coupons', asyncHandler(controller.getCoupons));
  router.put('/coupons/:couponId', validateBody(updateCouponSchema), asyncHandler(controller.updateCoupon));
  router.delete('/coupons/:couponId', asyncHandler(controller.deleteCoupon));
  router.patch('/coupons/:couponId/status', validateBody(changeCouponStatusSchema), asyncHandler(controller.changeCouponStatus));

  // Offers endpoints
  router.post('/offers', validateBody(createOfferSchema), asyncHandler(controller.addOffer));
  router.get('/offers', asyncHandler(controller.getOffers));
  router.put('/offers/:offerId', validateBody(updateOfferSchema), asyncHandler(controller.updateOffer));
  router.delete('/offers/:offerId', asyncHandler(controller.deleteOffer));
  router.patch('/offers/:offerId/status', validateBody(changeOfferStatusSchema), asyncHandler(controller.changeOfferStatus));

  return router;
}
