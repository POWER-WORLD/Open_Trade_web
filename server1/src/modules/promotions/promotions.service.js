import crypto from 'node:crypto';
import { Coupon } from '../../models/mongo/coupon.model.js';
import { Offer } from '../../models/mongo/offer.model.js';
import { AppError } from '../../shared/base/AppError.js';
import { createCouponId, createOfferId } from '../../shared/utils/idGenerator.js';
import { escapeRegex } from '../../shared/utils/regexHelper.js';
import { buildPaginationMeta, parsePaginationParams } from '../../utils/apiHelpers.js';
import { delByPrefix, withCache } from '../../utils/cacheService.js';

export class PromotionsService {
  // ==========================================
  // COUPONS CRUD
  // ==========================================
  async addCoupon({ seller_id, shop_id, payload }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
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

    const existing = await Coupon.findOne({
      shop_id,
      coupon_code: resolvedCode,
      is_deleted: { $ne: true }
    })
      .select('_id')
      .lean();
    if (existing) {
      throw new AppError(400, `Coupon code '${resolvedCode}' already exists for this shop`);
    }

    const coupon = await Coupon.create({
      coupon_id: createCouponId(),
      shop_id,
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
      created_by: seller_id || ''
    });

    await delByPrefix(`seller1:v1:promotions:coupons:${shop_id}:`);

    return {
      message: 'Coupon created successfully',
      coupon
    };
  }

  async getCoupons({ shop_id, filters = {} }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }

    const pagination = parsePaginationParams(filters, { defaultLimit: 20, maxLimit: 100 });
    const filterHash = crypto
      .createHash('sha1')
      .update(JSON.stringify({
        status: filters.status || '',
        search: filters.search || '',
        page: pagination.enabled ? pagination.page : 0,
        limit: pagination.enabled ? pagination.limit : 0
      }))
      .digest('hex')
      .slice(0, 12);

    const fetcher = async () => {
      const query = { shop_id, is_deleted: { $ne: true } };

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

      let dbQuery = Coupon.find(query).sort({ createdAt: -1 });
      if (pagination.enabled) {
        dbQuery = dbQuery.skip(pagination.skip).limit(pagination.limit);
      }

      const [coupons, total] = await Promise.all([
        dbQuery.lean().exec(),
        pagination.enabled ? Coupon.countDocuments(query) : Promise.resolve(null)
      ]);

      if (pagination.enabled) {
        return {
          coupons,
          total,
          pagination: buildPaginationMeta({ page: pagination.page, limit: pagination.limit, total })
        };
      }

      return {
        coupons,
        total: coupons.length
      };
    };

    if (filters.search) {
      return fetcher();
    }

