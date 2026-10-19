import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../identity/index.js';
import { asyncHandler } from '../../shared/middleware/asyncHandler.js';
import { validateBody } from '../../shared/middleware/validate.js';

// Coupon schemas
const createCouponSchema = z.object({
  coupon_code: z.string().trim().min(1, 'coupon_code is required').max(40),
  coupon_description: z.string().optional().default(''),
  coupon_discount_type: z.enum(['percentage', 'flat']),
  coupon_discount_value: z.number().min(0, 'coupon_discount_value cannot be negative'),
  coupon_min_order_amount: z.number().min(0).optional().default(0),
  coupon_max_discount_amount: z.number().min(0).nullable().optional(),
  coupon_usage_limit: z.number().int().min(1).nullable().optional(),
  coupon_valid_from: z.string().trim().optional().nullable(),
  coupon_valid_until: z.string().trim().optional().nullable(),
  coupon_status: z.enum(['active', 'inactive', 'expired']).optional().default('active')
});

const updateCouponSchema = z.object({
  coupon_code: z.string().trim().min(1).max(40).optional(),
  coupon_description: z.string().optional(),
  coupon_discount_type: z.enum(['percentage', 'flat']).optional(),
  coupon_discount_value: z.number().min(0).optional(),
  coupon_min_order_amount: z.number().min(0).optional(),
  coupon_max_discount_amount: z.number().min(0).nullable().optional(),
  coupon_usage_limit: z.number().int().min(1).nullable().optional(),
  coupon_valid_from: z.string().trim().optional().nullable(),
  coupon_valid_until: z.string().trim().optional().nullable(),
  coupon_status: z.enum(['active', 'inactive', 'expired']).optional()
});

const changeCouponStatusSchema = z.object({
  coupon_status: z.enum(['active', 'inactive', 'expired'])
});

// Offer schemas
const createOfferSchema = z.object({
  offer_title: z.string().trim().min(1, 'offer_title is required').max(180),
  offer_description: z.string().optional().default(''),
  offer_discount_type: z.enum(['percentage', 'flat', 'buy_x_get_y']),
  offer_discount_value: z.number().min(0, 'offer_discount_value cannot be negative'),
  applicable_to: z.enum(['all', 'products', 'services', 'categories']).optional().default('all'),
  target_ids: z.array(z.string().trim()).optional().default([]),
  offer_valid_from: z.string().trim().optional().nullable(),
  offer_valid_until: z.string().trim().optional().nullable(),
  offer_status: z.enum(['active', 'inactive', 'expired']).optional().default('active')
});

const updateOfferSchema = z.object({
  offer_title: z.string().trim().min(1).max(180).optional(),
  offer_description: z.string().optional(),
  offer_discount_type: z.enum(['percentage', 'flat', 'buy_x_get_y']).optional(),
  offer_discount_value: z.number().min(0).optional(),
  applicable_to: z.enum(['all', 'products', 'services', 'categories']).optional(),
  target_ids: z.array(z.string().trim()).optional(),
  offer_valid_from: z.string().trim().optional().nullable(),
  offer_valid_until: z.string().trim().optional().nullable(),
  offer_status: z.enum(['active', 'inactive', 'expired']).optional()
});

const changeOfferStatusSchema = z.object({
  offer_status: z.enum(['active', 'inactive', 'expired'])
});

export function createPromotionsRouter({ controller }) {
  const router = Router();

  router.use(requireAuth);

  // Coupons endpoints
  router.post('/coupons', validateBody(createCouponSchema), asyncHandler(controller.addCoupon));
  router.get('/coupons', asyncHandler(controller.getCoupons));
  router.put('/coupons/:coupon_id', validateBody(updateCouponSchema), asyncHandler(controller.updateCoupon));
  router.delete('/coupons/:coupon_id', asyncHandler(controller.deleteCoupon));
  router.patch('/coupons/:coupon_id/status', validateBody(changeCouponStatusSchema), asyncHandler(controller.changeCouponStatus));

  // Offers endpoints
  router.post('/offers', validateBody(createOfferSchema), asyncHandler(controller.addOffer));
  router.get('/offers', asyncHandler(controller.getOffers));
  router.put('/offers/:offer_id', validateBody(updateOfferSchema), asyncHandler(controller.updateOffer));
  router.delete('/offers/:offer_id', asyncHandler(controller.deleteOffer));
  router.patch('/offers/:offer_id/status', validateBody(changeOfferStatusSchema), asyncHandler(controller.changeOfferStatus));

  return router;
}
