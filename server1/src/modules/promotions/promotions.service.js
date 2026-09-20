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

    const {
      coupon_code,
      coupon_description = '',
      coupon_discount_type,
      coupon_discount_value,
      coupon_min_order_amount = 0,
      coupon_max_discount_amount = null,
      coupon_usage_limit = null,
      coupon_valid_from = null,
      coupon_valid_until = null,
      coupon_status = 'active'
    } = payload;

    if (!coupon_code || !coupon_discount_type || coupon_discount_value === undefined) {
      throw new AppError(400, 'coupon_code, coupon_discount_type, and coupon_discount_value are required');
    }

    const resolvedCode = coupon_code.trim().toUpperCase();

    // Check if code already exists for this shop
    const existing = await Coupon.findOne({
      shop_id: shopId,
      coupon_code: resolvedCode,
      is_deleted: { $ne: true }
    });
    if (existing) {
      throw new AppError(400, `Coupon code '${resolvedCode}' already exists for this shop`);
    }

    const coupon = await Coupon.create({
      coupon_id: createCouponId(),
      shop_id: shopId,
      coupon_code: resolvedCode,
      coupon_description,
      coupon_discount_type,
      coupon_discount_value,
      coupon_min_order_amount: coupon_min_order_amount || 0,
      coupon_max_discount_amount: coupon_max_discount_amount || null,
      coupon_usage_limit: coupon_usage_limit || null,
      coupon_valid_from: coupon_valid_from ? new Date(coupon_valid_from) : null,
      coupon_valid_until: coupon_valid_until ? new Date(coupon_valid_until) : null,
      coupon_status,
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
      query.coupon_status = filters.status;
    }

    if (filters.search) {
      const escaped = escapeRegex(filters.search);
      query.$or = [
        { coupon_code: { $regex: escaped, $options: 'i' } },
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

    const {
      coupon_code,
      coupon_description,
      coupon_discount_type,
      coupon_discount_value,
      coupon_min_order_amount,
      coupon_max_discount_amount,
      coupon_usage_limit,
      coupon_valid_from,
      coupon_valid_until,
      coupon_status
    } = payload;

    if (coupon_code !== undefined) {
      const uppercaseCode = coupon_code.trim().toUpperCase();
      if (uppercaseCode !== coupon.coupon_code) {
        // Ensure new code doesn't duplicate
        const existing = await Coupon.findOne({
          shop_id: shopId,
          coupon_code: uppercaseCode,
          is_deleted: { $ne: true }
        });
        if (existing) {
          throw new AppError(400, `Coupon code '${uppercaseCode}' already exists for this shop`);
        }
        coupon.coupon_code = uppercaseCode;
      }
    }

    if (coupon_description !== undefined) {
      coupon.coupon_description = coupon_description;
    }
    if (coupon_discount_type !== undefined) {
      coupon.coupon_discount_type = coupon_discount_type;
    }
    if (coupon_discount_value !== undefined) {
      coupon.coupon_discount_value = coupon_discount_value;
    }
    if (coupon_min_order_amount !== undefined) {
      coupon.coupon_min_order_amount = coupon_min_order_amount;
    }
    if (coupon_max_discount_amount !== undefined) {
      coupon.coupon_max_discount_amount = coupon_max_discount_amount;
    }
    if (coupon_usage_limit !== undefined) {
      coupon.coupon_usage_limit = coupon_usage_limit;
    }
    if (coupon_valid_from !== undefined) {
      coupon.coupon_valid_from = coupon_valid_from ? new Date(coupon_valid_from) : null;
    }
    if (coupon_valid_until !== undefined) {
      coupon.coupon_valid_until = coupon_valid_until ? new Date(coupon_valid_until) : null;
    }
    if (coupon_status !== undefined) {
      coupon.coupon_status = coupon_status;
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

    coupon.coupon_status = status;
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

    const {
      offer_title,
      offer_description = '',
      offer_discount_type,
      offer_discount_value,
      applicableTo = 'all',
      targetIds = [],
      offer_valid_from = null,
      offer_valid_until = null,
      offer_status = 'active'
    } = payload;

    if (!offer_title || !offer_discount_type || offer_discount_value === undefined) {
      throw new AppError(400, 'offer_title, offer_discount_type, and offer_discount_value are required');
    }

    const offer = await Offer.create({
      offer_id: createOfferId(),
      shop_id: shopId,
      offer_title,
      offer_description,
      offer_discount_type,
      offer_discount_value,
      applicableTo,
      targetIds: Array.isArray(targetIds) ? targetIds : [],
      offer_valid_from: offer_valid_from ? new Date(offer_valid_from) : null,
      offer_valid_until: offer_valid_until ? new Date(offer_valid_until) : null,
      offer_status,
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
      query.offer_status = filters.status;
    }

    if (filters.search) {
      const escaped = escapeRegex(filters.search);
      query.$or = [
        { offer_title: { $regex: escaped, $options: 'i' } },
        { offer_description: { $regex: escaped, $options: 'i' } }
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

    const {
      offer_title,
      offer_description,
      offer_discount_type,
      offer_discount_value,
      applicableTo,
      targetIds,
      offer_valid_from,
      offer_valid_until,
      offer_status
    } = payload;

    if (offer_title !== undefined) {
      offer.offer_title = offer_title;
    }
    if (offer_description !== undefined) {
      offer.offer_description = offer_description;
    }
    if (offer_discount_type !== undefined) {
      offer.offer_discount_type = offer_discount_type;
    }
    if (offer_discount_value !== undefined) {
      offer.offer_discount_value = offer_discount_value;
    }
    if (applicableTo !== undefined) offer.applicableTo = applicableTo;
    if (targetIds !== undefined) offer.targetIds = Array.isArray(targetIds) ? targetIds : [];
    if (offer_valid_from !== undefined) {
      offer.offer_valid_from = offer_valid_from ? new Date(offer_valid_from) : null;
    }
    if (offer_valid_until !== undefined) {
      offer.offer_valid_until = offer_valid_until ? new Date(offer_valid_until) : null;
    }
    if (offer_status !== undefined) {
      offer.offer_status = offer_status;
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

    offer.offer_status = status;
    offer.updated_by = sellerId || '';
    await offer.save();

    return {
      message: 'Offer status updated successfully',
      offer
    };
  }
}
