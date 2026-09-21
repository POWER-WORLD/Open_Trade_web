import { z } from 'zod';

export const ENTITY_TYPES = ['shop', 'product', 'service', 'provider'] as const;
export type EntityType = (typeof ENTITY_TYPES)[number];

export const createReviewSchema = z.object({
  review_entity_type: z.enum(ENTITY_TYPES),
  review_entity_id: z.string().trim().min(1).max(120),
  shop_id: z.string().trim().min(1).max(120),
  seller_id: z.string().trim().max(120).optional().default(''),
  order_id: z.string().trim().max(120).optional().default(''),
  booking_id: z.string().trim().max(120).optional().default(''),
  review_rating: z.coerce.number().int().min(1).max(5),
  review_title: z.string().trim().max(180).optional().default(''),
  review_description: z.string().trim().max(4000).optional().default(''),
  review_images: z.array(z.string().url().max(2048)).max(10).optional().default([]),
});

export const updateReviewSchema = z.object({
  review_rating: z.coerce.number().int().min(1).max(5).optional(),
  review_title: z.string().trim().max(180).optional(),
  review_description: z.string().trim().max(4000).optional(),
  review_images: z.array(z.string().url().max(2048)).max(10).optional(),
});

export const reviewParamsSchema = z.object({
  review_id: z.string().trim().min(1),
});

export const entityParamsSchema = z.object({
  review_entity_type: z.enum(ENTITY_TYPES),
  review_entity_id: z.string().trim().min(1),
});

export const entityReviewsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  sort: z.enum(['latest', 'highest', 'lowest', 'helpful']).default('latest'),
  review_rating: z.coerce.number().int().min(1).max(5).optional(),
});

export const buyerReviewsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  review_entity_type: z.enum(ENTITY_TYPES).optional(),
});

export const voteSchema = z.object({
  review_vote_type: z.enum(['helpful', 'unhelpful']),
});

export const reportSchema = z.object({
  reason: z.enum(['spam', 'inappropriate', 'fake', 'other']),
  details: z.string().trim().max(1000).optional().default(''),
});

export const eligibilityQuerySchema = z.object({
  review_entity_type: z.enum(ENTITY_TYPES),
  review_entity_id: z.string().trim().min(1),
});
