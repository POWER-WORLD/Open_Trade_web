import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../identity/index.js';
import { asyncHandler } from '../../shared/middleware/asyncHandler.js';
import { validateBody } from '../../shared/middleware/validate.js';

const baseReviewSchema = z.object({
  target_type: z.enum(['shop', 'product', 'service', 'provider']).optional(),
  target_id: z.string().trim().min(1).max(120).optional(),
  target_name: z.string().trim().max(160).optional().default(''),
  buyer_id: z.string().trim().max(120).optional().default(''),
  buyer_name: z.string().trim().min(1).max(120).optional().default('Anonymous'),
  reviewer_id: z.string().trim().max(120).optional().default(''),
  reviewer_name: z.string().trim().min(1).max(120).optional().default('Anonymous'),
  rating: z.coerce.number().min(1).max(5),
  title: z.string().trim().max(180).optional().default(''),
  comment: z.string().trim().max(4000).optional().default(''),
  status: z.enum(['published', 'hidden', 'flagged']).optional().default('published'),
  verified_purchase: z.boolean().optional().default(false),
  helpful_count: z.coerce.number().int().min(0).optional().default(0),
  response_text: z.string().trim().max(2000).optional(),
  metadata: z.record(z.any()).optional().default({})
});

const updateReviewSchema = baseReviewSchema.partial().extend({
  clear_response: z.boolean().optional()
});

const updateStatusSchema = z.object({
  status: z.enum(['published', 'hidden', 'flagged'])
});

const updateResponseSchema = z
  .object({
    response_text: z.string().trim().max(2000).optional(),
    clear_response: z.boolean().optional().default(false)
  })
  .refine(
    (payload) =>
      payload.clear_response === true ||
      Boolean(payload.response_text && payload.response_text.length > 0),
    {
      message: 'response_text is required unless clear_response=true',
      path: ['response_text']
    }
  );

export function createReviewsRatingsRouter({ controller }) {
  const router = Router();

  router.use(requireAuth);

  router.get('/', asyncHandler(controller.listReviews));
  router.get('/stats', asyncHandler(controller.getReviewStats));
  router.post('/', validateBody(baseReviewSchema), asyncHandler(controller.createReview));
  router.get('/:review_id', asyncHandler(controller.getReviewById));
  router.put('/:review_id', validateBody(updateReviewSchema), asyncHandler(controller.updateReview));
  router.patch('/:review_id/status', validateBody(updateStatusSchema), asyncHandler(controller.updateReviewStatus));
  router.patch('/:review_id/response', validateBody(updateResponseSchema), asyncHandler(controller.upsertReviewResponse));
  router.delete('/:review_id', asyncHandler(controller.deleteReview));

  return router;
}