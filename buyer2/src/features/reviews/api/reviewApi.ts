import { apiClient, toQueryString } from '@/services/apiClient';

export type EntityType = 'shop' | 'product' | 'service' | 'provider';

export type ReviewData = {
  review_id: string;
  _id?: string;
  shopId: string;
  targetType: EntityType;
  targetId: string;
  targetName: string;
  buyerId: string;
  reviewerId: string;
  reviewerName: string;
  orderId: string;
  bookingId: string;
  rating: number;
  title: string;
  comment: string;
  mediaUrls: string[];
  status: string;
  verifiedPurchase: boolean;
  isEdited: boolean;
  helpfulCount: number;
  unhelpfulCount: number;
  response: {
    text: string;
    respondedBy: string;
    respondedAt: string | null;
  };
  createdAt: string;
  updatedAt: string;
};

export type RatingStats = {
  averageRating: number;
  totalReviews: number;
  ratingBreakdown: Record<number, number>;
};

export type ReviewsPaginated = {
  reviews: ReviewData[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

/* ---- Buyer authenticated endpoints ---- */

export function createReview(input: {
  entityType: EntityType;
  entityId: string;
  shopId: string;
  sellerId?: string;
  orderId?: string;
  bookingId?: string;
  rating: number;
  title?: string;
  reviewText?: string;
  mediaUrls?: string[];
}) {
  return apiClient('/buyer/reviews', {
    method: 'POST',
    body: input,
    requiresAuth: true,
  });
}

export function updateReview(
  reviewId: string,
  input: {
    rating?: number;
    title?: string;
    reviewText?: string;
    mediaUrls?: string[];
  },
) {
  return apiClient(`/buyer/reviews/${encodeURIComponent(reviewId)}`, {
    method: 'PUT',
    body: input,
    requiresAuth: true,
  });
}

export function deleteReview(reviewId: string) {
  return apiClient(`/buyer/reviews/${encodeURIComponent(reviewId)}`, {
    method: 'DELETE',
    requiresAuth: true,
  });
}

export function getBuyerReviews(params?: {
  page?: number;
  limit?: number;
  entityType?: EntityType;
}) {
  const qs = toQueryString(params || {});
  return apiClient(`/buyer/reviews${qs}`, {
    requiresAuth: true,
  });
}

export function checkReviewEligibility(entityType: EntityType, entityId: string) {
  const qs = toQueryString({ entityType, entityId });
  return apiClient(`/buyer/reviews/eligibility${qs}`, {
    requiresAuth: true,
  });
}

export function voteReview(reviewId: string, voteType: 'helpful' | 'unhelpful') {
  return apiClient(`/buyer/reviews/${encodeURIComponent(reviewId)}/vote`, {
    method: 'POST',
    body: { voteType },
    requiresAuth: true,
  });
}

export function reportReview(reviewId: string, reason: string, details?: string) {
  return apiClient(`/buyer/reviews/${encodeURIComponent(reviewId)}/report`, {
    method: 'POST',
    body: { reason, details },
    requiresAuth: true,
  });
}

/* ---- Public endpoints (no auth) ---- */

export function getEntityReviews(
  entityType: EntityType,
  entityId: string,
  params?: {
    page?: number;
    limit?: number;
    sort?: string;
    rating?: number;
  },
) {
  const qs = toQueryString(params || {});
  return apiClient(
    `/reviews/entity/${encodeURIComponent(entityType)}/${encodeURIComponent(entityId)}${qs}`,
    { requiresAuth: false },
  );
}

export function getEntityRatingStats(entityType: EntityType, entityId: string) {
  return apiClient(
    `/reviews/entity/${encodeURIComponent(entityType)}/${encodeURIComponent(entityId)}/stats`,
    { requiresAuth: false },
  );
}
