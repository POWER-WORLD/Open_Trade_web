import { apiRequest } from './apiClient';
import { notifyBuyerRevalidation } from './revalidationNotifier';
import { normalizeRequiredCategories, normalizeSubcategories } from '@/lib/taxonomy';

const normalizeImages = (images: unknown): string[] => {
  if (!Array.isArray(images)) return [];
  return images
    .map((item) => String(item || '').trim())
    .filter(Boolean);
};

export const mapDynamicPayloadToService = (payload: Record<string, any> = {}) => {
  const {
    shop_id,
    service_name,
    service_description,
    categories,
    subcategories,
    service_price,
    price,
    location,
    service_images,
    service_status,
    service_visibility,
    ...attributes
  } = payload;

  const resolvedPrice = Number.isFinite(Number(service_price))
    ? Number(service_price)
    : Number.isFinite(Number(price))
    ? Number(price)
    : 0;

  return {
    ...(String(shop_id || '').trim() ? { shop_id: String(shop_id).trim() } : {}),
    service_name: String(service_name || '').trim(),
    service_description: String(service_description || '').trim(),
    categories: normalizeRequiredCategories(categories, ['general_service']),
    subcategories: normalizeSubcategories(subcategories),
    service_price: resolvedPrice,
    service_images: normalizeImages(service_images),
    service_status: service_status === 'inactive' ? 'inactive' : 'active',
    service_visibility: service_visibility === 'private' ? 'private' : 'public',
    location: location || String(attributes.serviceCoverage || ''),
    attributes
  };
};

export const createService = async ({ token, payload }) => {
  const result = await apiRequest('/api/services', {
    method: 'POST',
    token,
    body: payload
  });
  notifyBuyerRevalidation('services');
  return result;
};

export const createServiceFromDynamicPayload = async ({ token, payload }) => {
  return createService({ token, payload: mapDynamicPayloadToService(payload) });
};

export const getServices = async ({ token, searchParams = {} }) => {
  const params = new URLSearchParams();

  Object.entries(searchParams).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      params.set(key, String(value));
    }
  });

  const queryString = params.toString();
  const path = queryString ? `/api/services?${queryString}` : '/api/services';

  return apiRequest(path, {
    method: 'GET',
    token
  });
};

export const getSingleService = async ({ token, service_id }) => {
  return apiRequest(`/api/services/${service_id}`, {
    method: 'GET',
    token
  });
};

export const updateService = async ({ token, service_id, payload }) => {
  const result = await apiRequest(`/api/services/${service_id}`, {
    method: 'PUT',
    token,
    body: payload
  });
  notifyBuyerRevalidation('services');
  return result;
};

export const deleteService = async ({ token, service_id }) => {
  const result = await apiRequest(`/api/services/${service_id}`, {
    method: 'DELETE',
    token
  });
  notifyBuyerRevalidation('services');
  return result;
};

export const changeServiceStatus = async ({ token, service_id, service_status }) => {
  const result = await apiRequest(`/api/services/${service_id}/status`, {
    method: 'PATCH',
    token,
    body: { service_status }
  });
  notifyBuyerRevalidation('services');
  return result;
};
