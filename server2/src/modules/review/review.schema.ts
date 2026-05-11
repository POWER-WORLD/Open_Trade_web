import { z } from 'zod';

export const ENTITY_TYPES = ['shop', 'product', 'service', 'provider'] as const;
export type EntityType = (typeof ENTITY_TYPES)[number];

export const createReviewSchema = z.object({
  entityType: z.enum(ENTITY_TYPES),
  entityId: z.string().trim().min(1).max(120),
  shopId: z.string().trim().min(1).max(120),
  sellerId: z.string().trim().max(120).optional().default(''),
  orderId: z.string().trim().max(120).optional().default(''),
  bookingId: z.string().trim().max(120).optional().default(''),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(180).optional().default(''),
  reviewText: z.string().trim().max(4000).optional().default(''),
  mediaUrls: z.array(z.string().url().max(2048)).max(10).optional().default([]),
});

export const updateReviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5).optional(),
  title: z.string().trim().max(180).optional(),
  reviewText: z.string().trim().max(4000).optional(),
  mediaUrls: z.array(z.string().url().max(2048)).max(10).optional(),
});

export const reviewParamsSchema = z.object({
  reviewId: z.string().trim().min(1),
});

export const entityParamsSchema = z.object({
  entityType: z.enum(ENTITY_TYPES),
  entityId: z.string().trim().min(1),
});

export const entityReviewsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  sort: z.enum(['latest', 'highest', 'lowest', 'helpful']).default('latest'),
  rating: z.coerce.number().int().min(1).max(5).optional(),
});

export const buyerReviewsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  entityType: z.enum(ENTITY_TYPES).optional(),
});

export const voteSchema = z.object({
  voteType: z.enum(['helpful', 'unhelpful']),
});

export const reportSchema = z.object({
  reason: z.enum(['spam', 'inappropriate', 'fake', 'other']),
  details: z.string().trim().max(1000).optional().default(''),
});

export const eligibilityQuerySchema = z.object({
  entityType: z.enum(ENTITY_TYPES),
  entityId: z.string().trim().min(1),
});
