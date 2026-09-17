import { apiRequest } from './apiClient';
import { notifyBuyerRevalidation } from './revalidationNotifier';

const toNumber = (value: unknown, fallback = 0) => {
  const next = Number(value);
  return Number.isFinite(next) ? next : fallback;
};

const normalizeImages = (images: unknown) => {
  if (!Array.isArray(images)) return [];
  return images
    .map((item) => String(item || '').trim())
    .filter(Boolean);
};

export const mapDynamicPayloadToService = (payload: Record<string, any> = {}) => {
  const {
    shopId,
    shop_id,
    sellerType,
    sellerSubType,
    serviceName,
    name,
    title,
    description,
    category,
    subcategory,
    price,
    basePrice,
    baseConsultationFee,
    packageFee,
    hourlyRate,
    location,
    serviceCoverage,
    serviceArea,
    serviceAreaType,
    images,
    imageUrls,
    status,
    ...attributes
  } = payload;

  const normalizedServiceName = String(serviceName || name || title || '').trim();
  const normalizedCategory = String(category || sellerType || 'general_service').trim();
  const normalizedSubcategory = String(subcategory || sellerSubType || 'general').trim();

  const normalizedPrice =
    price !== undefined
      ? toNumber(price, 0)
      : basePrice !== undefined
        ? toNumber(basePrice, 0)
        : baseConsultationFee !== undefined
          ? toNumber(baseConsultationFee, 0)
          : packageFee !== undefined
            ? toNumber(packageFee, 0)
            : toNumber(hourlyRate, 0);

  const normalizedLocation = location || serviceCoverage || serviceArea || serviceAreaType || '';

  return {
    ...(String(shopId || shop_id || '').trim() ? { shop_id: String(shopId || shop_id).trim(), shopId: String(shopId || shop_id).trim() } : {}),
    service_name: normalizedServiceName,
    service_description: String(description || '').trim(),
    service_category_id: normalizedCategory,
    service_subcategory_id: normalizedSubcategory,
    service_price: normalizedPrice,
    service_images: normalizeImages(images || imageUrls),
    service_status: status === 'inactive' ? 'inactive' : 'active',
    serviceName: normalizedServiceName,
    description: String(description || '').trim(),
    category: normalizedCategory,
    subcategory: normalizedSubcategory,
    price: normalizedPrice,
    location: normalizedLocation,
    images: normalizeImages(images || imageUrls),
    status: status === 'inactive' ? 'inactive' : 'active',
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

export const getSingleService = async ({ token, serviceId }) => {
  return apiRequest(`/api/services/${serviceId}`, {
    method: 'GET',
    token
  });
};

export const updateService = async ({ token, serviceId, payload }) => {
  const result = await apiRequest(`/api/services/${serviceId}`, {
    method: 'PUT',
    token,
    body: payload
  });
  notifyBuyerRevalidation('services');
  return result;
};

export const deleteService = async ({ token, serviceId }) => {
  const result = await apiRequest(`/api/services/${serviceId}`, {
    method: 'DELETE',
    token
  });
  notifyBuyerRevalidation('services');
  return result;
};

export const changeServiceStatus = async ({ token, serviceId, status }) => {
  const result = await apiRequest(`/api/services/${serviceId}/status`, {
    method: 'PATCH',
    token,
    body: { status }
  });
  notifyBuyerRevalidation('services');
  return result;
};
