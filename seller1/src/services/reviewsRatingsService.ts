import { apiRequest } from './apiClient';

const buildQueryString = (searchParams: Record<string, unknown> = {}) => {
  const params = new URLSearchParams();

  Object.entries(searchParams).forEach(([key, value]) => {
    if (value === undefined || value === null) return;

    const normalized = String(value).trim();
    if (!normalized) return;

    params.set(key, normalized);
  });

  const queryString = params.toString();
  return queryString ? `?${queryString}` : '';
};

export const getReviewsRatings = async ({
  token,
  searchParams = {}
}: {
  token?: string | null;
  searchParams?: Record<string, unknown>;
}) => {
  const queryString = buildQueryString(searchParams);
  return apiRequest(`/api/reviews-ratings${queryString}`, {
    method: 'GET',
    token
  });
};

export const getReviewsRatingsStats = async ({
  token,
  searchParams = {}
}: {
  token?: string | null;
  searchParams?: Record<string, unknown>;
}) => {
  const queryString = buildQueryString(searchParams);
  return apiRequest(`/api/reviews-ratings/stats${queryString}`, {
    method: 'GET',
    token
  });
};

export const createReviewRating = async ({
  token,
  payload
}: {
  token?: string | null;
  payload: Record<string, unknown>;
}) => {
  return apiRequest('/api/reviews-ratings', {
    method: 'POST',
    token,
    body: payload
  });
};

export const getSingleReviewRating = async ({
  token,
  review_id
}: {
  token?: string | null;
  review_id: string;
}) => {
  return apiRequest(`/api/reviews-ratings/${encodeURIComponent(review_id)}`, {
    method: 'GET',
    token
  });
};

export const updateReviewRating = async ({
  token,
  review_id,
  payload
}: {
  token?: string | null;
  review_id: string;
  payload: Record<string, unknown>;
}) => {
  return apiRequest(`/api/reviews-ratings/${encodeURIComponent(review_id)}`, {
    method: 'PUT',
    token,
    body: payload
  });
};

export const changeReviewRatingStatus = async ({
  token,
  review_id,
  status
}: {
  token?: string | null;
  review_id: string;
  status: string;
}) => {
  return apiRequest(`/api/reviews-ratings/${encodeURIComponent(review_id)}/status`, {
    method: 'PATCH',
    token,
    body: { status }
  });
};

export const upsertReviewRatingResponse = async ({
  token,
  review_id,
  response_text = '',
  clear_response = false
}: {
  token?: string | null;
  review_id: string;
  response_text?: string;
  clear_response?: boolean;
}) => {
  return apiRequest(`/api/reviews-ratings/${encodeURIComponent(review_id)}/response`, {
    method: 'PATCH',
    token,
    body: {
      response_text,
      clear_response
    }
  });
};

export const deleteReviewRating = async ({
  token,
  review_id
}: {
  token?: string | null;
  review_id: string;
}) => {
  return apiRequest(`/api/reviews-ratings/${encodeURIComponent(review_id)}`, {
    method: 'DELETE',
    token
  });
};