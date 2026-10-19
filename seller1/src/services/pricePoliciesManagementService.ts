import { apiRequest } from './apiClient';
import { notifyBuyerRevalidation } from './revalidationNotifier';

export const getPricePoliciesRows = async ({ token, searchParams = {} }) => {
  const params = new URLSearchParams();

  Object.entries(searchParams).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      params.set(key, String(value));
    }
  });

  const queryString = params.toString();
  const path = queryString
    ? `/api/price-policies-management/rows?${queryString}`
    : '/api/price-policies-management/rows';

  return apiRequest(path, {
    method: 'GET',
    token
  });
};

export const upsertPricePoliciesByServiceId = async ({
  token,
  service_id,
  payload
}: {
  token?: string | null;
  service_id: string;
  payload: Record<string, unknown>;
}) => {
  const result = await apiRequest(`/api/price-policies-management/rows/${service_id}`, {
    method: 'PUT',
    token,
    body: payload
  });
  notifyBuyerRevalidation('services');
  return result;
};

