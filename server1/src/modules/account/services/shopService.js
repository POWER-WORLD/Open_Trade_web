import { AppError } from '../../../shared/base/AppError.js';
import { dispatchSyncEvent } from '../../../shared/utils/eventDispatcher.js';
import {
  normalizeRequiredCategories,
  normalizeSubcategories,
  normalizeTaxonomyValues
} from '../../../shared/utils/taxonomyHelper.js';
import {
  normalizeCustomerSupportNumbers,
  normalizeSocialLinks
} from '../repositories/accountRepository.js';

const toIsoStringOrNull = (value) => {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
};

const normalizeShopDoc = (shop, fallbackJoinedDate = null) => {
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
  const alternate_business_phone = raw.alternate_business_phone || '';
  const customer_support_numbers = normalizeCustomerSupportNumbers(
    raw.customer_support_numbers,
    raw.customer_support_number
  );
  const customer_support_number = customer_support_numbers[0]?.number || raw.customer_support_number || '';
  const business_social_links = normalizeSocialLinks(raw.business_social_links, 8);
  const store_address = raw.store_address || {};
  const operating_hours = raw.operating_hours || {};
  const shop_description = raw.shop_description || '';
  const shop_logo_url = raw.shop_logo_url || null;
  const shop_banner_url = raw.shop_banner_url || null;
  const shop_images = Array.isArray(raw.shop_images) ? raw.shop_images.filter(Boolean) : [];
  const categories = normalizeRequiredCategories(raw.categories);
  const subcategories = normalizeSubcategories(raw.subcategories);
  const slugify = (text) =>
    String(text || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'shop';
  const shop_slug = raw.shop_slug || (shop_name && shop_id ? `${slugify(shop_name)}-${String(shop_id).slice(-6)}` : '');
  const resolvedCreatedAt = toIsoStringOrNull(raw.createdAt || raw.created_at);
  const platform_joined_date =
    toIsoStringOrNull(raw.platform_joined_date) ||
    resolvedCreatedAt ||
    toIsoStringOrNull(fallbackJoinedDate);

  return {
    ...raw,
    shop_id,
    seller_id,
    shop_name,
    shop_slug,
    shop_type,
    shop_description,
    shop_status,
    shop_logo_url,
    shop_banner_url,
    shop_images,
    business_email,
    business_phone,
    alternate_business_phone,
    customer_support_number,
    customer_support_numbers,
    business_social_links,
    store_address,
    operating_hours,
    categories,
    subcategories,
    ...(resolvedCreatedAt ? { createdAt: resolvedCreatedAt } : {}),
    platform_joined_date
  };
};

export class ShopService {
  constructor({ accountRepository }) {
    this.accountRepository = accountRepository;
  }

  async resolveFallbackJoinedDate({ shop, user_id, seller_id }) {
    if (shop?.platform_joined_date || shop?.createdAt || shop?.created_at) {
      return null;
    }
    if (typeof this.accountRepository?.findUserByOwner !== 'function') {
      return null;
    }
    try {
      const user = await this.accountRepository.findUserByOwner(user_id, seller_id);
      return user?.created_at || user?.seller_created_at || null;
    } catch {
      return null;
    }
  }

  async getMyShop({ user_id, seller_id }) {
    const shop = await this.accountRepository.findShopByUserId(user_id, seller_id);
    if (!shop) {
      throw new AppError(404, 'Shop not found');
    }
    const fallbackJoinedDate = await this.resolveFallbackJoinedDate({ shop, user_id, seller_id });
    return { shop: normalizeShopDoc(shop, fallbackJoinedDate) };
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
    const fallbackJoinedDate = await this.resolveFallbackJoinedDate({ shop: updatedShop, user_id, seller_id });

    return {
      message: 'Shop/Space information updated successfully',
      shop: normalizeShopDoc(updatedShop, fallbackJoinedDate)
    };
  }

  async updateMyShopStatus({ user_id, seller_id, status }) {
    const normalizedStatus = status === 'inactive' ? 'inactive' : 'active';
    const updatedShop = await this.accountRepository.updateSellerShopStatus(user_id, seller_id, normalizedStatus);

    if (!updatedShop) {
      throw new AppError(404, 'Shop not found');
    }

    dispatchSyncEvent('ShopUpdated', updatedShop.shop_id);
    const fallbackJoinedDate = await this.resolveFallbackJoinedDate({ shop: updatedShop, user_id, seller_id });

    return {
      message: `Shop status updated to ${normalizedStatus}`,
      shop: normalizeShopDoc(updatedShop, fallbackJoinedDate)
    };
  }
}
