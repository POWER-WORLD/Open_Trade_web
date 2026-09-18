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

    const resolvedCode = (payload.coupon_code || payload.code || '').trim().toUpperCase();
    const resolvedDescription = payload.coupon_description ?? payload.description ?? '';
    const resolvedDiscountType = payload.coupon_discount_type || payload.discountType;
    const resolvedDiscountValue = payload.coupon_discount_value !== undefined ? payload.coupon_discount_value : payload.discountValue;
    const resolvedMinOrder = payload.coupon_min_order_amount !== undefined ? payload.coupon_min_order_amount : payload.minOrderAmount;
    const resolvedMaxDiscount = payload.coupon_max_discount_amount !== undefined ? payload.coupon_max_discount_amount : payload.maxDiscountAmount;
    const resolvedUsageLimit = payload.coupon_usage_limit !== undefined ? payload.coupon_usage_limit : payload.usageLimit;
    const resolvedValidFrom = payload.coupon_valid_from !== undefined ? payload.coupon_valid_from : payload.validFrom;
    const resolvedValidUntil = payload.coupon_valid_until !== undefined ? payload.coupon_valid_until : payload.validUntil;
    const resolvedStatus = payload.coupon_status || payload.status || 'active';

    if (!resolvedCode || !resolvedDiscountType || resolvedDiscountValue === undefined) {
      throw new AppError(400, 'coupon_code, coupon_discount_type, and coupon_discount_value are required');
    }

    // Check if code already exists for this shop
    const existing = await Coupon.findOne({
      shop_id: shopId,
      $or: [{ code: resolvedCode }, { coupon_code: resolvedCode }],
      is_deleted: { $ne: true }
    });
    if (existing) {
      throw new AppError(400, `Coupon code '${resolvedCode}' already exists for this shop`);
    }

    const coupon = await Coupon.create({
      coupon_id: createCouponId(),
      shop_id: shopId,
      coupon_code: resolvedCode,
      code: resolvedCode,
      coupon_description: resolvedDescription,
      description: resolvedDescription,
      coupon_discount_type: resolvedDiscountType,
      discountType: resolvedDiscountType,
      coupon_discount_value: resolvedDiscountValue,
      discountValue: resolvedDiscountValue,
      coupon_min_order_amount: resolvedMinOrder || 0,
      minOrderAmount: resolvedMinOrder || 0,
      coupon_max_discount_amount: resolvedMaxDiscount || null,
      maxDiscountAmount: resolvedMaxDiscount || null,
      coupon_usage_limit: resolvedUsageLimit || null,
      usageLimit: resolvedUsageLimit || null,
      coupon_valid_from: resolvedValidFrom ? new Date(resolvedValidFrom) : null,
      validFrom: resolvedValidFrom ? new Date(resolvedValidFrom) : null,
      coupon_valid_until: resolvedValidUntil ? new Date(resolvedValidUntil) : null,
      validUntil: resolvedValidUntil ? new Date(resolvedValidUntil) : null,
      coupon_status: resolvedStatus,
      status: resolvedStatus,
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
      query.$or = [{ status: filters.status }, { coupon_status: filters.status }];
    }

    if (filters.search) {
      const escaped = escapeRegex(filters.search);
      query.$or = [
        { code: { $regex: escaped, $options: 'i' } },
        { coupon_code: { $regex: escaped, $options: 'i' } },
        { description: { $regex: escaped, $options: 'i' } },
        { coupon_description: { $regex: escaped, $options: 'i' } }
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

    const resolvedCode = payload.coupon_code !== undefined ? payload.coupon_code : payload.code;
    const resolvedDescription = payload.coupon_description !== undefined ? payload.coupon_description : payload.description;
    const resolvedDiscountType = payload.coupon_discount_type !== undefined ? payload.coupon_discount_type : payload.discountType;
    const resolvedDiscountValue = payload.coupon_discount_value !== undefined ? payload.coupon_discount_value : payload.discountValue;
    const resolvedMinOrder = payload.coupon_min_order_amount !== undefined ? payload.coupon_min_order_amount : payload.minOrderAmount;
    const resolvedMaxDiscount = payload.coupon_max_discount_amount !== undefined ? payload.coupon_max_discount_amount : payload.maxDiscountAmount;
    const resolvedUsageLimit = payload.coupon_usage_limit !== undefined ? payload.coupon_usage_limit : payload.usageLimit;
    const resolvedValidFrom = payload.coupon_valid_from !== undefined ? payload.coupon_valid_from : payload.validFrom;
    const resolvedValidUntil = payload.coupon_valid_until !== undefined ? payload.coupon_valid_until : payload.validUntil;
    const resolvedStatus = payload.coupon_status !== undefined ? payload.coupon_status : payload.status;

    if (resolvedCode !== undefined) {
      const uppercaseCode = resolvedCode.trim().toUpperCase();
      if (uppercaseCode !== coupon.code && uppercaseCode !== coupon.coupon_code) {
        // Ensure new code doesn't duplicate
        const existing = await Coupon.findOne({
          shop_id: shopId,
          $or: [{ code: uppercaseCode }, { coupon_code: uppercaseCode }],
          is_deleted: { $ne: true }
        });
        if (existing) {
          throw new AppError(400, `Coupon code '${uppercaseCode}' already exists for this shop`);
        }
        coupon.code = uppercaseCode;
        coupon.coupon_code = uppercaseCode;
      }
    }

    if (resolvedDescription !== undefined) {
      coupon.description = resolvedDescription;
      coupon.coupon_description = resolvedDescription;
    }
    if (resolvedDiscountType !== undefined) {
      coupon.discountType = resolvedDiscountType;
      coupon.coupon_discount_type = resolvedDiscountType;
    }
    if (resolvedDiscountValue !== undefined) {
      coupon.discountValue = resolvedDiscountValue;
      coupon.coupon_discount_value = resolvedDiscountValue;
    }
    if (resolvedMinOrder !== undefined) {
      coupon.minOrderAmount = resolvedMinOrder;
      coupon.coupon_min_order_amount = resolvedMinOrder;
    }
    if (resolvedMaxDiscount !== undefined) {
      coupon.maxDiscountAmount = resolvedMaxDiscount;
      coupon.coupon_max_discount_amount = resolvedMaxDiscount;
    }
    if (resolvedUsageLimit !== undefined) {
      coupon.usageLimit = resolvedUsageLimit;
      coupon.coupon_usage_limit = resolvedUsageLimit;
    }
    if (resolvedValidFrom !== undefined) {
      const parsed = resolvedValidFrom ? new Date(resolvedValidFrom) : null;
      coupon.validFrom = parsed;
      coupon.coupon_valid_from = parsed;
    }
    if (resolvedValidUntil !== undefined) {
      const parsed = resolvedValidUntil ? new Date(resolvedValidUntil) : null;
      coupon.validUntil = parsed;
      coupon.coupon_valid_until = parsed;
    }
    if (resolvedStatus !== undefined) {
      coupon.status = resolvedStatus;
      coupon.coupon_status = resolvedStatus;
    }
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
  // OFFERS / FLASH SALES MANAGEMENT
  // ==========================================
  async addOffer({ sellerId, shopId, payload }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const title = payload.offer_title || payload.title;
    const description = payload.offer_description !== undefined ? payload.offer_description : (payload.description || '');
    const discountType = payload.offer_discount_type || payload.discountType;
    const discountValue = payload.offer_discount_value !== undefined ? payload.offer_discount_value : payload.discountValue;
    const applicableTo = payload.applicableTo || 'all';
    const targetIds = Array.isArray(payload.targetIds) ? payload.targetIds : [];
    const validFrom = payload.offer_valid_from !== undefined ? payload.offer_valid_from : payload.validFrom;
    const validUntil = payload.offer_valid_until !== undefined ? payload.offer_valid_until : payload.validUntil;
    const status = payload.offer_status || payload.status || 'active';

    if (!title || !discountType || discountValue === undefined) {
      throw new AppError(400, 'title, discountType, and discountValue are required');
    }

    const offer = await Offer.create({
      offer_id: createOfferId(),
      shop_id: shopId,
      title,
      offer_title: title,
      description,
      offer_description: description,
      discountType,
      offer_discount_type: discountType,
      discountValue,
      offer_discount_value: discountValue,
      applicableTo,
      targetIds,
      validFrom: validFrom ? new Date(validFrom) : null,
      offer_valid_from: validFrom ? new Date(validFrom) : null,
      validUntil: validUntil ? new Date(validUntil) : null,
      offer_valid_until: validUntil ? new Date(validUntil) : null,
      status,
      offer_status: status,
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
      query.$or = [{ status: filters.status }, { offer_status: filters.status }];
    }

    if (filters.search) {
      const escaped = escapeRegex(filters.search);
      query.$or = [
        { title: { $regex: escaped, $options: 'i' } },
        { offer_title: { $regex: escaped, $options: 'i' } },
        { description: { $regex: escaped, $options: 'i' } },
        { offer_description: { $regex: escaped, $options: 'i' } }
      ];
    }

    const offers = await Offer.find(query).sort({ createdAt: -1 }).lean().exec();

    const normalizedOffers = offers.map(offer => ({
      ...offer,
      offer_title: offer.offer_title || offer.title,
      offer_description: offer.offer_description !== undefined ? offer.offer_description : offer.description,
      offer_discount_type: offer.offer_discount_type || offer.discountType,
      offer_discount_value: offer.offer_discount_value !== undefined ? offer.offer_discount_value : offer.discountValue,
      offer_valid_from: offer.offer_valid_from || offer.validFrom,
      offer_valid_until: offer.offer_valid_until || offer.validUntil,
      offer_status: offer.offer_status || offer.status
    }));

    return {
      offers: normalizedOffers,
      total: normalizedOffers.length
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

    const title = payload.offer_title !== undefined ? payload.offer_title : payload.title;
    const description = payload.offer_description !== undefined ? payload.offer_description : payload.description;
    const discountType = payload.offer_discount_type !== undefined ? payload.offer_discount_type : payload.discountType;
    const discountValue = payload.offer_discount_value !== undefined ? payload.offer_discount_value : payload.discountValue;
    const validFrom = payload.offer_valid_from !== undefined ? payload.offer_valid_from : payload.validFrom;
    const validUntil = payload.offer_valid_until !== undefined ? payload.offer_valid_until : payload.validUntil;
    const status = payload.offer_status !== undefined ? payload.offer_status : payload.status;

    if (title !== undefined) {
      offer.title = title;
      offer.offer_title = title;
    }
    if (description !== undefined) {
      offer.description = description;
      offer.offer_description = description;
    }
    if (discountType !== undefined) {
      offer.discountType = discountType;
      offer.offer_discount_type = discountType;
    }
    if (discountValue !== undefined) {
      offer.discountValue = discountValue;
      offer.offer_discount_value = discountValue;
    }
    if (payload.applicableTo !== undefined) offer.applicableTo = payload.applicableTo;
    if (payload.targetIds !== undefined) offer.targetIds = Array.isArray(payload.targetIds) ? payload.targetIds : [];
    if (validFrom !== undefined) {
      const parsed = validFrom ? new Date(validFrom) : null;
      offer.validFrom = parsed;
      offer.offer_valid_from = parsed;
    }
    if (validUntil !== undefined) {
      const parsed = validUntil ? new Date(validUntil) : null;
      offer.validUntil = parsed;
      offer.offer_valid_until = parsed;
    }
    if (status !== undefined) {
      offer.status = status;
      offer.offer_status = status;
    }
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
    offer.offer_status = status;
    offer.updated_by = sellerId || '';
    await offer.save();

    return {
      message: 'Offer status updated successfully',
      offer
    };
  }
}
