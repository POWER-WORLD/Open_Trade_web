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

// ==========================================
// COUPONS SERVICES
// ==========================================
export const getCoupons = async ({ token, searchParams = {} }) => {
  const queryString = buildQueryString(searchParams);
  return apiRequest(`/api/promotions/coupons${queryString}`, {
    method: 'GET',
    token
  });
};

export const createCoupon = async ({ token, payload }) => {
  return apiRequest('/api/promotions/coupons', {
    method: 'POST',
    token,
    body: payload
  });
};

export const updateCoupon = async ({ token, couponId, payload }) => {
  return apiRequest(`/api/promotions/coupons/${couponId}`, {
    method: 'PUT',
    token,
    body: payload
  });
};

export const deleteCoupon = async ({ token, couponId }) => {
  return apiRequest(`/api/promotions/coupons/${couponId}`, {
    method: 'DELETE',
    token
  });
};

export const changeCouponStatus = async ({ token, couponId, status }) => {
  return apiRequest(`/api/promotions/coupons/${couponId}/status`, {
    method: 'PATCH',
    token,
    body: { coupon_status: status }
  });
};

// ==========================================
// OFFERS SERVICES
// ==========================================
export const getOffers = async ({ token, searchParams = {} }) => {
  const queryString = buildQueryString(searchParams);
  return apiRequest(`/api/promotions/offers${queryString}`, {
    method: 'GET',
    token
  });
};

export const createOffer = async ({ token, payload }) => {
  return apiRequest('/api/promotions/offers', {
    method: 'POST',
    token,
    body: payload
  });
};

export const updateOffer = async ({ token, offerId, payload }) => {
  return apiRequest(`/api/promotions/offers/${offerId}`, {
    method: 'PUT',
    token,
    body: payload
  });
};

export const deleteOffer = async ({ token, offerId }) => {
  return apiRequest(`/api/promotions/offers/${offerId}`, {
    method: 'DELETE',
    token
  });
};

export const changeOfferStatus = async ({ token, offerId, status }) => {
  return apiRequest(`/api/promotions/offers/${offerId}/status`, {
    method: 'PATCH',
    token,
    body: { offer_status: status }
  });
};
