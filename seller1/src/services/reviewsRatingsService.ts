import { apiRequest } from './apiClient';

const buildQueryString = (searchParams = {}) => {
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

export const getReviewsRatings = async ({ token, searchParams = {} }) => {
  const queryString = buildQueryString(searchParams);
  return apiRequest(`/api/reviews-ratings${queryString}`, {
    method: 'GET',
    token
  });
};

export const getReviewsRatingsStats = async ({ token, searchParams = {} }) => {
  const queryString = buildQueryString(searchParams);
  return apiRequest(`/api/reviews-ratings/stats${queryString}`, {
    method: 'GET',
    token
  });
};

export const createReviewRating = async ({ token, payload }) => {
  return apiRequest('/api/reviews-ratings', {
    method: 'POST',
    token,
    body: payload
  });
};

export const getSingleReviewRating = async ({ token, reviewId }) => {
  return apiRequest(`/api/reviews-ratings/${reviewId}`, {
    method: 'GET',
    token
  });
};

export const updateReviewRating = async ({ token, reviewId, payload }) => {
  return apiRequest(`/api/reviews-ratings/${reviewId}`, {
    method: 'PUT',
    token,
    body: payload
  });
};

export const changeReviewRatingStatus = async ({ token, reviewId, status }) => {
  return apiRequest(`/api/reviews-ratings/${reviewId}/status`, {
    method: 'PATCH',
    token,
    body: { status }
  });
};

export const upsertReviewRatingResponse = async ({ token, reviewId, responseText = '', clearResponse = false }) => {
  return apiRequest(`/api/reviews-ratings/${reviewId}/response`, {
    method: 'PATCH',
    token,
    body: {
      responseText,
      clearResponse
    }
  });
};

export const deleteReviewRating = async ({ token, reviewId }) => {
  return apiRequest(`/api/reviews-ratings/${reviewId}`, {
    method: 'DELETE',
    token
  });
};