import { apiRequest } from './apiClient';
import { notifyBuyerRevalidation } from './revalidationNotifier';

const CATALOG_BLOCKED_ATTRIBUTE_KEYS = new Set([
  'price',
  'sellingPrice',
  'mrp',
  'distributorPrice',
  'quotedUnitPrice',
  'sellingPricePerLicense',
  'bundlePrice',
  'annualPlanPrice',
  'extendedLicensePrice',
  'basePrice',
  'discountedPrice',
  'listPrice',
  'salePrice',
  'costPrice',
  'taxRate',
  'taxClass',
  'discountType',
  'discountValue',
  'stock',
  'stockQuantity',
  'availableStock',
  'reservedStock',
  'incomingStock',
  'reorderLevel',
  'safetyStock',
  'minOrderQty',
  'maxOrderQty',
  'allowBackorder',
  'availableDownloads',
  'sku',
  'barcode',
  'hsnCode',
  'gtin',
  'internalReference'
]);

const sanitizeAttributes = (attributes: Record<string, any> = {}) => {
  const nextAttributes: Record<string, any> = {};

  Object.entries(attributes).forEach(([key, value]) => {
    if (CATALOG_BLOCKED_ATTRIBUTE_KEYS.has(key)) {
      return;
    }

    nextAttributes[key] = value;
  });

  return nextAttributes;
};

const normalizeImages = (images: unknown): string[] => {
  if (!Array.isArray(images)) {
    return [];
  }

  return images
    .map((item) => String(item || '').trim())
    .filter(Boolean);
};

export const mapDynamicPayloadToProduct = (payload: Record<string, any> = {}) => {
  const {
    shopId,
    shop_id,
    sellerType,
    sellerSubType,
    productName,
    name,
    title,
    templateTitle,
    courseTitle,
    contentTitle,
    description,
    category,
    subcategory,
    images,
    imageUrls,
    status,
    ...attributes
  } = payload;

  const normalizedProductName = String(
    productName || name || title || templateTitle || courseTitle || contentTitle || ''
  ).trim();
  const normalizedCategory = String(category || sellerType || 'general').trim();
  const normalizedSubcategory = String(subcategory || sellerSubType || 'general').trim();
  const sanitizedAttributes = sanitizeAttributes(attributes);

  return {
    ...(String(shopId || shop_id || '').trim() ? { shop_id: String(shopId || shop_id).trim(), shopId: String(shopId || shop_id).trim() } : {}),
    product_name: normalizedProductName,
    product_description: String(description || '').trim(),
    product_images: normalizeImages(images || imageUrls),
    product_status: status === 'inactive' ? 'inactive' : 'active',
    product_category_id: normalizedCategory,
    product_subcategory_id: normalizedSubcategory,
    productName: normalizedProductName,
    description: String(description || '').trim(),
    images: normalizeImages(images || imageUrls),
    status: status === 'inactive' ? 'inactive' : 'active',
    attributes: {
      ...sanitizedAttributes,
      ...(normalizedCategory ? { sellerType: normalizedCategory, category: normalizedCategory } : {}),
      ...(normalizedSubcategory ? { sellerSubType: normalizedSubcategory, subcategory: normalizedSubcategory } : {})
    }
  };
};

export const createProduct = async ({ token, payload }: { token: string; payload: any }) => {
  const result = await apiRequest('/api/products', {
    method: 'POST',
    token,
    body: payload
  });
  notifyBuyerRevalidation('products');
  return result;
};

export const createProductFromDynamicPayload = async ({ token, payload }: { token: string; payload: any }) => {
  return createProduct({
    token,
    payload: mapDynamicPayloadToProduct(payload)
  });
};

export const getProducts = async ({ token, searchParams = {} }: { token: string; searchParams?: Record<string, any> }) => {
  const params = new URLSearchParams();

  Object.entries(searchParams).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      params.set(key, String(value));
    }
  });

  const queryString = params.toString();
  const path = queryString ? `/api/products?${queryString}` : '/api/products';

  return apiRequest(path, {
    method: 'GET',
    token
  });
};

export const updateProduct = async ({ token, productId, payload }: { token: string; productId: string; payload: any }) => {
  const result = await apiRequest(`/api/products/${productId}`, {
    method: 'PUT',
    token,
    body: payload
  });
  notifyBuyerRevalidation('products');
  return result;
};

export const deleteProduct = async ({ token, productId }: { token: string; productId: string }) => {
  const result = await apiRequest(`/api/products/${productId}`, {
    method: 'DELETE',
    token
  });
  notifyBuyerRevalidation('products');
  return result;
};

export const changeProductStatus = async ({ token, productId, status }: { token: string; productId: string; status: string }) => {
  const result = await apiRequest(`/api/products/${productId}/status`, {
    method: 'PATCH',
    token,
    body: { status }
  });
  notifyBuyerRevalidation('products');
  return result;
};
