import { AppError } from '../../../shared/base/AppError.js';
import { dispatchSyncEvent } from '../../../shared/utils/eventDispatcher.js';
import {
  normalizeRequiredCategories,
  normalizeSubcategories,
  normalizeTaxonomyValues
} from '../../../shared/utils/taxonomyHelper.js';

const normalizeShopDoc = (shop) => {
  if (!shop) return null;
  const raw = typeof shop.toObject === 'function' ? shop.toObject() : { ...shop };
  const shop_id = raw.shop_id || '';
  const seller_id = raw.seller_id || '';
  const shop_name = raw.shop_name || '';
  const rawType = String(raw.shop_type || 'goods').trim().toLowerCase();
  const shop_type = ['services', 'service', 'service_seller', 'service_provider'].includes(rawType)
    ? 'services'
    : ['hybrid', 'hybrid_seller'].includes(rawType)
      ? 'hybrid_seller'
      : 'goods';
  const shop_status = raw.shop_status || 'active';
  const business_email = raw.business_email || '';
  const business_phone = raw.business_phone || '';
  const store_address = raw.store_address || {};
  const operating_hours = raw.operating_hours || {};
  const shop_description = raw.shop_description || '';
  const categories = normalizeRequiredCategories(raw.categories);
  const subcategories = normalizeSubcategories(raw.subcategories);
  const slugify = (text) =>
    String(text || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'shop';
  const shop_slug = raw.shop_slug || (shop_name && shop_id ? `${slugify(shop_name)}-${String(shop_id).slice(-6)}` : '');

  return {
    ...raw,
    shop_id,
    seller_id,
    shop_name,
    shop_slug,
    shop_type,
    shop_description,
    shop_status,
    business_email,
    business_phone,
    store_address,
    operating_hours,
    categories,
    subcategories
  };
};

export class ShopService {
  constructor({ accountRepository }) {
    this.accountRepository = accountRepository;
  }

  async getMyShop({ user_id, seller_id }) {
    const shop = await this.accountRepository.findShopByUserId(user_id, seller_id);
    if (!shop) {
      throw new AppError(404, 'Shop not found');
    }
    return { shop: normalizeShopDoc(shop) };
  }

  async updateMyShop({ user_id, seller_id, payload }) {
    const hasCategoriesField = Object.prototype.hasOwnProperty.call(payload, 'categories');
    const normalizedCategories = hasCategoriesField
      ? normalizeRequiredCategories(payload.categories)
      : undefined;

    const hasSubcategoriesField = Object.prototype.hasOwnProperty.call(payload, 'subcategories');
    const normalizedSubcategories = hasSubcategoriesField
      ? normalizeSubcategories(payload.subcategories)
      : undefined;

    const hasShopImagesField = Array.isArray(payload.shop_images);
    const imagesInput = payload.shop_images;
    const normalizedShopImages = hasShopImagesField && Array.isArray(imagesInput)
      ? normalizeTaxonomyValues(imagesInput).slice(0, 12)
      : undefined;

    const updatedShop = await this.accountRepository.updateSellerShop(user_id, seller_id, {
      ...payload,
      ...(hasCategoriesField ? { categories: normalizedCategories } : {}),
      ...(hasSubcategoriesField ? { subcategories: normalizedSubcategories } : {}),
      ...(hasShopImagesField ? { shop_images: normalizedShopImages } : {})
    });

    if (!updatedShop) {
      throw new AppError(404, 'Shop not found');
    }

    dispatchSyncEvent('ShopUpdated', updatedShop.shop_id);

    return {
      message: 'Shop/Space information updated successfully',
      shop: normalizeShopDoc(updatedShop)
    };
  }

  async updateMyShopStatus({ user_id, seller_id, status }) {
    const normalizedStatus = status === 'inactive' ? 'inactive' : 'active';
    const updatedShop = await this.accountRepository.updateSellerShopStatus(user_id, seller_id, normalizedStatus);

    if (!updatedShop) {
      throw new AppError(404, 'Shop not found');
    }

    dispatchSyncEvent('ShopUpdated', updatedShop.shop_id);

    return {
      message: `Shop status updated to ${normalizedStatus}`,
      shop: normalizeShopDoc(updatedShop)
    };
  }
}
