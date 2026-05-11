import { apiRequest } from './apiClient';

export const getSkuRows = async ({ token, searchParams = {} }) => {
  const params = new URLSearchParams();

  Object.entries(searchParams).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      params.set(key, String(value));
    }
  });

  const queryString = params.toString();
  const path = queryString ? `/api/sku-management/rows?${queryString}` : '/api/sku-management/rows';

  return apiRequest(path, {
    method: 'GET',
    token
  });
};

export const upsertSkuByProductId = async ({ token, productId, payload }) => {
  return apiRequest(`/api/sku-management/rows/${productId}`, {
    method: 'PUT',
    token,
    body: payload
  });
};
