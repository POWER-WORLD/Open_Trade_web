import { AppError } from '../../../shared/base/AppError.js';
import { dispatchSyncEvent } from '../../../shared/utils/eventDispatcher.js';

export class ShopService {
  constructor({ accountRepository, mappers }) {
    this.accountRepository = accountRepository;
    this.mappers = mappers;
  }

  async getMyShop({ userId, sellerId }) {
    const shop = await this.accountRepository.findShopByUserId(userId, sellerId);
    if (!shop) {
      throw new AppError(404, 'Shop not found');
    }
    return { shop: this.mappers.mapShopInfo(shop) };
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

    const hasShopImagesField = Array.isArray(payload.shopImages);
    const normalizedShopImages = hasShopImagesField
      ? [...new Set(payload.shopImages.map((item) => String(item || '').trim()).filter(Boolean))].slice(0, 12)
      : undefined;

    const updatedShop = await this.accountRepository.updateSellerShop(userId, sellerId, {
      ...payload,
      ...(hasCategoriesField ? { categories: normalizedCategories || [] } : {}),
      ...(hasSubcategoriesField ? { subcategories: normalizedSubcategories || [] } : {}),
      ...(hasShopImagesField ? { shopImages: normalizedShopImages } : {})
    });

    if (!updatedShop) {
      throw new AppError(404, 'Shop not found');
    }

    dispatchSyncEvent('ShopUpdated', updatedShop.shopId || updatedShop.shop_id);

    return {
      message: 'Shop/Space information updated successfully',
      shop: this.mappers.mapShopInfo(updatedShop)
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
      shop: this.mappers.mapShopInfo(updatedShop)
    };
  }
}
