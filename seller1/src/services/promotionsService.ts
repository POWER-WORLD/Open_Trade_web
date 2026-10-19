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

export const updateCoupon = async ({
  token,
  coupon_id,
  payload
}: {
  token?: string;
  coupon_id: string;
  payload: Record<string, unknown>;
}) => {
  return apiRequest(`/api/promotions/coupons/${coupon_id}`, {
    method: 'PUT',
    token,
    body: payload
  });
};

export const deleteCoupon = async ({
  token,
  coupon_id
}: {
  token?: string;
  coupon_id: string;
}) => {
  return apiRequest(`/api/promotions/coupons/${coupon_id}`, {
    method: 'DELETE',
    token
  });
};

export const changeCouponStatus = async ({
  token,
  coupon_id,
  status
}: {
  token?: string;
  coupon_id: string;
  status: string;
}) => {
  return apiRequest(`/api/promotions/coupons/${coupon_id}/status`, {
    method: 'PATCH',
    token,
    body: { coupon_status: status }
  });
};

// ==========================================
// OFFERS SERVICES
// ==========================================
export const getOffers = async ({ token, searchParams = {} }: { token?: string; searchParams?: Record<string, unknown> }) => {
  const queryString = buildQueryString(searchParams);
  return apiRequest(`/api/promotions/offers${queryString}`, {
    method: 'GET',
    token
  });
};

export const createOffer = async ({ token, payload }: { token?: string; payload: Record<string, unknown> }) => {
  return apiRequest('/api/promotions/offers', {
    method: 'POST',
    token,
    body: payload
  });
};

export const updateOffer = async ({
  token,
  offer_id,
  payload
}: {
  token?: string;
  offer_id: string;
  payload: Record<string, unknown>;
}) => {
  return apiRequest(`/api/promotions/offers/${offer_id}`, {
    method: 'PUT',
    token,
    body: payload
  });
};

export const deleteOffer = async ({
  token,
  offer_id
}: {
  token?: string;
  offer_id: string;
}) => {
  return apiRequest(`/api/promotions/offers/${offer_id}`, {
    method: 'DELETE',
    token
  });
};

export const changeOfferStatus = async ({
  token,
  offer_id,
  status
}: {
  token?: string;
  offer_id: string;
  status: string;
}) => {
  return apiRequest(`/api/promotions/offers/${offer_id}/status`, {
    method: 'PATCH',
    token,
    body: { offer_status: status }
  });
};
