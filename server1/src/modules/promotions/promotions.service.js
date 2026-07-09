import { Coupon } from '../../models/mongo/coupon.model.js';
import { Offer } from '../../models/mongo/offer.model.js';
import { AppError } from '../../shared/base/AppError.js';
import { createCouponId, createOfferId } from '../../shared/utils/idGenerator.js';
import { escapeRegex } from '../../shared/utils/regexHelper.js';

export class PromotionsService {
  // ==========================================
  // COUPONS CRUD
  // ==========================================
  async addCoupon({ sellerId, shopId, payload }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const { code, description, discountType, discountValue, minOrderAmount, maxDiscountAmount, usageLimit, validFrom, validUntil, status } = payload;

    if (!code || !discountType || discountValue === undefined) {
      throw new AppError(400, 'code, discountType, and discountValue are required');
    }

    // Check if code already exists for this shop
    const uppercaseCode = code.trim().toUpperCase();
    const existing = await Coupon.findOne({ shop_id: shopId, code: uppercaseCode, is_deleted: { $ne: true } });
    if (existing) {
      throw new AppError(400, `Coupon code '${uppercaseCode}' already exists for this shop`);
    }

    const coupon = await Coupon.create({
      coupon_id: createCouponId(),
      shop_id: shopId,
      code: uppercaseCode,
      description: description || '',
      discountType,
      discountValue,
      minOrderAmount: minOrderAmount || 0,
      maxDiscountAmount: maxDiscountAmount || null,
      usageLimit: usageLimit || null,
      validFrom: validFrom ? new Date(validFrom) : null,
      validUntil: validUntil ? new Date(validUntil) : null,
      status: status || 'active',
      created_by: sellerId || ''
    });

    return {
      message: 'Coupon created successfully',
      coupon
    };
  }

  async getCoupons({ shopId, filters = {} }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const query = { shop_id: shopId, is_deleted: { $ne: true } };

    if (filters.status) {
      query.status = filters.status;
    }

    if (filters.search) {
      const escaped = escapeRegex(filters.search);
      query.$or = [
        { code: { $regex: escaped, $options: 'i' } },
        { description: { $regex: escaped, $options: 'i' } }
      ];
    }

    const coupons = await Coupon.find(query).sort({ createdAt: -1 }).lean().exec();

    return {
      coupons,
      total: coupons.length
    };
  }

  async updateCoupon({ shopId, couponId, payload, sellerId }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const coupon = await Coupon.findOne({ coupon_id: couponId, shop_id: shopId, is_deleted: { $ne: true } });
    if (!coupon) {
      throw new AppError(404, 'Coupon not found');
    }

    const { code, description, discountType, discountValue, minOrderAmount, maxDiscountAmount, usageLimit, validFrom, validUntil, status } = payload;

    if (code !== undefined) {
      const uppercaseCode = code.trim().toUpperCase();
      if (uppercaseCode !== coupon.code) {
        // Ensure new code doesn't duplicate
        const existing = await Coupon.findOne({ shop_id: shopId, code: uppercaseCode, is_deleted: { $ne: true } });
        if (existing) {
          throw new AppError(400, `Coupon code '${uppercaseCode}' already exists for this shop`);
        }
        coupon.code = uppercaseCode;
      }
    }

    if (description !== undefined) coupon.description = description;
    if (discountType !== undefined) coupon.discountType = discountType;
    if (discountValue !== undefined) coupon.discountValue = discountValue;
    if (minOrderAmount !== undefined) coupon.minOrderAmount = minOrderAmount;
    if (maxDiscountAmount !== undefined) coupon.maxDiscountAmount = maxDiscountAmount;
    if (usageLimit !== undefined) coupon.usageLimit = usageLimit;
    if (validFrom !== undefined) coupon.validFrom = validFrom ? new Date(validFrom) : null;
    if (validUntil !== undefined) coupon.validUntil = validUntil ? new Date(validUntil) : null;
    if (status !== undefined) coupon.status = status;
    coupon.updated_by = sellerId || '';

    await coupon.save();

    return {
      message: 'Coupon updated successfully',
      coupon
    };
  }

