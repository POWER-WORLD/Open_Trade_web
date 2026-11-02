import { apiClient, toQueryString } from '@/services/apiClient';
import type { EntityType, ReviewData, RatingStats, ReviewsPaginated } from '@/types/review';
import type { ApiResponse } from '@/services/api';

export type { EntityType, ReviewData, RatingStats, ReviewsPaginated };

export interface ReviewEligibilityResponse {
  can_review: boolean;
  existing_review_id?: string | null;
  eligibility_reason?: string;
}

/* ---- Buyer authenticated endpoints ---- */

export function createReview(input: {
  review_entity_type: EntityType;
  review_entity_id: string;
  shop_id: string;
  seller_id?: string;
  order_id?: string;
  booking_id?: string;
  review_rating: number;
  review_title?: string;
  review_description?: string;
  review_images?: string[];
}) {
  return apiClient<ApiResponse<{ review: ReviewData }>>('/buyer/reviews', {
    method: 'POST',
    body: input,
    requiresAuth: true,
  });
}

export function updateReview(
  review_id: string,
  input: {
    review_rating?: number;
    review_title?: string;
    review_description?: string;
    review_images?: string[];
  },
) {
  return apiClient<ApiResponse<{ review: ReviewData }>>(`/buyer/reviews/${encodeURIComponent(review_id)}`, {
    method: 'PUT',
    body: input,
    requiresAuth: true,
  });
}

export function deleteReview(review_id: string) {
  return apiClient<ApiResponse<{ message: string }>>(`/buyer/reviews/${encodeURIComponent(review_id)}`, {
    method: 'DELETE',
    requiresAuth: true,
  });
}

export function getBuyerReviews(params?: {
  page?: number;
  limit?: number;
  review_entity_type?: EntityType;
}) {
  const qs = toQueryString(params || {});
  return apiClient<ApiResponse<ReviewsPaginated>>(`/buyer/reviews${qs}`, {
    requiresAuth: true,
  });
}

export function checkReviewEligibility(review_entity_type: EntityType, review_entity_id: string) {
  const qs = toQueryString({ review_entity_type, review_entity_id });
  return apiClient<ApiResponse<ReviewEligibilityResponse>>(`/buyer/reviews/eligibility${qs}`, {
    requiresAuth: true,
  });
}

export function voteReview(review_id: string, review_vote_type: 'helpful' | 'unhelpful') {
  return apiClient<ApiResponse<{ message: string }>>(`/buyer/reviews/${encodeURIComponent(review_id)}/vote`, {
    method: 'POST',
    body: { review_vote_type },
    requiresAuth: true,
  });
}

export function reportReview(review_id: string, reason: string, details?: string) {
  return apiClient<ApiResponse<{ message: string }>>(`/buyer/reviews/${encodeURIComponent(review_id)}/report`, {
    method: 'POST',
    body: { reason, details },
    requiresAuth: true,
  });
}

/* ---- Public endpoints (no auth) ---- */

export function getEntityReviews(
  review_entity_type: EntityType,
  review_entity_id: string,
  params?: {
    page?: number;
    limit?: number;
    sort?: string;
    review_rating?: number;
  },
) {
  const qs = toQueryString(params || {});
  return apiClient<ApiResponse<ReviewsPaginated>>(
    `/reviews/entity/${encodeURIComponent(review_entity_type)}/${encodeURIComponent(review_entity_id)}${qs}`,
    { requiresAuth: false },
  );
}

export function getEntityRatingStats(review_entity_type: EntityType, review_entity_id: string) {
  return apiClient<ApiResponse<{ stats: RatingStats }>>(
    `/reviews/entity/${encodeURIComponent(review_entity_type)}/${encodeURIComponent(review_entity_id)}/stats`,
    { requiresAuth: false },
  );
}
