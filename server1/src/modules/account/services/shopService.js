import { AppError } from '../../../shared/base/AppError.js';
import { dispatchSyncEvent } from '../../../shared/utils/eventDispatcher.js';

const normalizeShopDoc = (shop) => {
  if (!shop) return null;
  const raw = typeof shop.toObject === 'function' ? shop.toObject() : { ...shop };
  const shopId = raw.shop_id || raw.shopId || '';
  const sellerId = raw.seller_id || raw.sellerId || '';
  const shopName = raw.shop_name || raw.spaceName || raw.space_name || '';
  const rawType = String(raw.shop_type || raw.space_type || raw.spaceType || 'goods').trim().toLowerCase();
  const shopType = ['services', 'service', 'service_seller', 'service_provider'].includes(rawType)
    ? 'services'
    : ['hybrid', 'hybrid_seller'].includes(rawType)
      ? 'hybrid_seller'
      : 'goods';
  const shopStatus = raw.shop_status || raw.status || 'active';
  const businessEmail = raw.business_email || raw.businessEmail || raw.shop_email || '';
  const businessPhone = raw.business_phone || raw.businessPhone || raw.shop_phone_number || '';
  const storeAddress = raw.store_address || raw.storeAddress || {};
  const operatingHours = raw.operating_hours || raw.operatingHours || raw.shop_operating_hours || {};
  const shopDescription = raw.shop_description || raw.spaceDescription || '';

  return {
    ...raw,
    shop_id: shopId,
    shopId,
    seller_id: sellerId,
    sellerId,
    shop_name: shopName,
    shopName,
    spaceName: shopName,
    space_name: shopName,
    shop_type: shopType,
    shopType: shopType,
    space_type: shopType,
    spaceType: shopType,
    shop_description: shopDescription,
    spaceDescription: shopDescription,
    shop_status: shopStatus,
    status: shopStatus,
    business_email: businessEmail,
    businessEmail,
    business_phone: businessPhone,
    businessPhone,
    store_address: storeAddress,
    storeAddress,
    operating_hours: operatingHours,
    operatingHours
  };
};

export class ShopService {
  constructor({ accountRepository }) {
    this.accountRepository = accountRepository;
  }

  async getMyShop({ userId, sellerId }) {
    const shop = await this.accountRepository.findShopByUserId(userId, sellerId);
    if (!shop) {
      throw new AppError(404, 'Shop not found');
    }
    return { shop: normalizeShopDoc(shop) };
  }

  async updateMyShop({ userId, sellerId, payload }) {
    const hasCategoriesField = Object.prototype.hasOwnProperty.call(payload, 'categories');
    const categoriesInput = payload.categories;
    const normalizedCategories = Array.isArray(categoriesInput)
      ? categoriesInput.map((item) => String(item).trim()).filter(Boolean)
      : typeof categoriesInput === 'string'
        ? categoriesInput
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean)
        : undefined;

    const hasSubcategoriesField = Object.prototype.hasOwnProperty.call(payload, 'subcategories');
    const subcategoriesInput = payload.subcategories;
    const normalizedSubcategories = Array.isArray(subcategoriesInput)
      ? subcategoriesInput.map((item) => String(item).trim()).filter(Boolean)
      : typeof subcategoriesInput === 'string'
        ? subcategoriesInput
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean)
        : undefined;

    const hasShopImagesField = Array.isArray(payload.shop_images);
    const imagesInput = payload.shop_images;
    const normalizedShopImages = hasShopImagesField && Array.isArray(imagesInput)
      ? [...new Set(imagesInput.map((item) => String(item || '').trim()).filter(Boolean))].slice(0, 12)
      : undefined;

    const updatedShop = await this.accountRepository.updateSellerShop(userId, sellerId, {
      ...payload,
      ...(hasCategoriesField ? { categories: normalizedCategories || [] } : {}),
      ...(hasSubcategoriesField ? { subcategories: normalizedSubcategories || [] } : {}),
      ...(hasShopImagesField ? { shop_images: normalizedShopImages } : {})
    });

    if (!updatedShop) {
      throw new AppError(404, 'Shop not found');
    }

    dispatchSyncEvent('ShopUpdated', updatedShop.shop_id || updatedShop.shopId);

    return {
      message: 'Shop/Space information updated successfully',
      shop: normalizeShopDoc(updatedShop)
    };
  }

  async updateMyShopStatus({ userId, sellerId, status }) {
    const normalizedStatus = status === 'inactive' ? 'inactive' : 'active';
    const updatedShop = await this.accountRepository.updateSellerShopStatus(userId, sellerId, normalizedStatus);

    if (!updatedShop) {
      throw new AppError(404, 'Shop not found');
    }

    dispatchSyncEvent('ShopUpdated', updatedShop.shopId || updatedShop.shop_id);

    return {
      message: `Shop status updated to ${normalizedStatus}`,
      shop: normalizeShopDoc(updatedShop)
    };
  }
}