  async deleteCoupon({ shopId, couponId, sellerId }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const coupon = await Coupon.findOne({ coupon_id: couponId, shop_id: shopId, is_deleted: { $ne: true } });
    if (!coupon) {
      throw new AppError(404, 'Coupon not found');
    }

    coupon.is_deleted = true;
    coupon.deleted_at = new Date();
    coupon.updated_by = sellerId || '';
    await coupon.save();

    return {
      message: 'Coupon deleted successfully'
    };
  }

  async changeCouponStatus({ shopId, couponId, status, sellerId }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const coupon = await Coupon.findOne({ coupon_id: couponId, shop_id: shopId, is_deleted: { $ne: true } });
    if (!coupon) {
      throw new AppError(404, 'Coupon not found');
    }

    coupon.status = status;
    coupon.updated_by = sellerId || '';
    await coupon.save();

    return {
      message: 'Coupon status updated successfully',
      coupon
    };
  }

  // ==========================================
  // OFFERS CRUD
  // ==========================================
  async addOffer({ sellerId, shopId, payload }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const { title, description, discountType, discountValue, applicableTo, targetIds, validFrom, validUntil, status } = payload;

    if (!title || !discountType || discountValue === undefined) {
      throw new AppError(400, 'title, discountType, and discountValue are required');
    }

    const offer = await Offer.create({
      offer_id: createOfferId(),
      shop_id: shopId,
      title,
      description: description || '',
      discountType,
      discountValue,
      applicableTo: applicableTo || 'all',
      targetIds: Array.isArray(targetIds) ? targetIds : [],
      validFrom: validFrom ? new Date(validFrom) : null,
      validUntil: validUntil ? new Date(validUntil) : null,
      status: status || 'active',
      created_by: sellerId || ''
    });

    return {
      message: 'Offer created successfully',
      offer
    };
  }

  async getOffers({ shopId, filters = {} }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const query = { shop_id: shopId, is_deleted: { $ne: true } };

    if (filters.status) {
      query.status = filters.status;
    }

    if (filters.search) {
      const escaped = escapeRegex(filters.search);
      query.$or = [
        { title: { $regex: escaped, $options: 'i' } },
        { description: { $regex: escaped, $options: 'i' } }
      ];
    }

    const offers = await Offer.find(query).sort({ createdAt: -1 }).lean().exec();

    return {
      offers,
      total: offers.length
    };
  }

  async updateOffer({ shopId, offerId, payload, sellerId }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const offer = await Offer.findOne({ offer_id: offerId, shop_id: shopId, is_deleted: { $ne: true } });
    if (!offer) {
      throw new AppError(404, 'Offer not found');
    }

    const { title, description, discountType, discountValue, applicableTo, targetIds, validFrom, validUntil, status } = payload;

    if (title !== undefined) offer.title = title;
    if (description !== undefined) offer.description = description;
    if (discountType !== undefined) offer.discountType = discountType;
    if (discountValue !== undefined) offer.discountValue = discountValue;
    if (applicableTo !== undefined) offer.applicableTo = applicableTo;
    if (targetIds !== undefined) offer.targetIds = Array.isArray(targetIds) ? targetIds : [];
    if (validFrom !== undefined) offer.validFrom = validFrom ? new Date(validFrom) : null;
    if (validUntil !== undefined) offer.validUntil = validUntil ? new Date(validUntil) : null;
    if (status !== undefined) offer.status = status;
    offer.updated_by = sellerId || '';

    await offer.save();

    return {
      message: 'Offer updated successfully',
      offer
    };
  }

  async deleteOffer({ shopId, offerId, sellerId }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const offer = await Offer.findOne({ offer_id: offerId, shop_id: shopId, is_deleted: { $ne: true } });
    if (!offer) {
      throw new AppError(404, 'Offer not found');
    }

    offer.is_deleted = true;
    offer.deleted_at = new Date();
    offer.updated_by = sellerId || '';
    await offer.save();

    return {
      message: 'Offer deleted successfully'
    };
  }

  async changeOfferStatus({ shopId, offerId, status, sellerId }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const offer = await Offer.findOne({ offer_id: offerId, shop_id: shopId, is_deleted: { $ne: true } });
    if (!offer) {
      throw new AppError(404, 'Offer not found');
    }

    offer.status = status;
    offer.updated_by = sellerId || '';
    await offer.save();

    return {
      message: 'Offer status updated successfully',
      offer
    };
  }
}
