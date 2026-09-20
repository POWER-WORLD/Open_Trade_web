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
    shop_id,
    product_name,
    product_description,
    product_category_id,
    product_subcategory_id,
    product_images,
    product_status,
    product_price,
    product_stock_quantity,
    ...attributes
  } = payload;

  const normalizedCategory = String(product_category_id || 'general').trim();
  const normalizedSubcategory = String(product_subcategory_id || 'general').trim();
  const sanitizedAttributes = sanitizeAttributes(attributes);

  return {
    ...(String(shop_id || '').trim() ? { shop_id: String(shop_id).trim() } : {}),
    product_name: String(product_name || '').trim(),
    product_description: String(product_description || '').trim(),
    product_images: normalizeImages(product_images),
    product_status: product_status === 'inactive' ? 'inactive' : 'active',
    product_category_id: normalizedCategory,
    product_subcategory_id: normalizedSubcategory,
    ...(product_price !== undefined ? { product_price: Number(product_price) } : {}),
    ...(product_stock_quantity !== undefined ? { product_stock_quantity: Number(product_stock_quantity) } : {}),
    attributes: {
      ...sanitizedAttributes,
      ...(normalizedCategory ? { category: normalizedCategory } : {}),
      ...(normalizedSubcategory ? { subcategory: normalizedSubcategory } : {})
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

export const updateProduct = async ({ token, product_id, payload }: { token: string; product_id: string; payload: any }) => {
  const result = await apiRequest(`/api/products/${product_id}`, {
    method: 'PUT',
    token,
    body: payload
  });
  notifyBuyerRevalidation('products');
  return result;
};

export const deleteProduct = async ({ token, product_id }: { token: string; product_id: string }) => {
  const result = await apiRequest(`/api/products/${product_id}`, {
    method: 'DELETE',
    token
  });
  notifyBuyerRevalidation('products');
  return result;
};

export const changeProductStatus = async ({ token, product_id, product_status }: { token: string; product_id: string; product_status: string }) => {
  const result = await apiRequest(`/api/products/${product_id}/status`, {
    method: 'PATCH',
    token,
    body: { product_status }
  });
  notifyBuyerRevalidation('products');
  return result;
};
