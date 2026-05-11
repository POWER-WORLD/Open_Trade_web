import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../identity/index.js';
import { asyncHandler } from '../../shared/middleware/asyncHandler.js';
import { validateBody } from '../../shared/middleware/validate.js';

const baseReviewSchema = z.object({
  targetType: z.enum(['shop', 'product', 'service', 'provider']),
  targetId: z.string().trim().min(1).max(120).optional(),
  targetName: z.string().trim().max(160).optional().default(''),
  reviewerId: z.string().trim().max(120).optional().default(''),
  reviewerName: z.string().trim().min(1).max(120).optional().default('Anonymous'),
  rating: z.coerce.number().min(1).max(5),
  title: z.string().trim().max(180).optional().default(''),
  comment: z.string().trim().max(4000).optional().default(''),
  status: z.enum(['published', 'hidden', 'flagged']).optional().default('published'),
  verifiedPurchase: z.boolean().optional().default(false),
  helpfulCount: z.coerce.number().int().min(0).optional().default(0),
  responseText: z.string().trim().max(2000).optional(),
  metadata: z.record(z.any()).optional().default({})
});

const updateReviewSchema = baseReviewSchema.partial().extend({
  clearResponse: z.boolean().optional()
});

const updateStatusSchema = z.object({
  status: z.enum(['published', 'hidden', 'flagged'])
});

const updateResponseSchema = z
  .object({
    responseText: z.string().trim().max(2000).optional(),
    clearResponse: z.boolean().optional().default(false)
  })
  .refine(
    (payload) => payload.clearResponse === true || Boolean(payload.responseText && payload.responseText.length > 0),
    {
      message: 'responseText is required unless clearResponse=true',
      path: ['responseText']
    }
  );

export function createReviewsRatingsRouter({ controller }) {
  const router = Router();

  router.use(requireAuth);

  router.get('/', asyncHandler(controller.listReviews));
  router.get('/stats', asyncHandler(controller.getReviewStats));
  router.post('/', validateBody(baseReviewSchema), asyncHandler(controller.createReview));
  router.get('/:reviewId', asyncHandler(controller.getReviewById));
  router.put('/:reviewId', validateBody(updateReviewSchema), asyncHandler(controller.updateReview));
  router.patch('/:reviewId/status', validateBody(updateStatusSchema), asyncHandler(controller.updateReviewStatus));
  router.patch('/:reviewId/response', validateBody(updateResponseSchema), asyncHandler(controller.upsertReviewResponse));
  router.delete('/:reviewId', asyncHandler(controller.deleteReview));

  return router;
}