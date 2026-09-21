import { apiClient, toQueryString } from '@/services/apiClient';

export type EntityType = 'shop' | 'product' | 'service' | 'provider';

export type ReviewData = {
  review_id: string;
  _id?: string;
  shop_id?: string;
  seller_id?: string;
  product_id?: string;
  service_id?: string;
  review_entity_type: EntityType;
  review_entity_id: string;
  buyer_id: string;
  reviewer_id?: string;
  reviewer_name: string;
  order_id?: string;
  booking_id?: string;
  review_rating: number;
  review_title: string;
  review_description: string;
  review_images: string[];
  review_status: string;
  is_verified_purchase: boolean;
  is_edited: boolean;
  helpful_count: number;
  unhelpful_count: number;
  response?: {
    text: string;
    responded_by: string;
    responded_at: string | null;
  };
  createdAt: string;
  updatedAt: string;
};

export type RatingStats = {
  average_rating: number;
  total_reviews: number;
  rating_breakdown: Record<number, number>;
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
  return apiClient('/buyer/reviews', {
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
  return apiClient(`/buyer/reviews/${encodeURIComponent(review_id)}`, {
    method: 'PUT',
    body: input,
    requiresAuth: true,
  });
}

export function deleteReview(review_id: string) {
  return apiClient(`/buyer/reviews/${encodeURIComponent(review_id)}`, {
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
  return apiClient(`/buyer/reviews${qs}`, {
    requiresAuth: true,
  });
}

export function checkReviewEligibility(review_entity_type: EntityType, review_entity_id: string) {
  const qs = toQueryString({ review_entity_type, review_entity_id });
  return apiClient(`/buyer/reviews/eligibility${qs}`, {
    requiresAuth: true,
  });
}

export function voteReview(review_id: string, review_vote_type: 'helpful' | 'unhelpful') {
  return apiClient(`/buyer/reviews/${encodeURIComponent(review_id)}/vote`, {
    method: 'POST',
    body: { review_vote_type },
    requiresAuth: true,
  });
}

export function reportReview(review_id: string, reason: string, details?: string) {
  return apiClient(`/buyer/reviews/${encodeURIComponent(review_id)}/report`, {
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
  return apiClient(
    `/reviews/entity/${encodeURIComponent(review_entity_type)}/${encodeURIComponent(review_entity_id)}${qs}`,
    { requiresAuth: false },
  );
}

export function getEntityRatingStats(review_entity_type: EntityType, review_entity_id: string) {
  return apiClient(
    `/reviews/entity/${encodeURIComponent(review_entity_type)}/${encodeURIComponent(review_entity_id)}/stats`,
    { requiresAuth: false },
  );
}