    return withCache(`seller1:v1:promotions:coupons:${shop_id}:h:${filterHash}`, 30, fetcher);
  }

  async updateCoupon({ shop_id, coupon_id, payload, seller_id }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }

    const coupon = await Coupon.findOne({ coupon_id, shop_id, is_deleted: { $ne: true } });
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
        const existing = await Coupon.findOne({
          shop_id,
          coupon_code: uppercaseCode,
          is_deleted: { $ne: true }
        })
          .select('_id')
          .lean();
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
    coupon.updated_by = seller_id || '';

    await coupon.save();
    await delByPrefix(`seller1:v1:promotions:coupons:${shop_id}:`);

    return {
      message: 'Coupon updated successfully',
      coupon
    };
  }

  async deleteCoupon({ shop_id, coupon_id, seller_id }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }

    const coupon = await Coupon.findOne({ coupon_id, shop_id, is_deleted: { $ne: true } });
    if (!coupon) {
      throw new AppError(404, 'Coupon not found');
    }

    coupon.is_deleted = true;
    coupon.deleted_at = new Date();
    coupon.updated_by = seller_id || '';
    await coupon.save();
    await delByPrefix(`seller1:v1:promotions:coupons:${shop_id}:`);

    return {
      message: 'Coupon deleted successfully'
    };
  }

  async changeCouponStatus({ shop_id, coupon_id, status, seller_id }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }

    const coupon = await Coupon.findOne({ coupon_id, shop_id, is_deleted: { $ne: true } });
    if (!coupon) {
      throw new AppError(404, 'Coupon not found');
    }

    coupon.coupon_status = status;
    coupon.updated_by = seller_id || '';
    await coupon.save();
    await delByPrefix(`seller1:v1:promotions:coupons:${shop_id}:`);

    return {
      message: 'Coupon status updated successfully',
      coupon
    };
  }

  // ==========================================
  // OFFERS CRUD
  // ==========================================
  async addOffer({ seller_id, shop_id, payload }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }

    const {
      offer_title,
      offer_description = '',
      offer_discount_type,
      offer_discount_value,
      applicable_to = 'all',
      target_ids = [],
      offer_valid_from = null,
      offer_valid_until = null,
      offer_status = 'active'
    } = payload;

    if (!offer_title || !offer_discount_type || offer_discount_value === undefined) {
      throw new AppError(400, 'offer_title, offer_discount_type, and offer_discount_value are required');
    }

    const offer = await Offer.create({
      offer_id: createOfferId(),
      shop_id,
      offer_title,
      offer_description,
      offer_discount_type,
      offer_discount_value,
      applicable_to,
      target_ids: Array.isArray(target_ids) ? target_ids : [],
      offer_valid_from: offer_valid_from ? new Date(offer_valid_from) : null,
      offer_valid_until: offer_valid_until ? new Date(offer_valid_until) : null,
      offer_status,
      created_by: seller_id || ''
    });

    await delByPrefix(`seller1:v1:promotions:offers:${shop_id}:`);

    return {
      message: 'Offer created successfully',
      offer
    };
  }

  async getOffers({ shop_id, filters = {} }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }

    const pagination = parsePaginationParams(filters, { defaultLimit: 20, maxLimit: 100 });
    const filterHash = crypto
      .createHash('sha1')
      .update(JSON.stringify({
        status: filters.status || '',
        search: filters.search || '',
        page: pagination.enabled ? pagination.page : 0,
        limit: pagination.enabled ? pagination.limit : 0
      }))
      .digest('hex')
      .slice(0, 12);

    const fetcher = async () => {
      const query = { shop_id, is_deleted: { $ne: true } };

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

      let dbQuery = Offer.find(query).sort({ createdAt: -1 });
      if (pagination.enabled) {
        dbQuery = dbQuery.skip(pagination.skip).limit(pagination.limit);
      }

      const [offers, total] = await Promise.all([
        dbQuery.lean().exec(),
        pagination.enabled ? Offer.countDocuments(query) : Promise.resolve(null)
      ]);

      if (pagination.enabled) {
        return {
          offers,
          total,
          pagination: buildPaginationMeta({ page: pagination.page, limit: pagination.limit, total })
        };
      }

      return {
        offers,
        total: offers.length
      };
    };

    if (filters.search) {
      return fetcher();
    }

    return withCache(`seller1:v1:promotions:offers:${shop_id}:h:${filterHash}`, 30, fetcher);
  }

  async updateOffer({ shop_id, offer_id, payload, seller_id }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }

    const offer = await Offer.findOne({ offer_id, shop_id, is_deleted: { $ne: true } });
    if (!offer) {
      throw new AppError(404, 'Offer not found');
    }

    const {
      offer_title,
      offer_description,
      offer_discount_type,
      offer_discount_value,
      applicable_to,
      target_ids,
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
    if (applicable_to !== undefined) offer.applicable_to = applicable_to;
    if (target_ids !== undefined) offer.target_ids = Array.isArray(target_ids) ? target_ids : [];
    if (offer_valid_from !== undefined) {
      offer.offer_valid_from = offer_valid_from ? new Date(offer_valid_from) : null;
    }
    if (offer_valid_until !== undefined) {
      offer.offer_valid_until = offer_valid_until ? new Date(offer_valid_until) : null;
    }
    if (offer_status !== undefined) {
      offer.offer_status = offer_status;
    }
    offer.updated_by = seller_id || '';

    await offer.save();
    await delByPrefix(`seller1:v1:promotions:offers:${shop_id}:`);

    return {
      message: 'Offer updated successfully',
      offer
    };
  }

  async deleteOffer({ shop_id, offer_id, seller_id }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }

    const offer = await Offer.findOne({ offer_id, shop_id, is_deleted: { $ne: true } });
    if (!offer) {
      throw new AppError(404, 'Offer not found');
    }

    offer.is_deleted = true;
    offer.deleted_at = new Date();
    offer.updated_by = seller_id || '';
    await offer.save();
    await delByPrefix(`seller1:v1:promotions:offers:${shop_id}:`);

    return {
      message: 'Offer deleted successfully'
    };
  }

  async changeOfferStatus({ shop_id, offer_id, status, seller_id }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }

    const offer = await Offer.findOne({ offer_id, shop_id, is_deleted: { $ne: true } });
    if (!offer) {
      throw new AppError(404, 'Offer not found');
    }

    offer.offer_status = status;
    offer.updated_by = seller_id || '';
    await offer.save();
    await delByPrefix(`seller1:v1:promotions:offers:${shop_id}:`);

    return {
      message: 'Offer status updated successfully',
      offer
    };
  }
}
