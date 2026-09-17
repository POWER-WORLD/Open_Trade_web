import { AppError } from '../../../shared/base/AppError.js';
import { dispatchSyncEvent } from '../../../shared/utils/eventDispatcher.js';

export class ShopService {
  constructor({ accountRepository }) {
    this.accountRepository = accountRepository;
  }

  async getMyShop({ userId, sellerId }) {
    const shop = await this.accountRepository.findShopByUserId(userId, sellerId);
    if (!shop) {
      throw new AppError(404, 'Shop not found');
    }
    return { shop };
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

    const hasShopImagesField = Array.isArray(payload.shop_images) || Array.isArray(payload.shopImages);
    const imagesInput = payload.shop_images || payload.shopImages;
    const normalizedShopImages = hasShopImagesField && Array.isArray(imagesInput)
      ? [...new Set(imagesInput.map((item) => String(item || '').trim()).filter(Boolean))].slice(0, 12)
      : undefined;

    const updatedShop = await this.accountRepository.updateSellerShop(userId, sellerId, {
      ...payload,
      ...(hasCategoriesField ? { categories: normalizedCategories || [] } : {}),
      ...(hasSubcategoriesField ? { subcategories: normalizedSubcategories || [] } : {}),
      ...(hasShopImagesField ? { shop_images: normalizedShopImages, shopImages: normalizedShopImages } : {})
    });

    if (!updatedShop) {
      throw new AppError(404, 'Shop not found');
    }

    dispatchSyncEvent('ShopUpdated', updatedShop.shop_id || updatedShop.shopId);

    return {
      message: 'Shop/Space information updated successfully',
      shop: updatedShop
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
      shop: updatedShop
    };
  }
}
