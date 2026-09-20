import { apiRequest } from './apiClient';
import { notifyBuyerRevalidation } from './revalidationNotifier';

export const getPriceInventoryRows = async ({ token, searchParams = {} }) => {
  const params = new URLSearchParams();

  Object.entries(searchParams).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      params.set(key, String(value));
    }
  });

  const queryString = params.toString();
  const path = queryString
    ? `/api/price-inventory-management/rows?${queryString}`
    : '/api/price-inventory-management/rows';

  return apiRequest(path, {
    method: 'GET',
    token
  });
};

export const upsertPriceInventoryByProductId = async ({ token, product_id, payload }) => {
  const result = await apiRequest(`/api/price-inventory-management/rows/${product_id}`, {
    method: 'PUT',
    token,
    body: payload
  });
  notifyBuyerRevalidation('products');
  return result;
};

