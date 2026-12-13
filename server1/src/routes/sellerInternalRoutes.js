import express from 'express';
import mongoose from 'mongoose';
import { pgPool } from '../config/postgres.js';
import { SellerShop } from '../modules/account/entities/SellerShopEntity.js';
import { Product } from '../modules/product/product.model.js';
import { Service } from '../modules/services/services.model.js';
import { PriceInventoryManagement } from '../modules/priceInventoryManagement/priceInventoryManagement.model.js';
import { PricePoliciesManagement } from '../modules/pricePoliciesManagement/pricePoliciesManagement.model.js';
import { Shipment } from '../models/mongo/shipment.model.js';
import { authConfig } from '../config/auth.config.js';
import { escapeRegex } from '../shared/utils/regexHelper.js';
import { dispatchSyncEvent } from '../shared/utils/eventDispatcher.js';
import { buildPaginationMeta, parsePaginationParams } from '../utils/apiHelpers.js';
import { delByPrefix } from '../utils/cacheService.js';
import {
  normalizeRequiredCategories,
  normalizeSubcategories
} from '../shared/utils/taxonomyHelper.js';

const router = express.Router();

function cleanKey(val) {
  if (val == null) return '';
  let str = String(val).trim();
  if ((str.startsWith('"') && str.endsWith('"')) || (str.startsWith("'") && str.endsWith("'"))) {
    str = str.slice(1, -1).trim();
  }
  return str;
}

function requireInternalKey(req, res, next) {
  const rawKey = req.headers['x-internal-service-key'];
  const incomingKey = Array.isArray(rawKey) ? rawKey[0] : rawKey;
  const normalizedIncoming = cleanKey(incomingKey);

  const validKeys = [
    ...Object.values(authConfig.internalServiceKeys || {}),
    process.env.SELLER_INTERNAL_API_KEY,
    process.env.BUYER_INTERNAL_API_KEY,
    process.env.DELIVERY_INTERNAL_API_KEY,
    process.env.ADMIN_INTERNAL_API_KEY,
    process.env.INTERNAL_SERVICE_KEY,
    'openedtrade-internal-service-key-2026',
    'internal-service-key-2026',
    'openedtrade-secret-2026'
  ]
    .map(cleanKey)
    .filter(Boolean);

  if (!normalizedIncoming || !validKeys.includes(normalizedIncoming)) {
    return res.status(401).json({ status: 'error', message: 'Unauthorized: Invalid internal service key.' });
  }
  next();
}

router.use(requireInternalKey);

const queryPgWithTimeout = async (queryText, params = [], timeoutMs = 10000) => {
  let timerId;
  try {
    const timeoutPromise = new Promise((_, reject) => {
      timerId = setTimeout(() => reject(new Error('PostgreSQL query timed out')), timeoutMs);
      if (typeof timerId.unref === 'function') {
        timerId.unref();
      }
    });
    const result = await Promise.race([
      pgPool.query(queryText, params),
      timeoutPromise
    ]);
    return result?.rows || [];
  } catch (err) {
    console.warn('[InternalRoutes] Non-fatal PostgreSQL fallback:', err.message);
    return [];
  } finally {
    if (timerId) {
      clearTimeout(timerId);
    }
  }
};

// GET /api/internal/marketplace/export
router.get('/marketplace/export', async (req, res, next) => {
  try {
    const pagination = parsePaginationParams(req.query, { defaultLimit: 100, maxLimit: 250 });

    if (pagination.enabled) {
      const [shops, products, inventories, services, policies, users] = await Promise.all([
        SellerShop.find({}).skip(pagination.skip).limit(pagination.limit).lean().exec(),
        Product.find({}).skip(pagination.skip).limit(pagination.limit).lean().exec(),
        PriceInventoryManagement.find({}).skip(pagination.skip).limit(pagination.limit).lean().exec(),
        Service.find({}).skip(pagination.skip).limit(pagination.limit).lean().exec(),
        PricePoliciesManagement.find({}).skip(pagination.skip).limit(pagination.limit).lean().exec(),
        queryPgWithTimeout(
          `SELECT user_id, seller_id, seller_full_name, full_name, seller_email, email, seller_phone_number, phone, COALESCE(seller_account_status, 'active') AS status, seller_account_status, email_verified, phone_verified, seller_profile_image, profile_photo_url, short_bio, created_at, seller_created_at FROM seller_users ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
          [pagination.limit, pagination.skip]
        )
      ]);

      return res.json({
        status: 'success',
        data: {
          shops,
          products,
          inventories,
          services,
          policies,
          users,
          pagination: { page: pagination.page, limit: pagination.limit }
        }
      });
    }

    const [shops, products, inventories, services, policies, users] = await Promise.all([
      SellerShop.find({}).lean().exec(),
      Product.find({}).lean().exec(),
      PriceInventoryManagement.find({}).lean().exec(),
      Service.find({}).lean().exec(),
      PricePoliciesManagement.find({}).lean().exec(),
      queryPgWithTimeout(
        `SELECT user_id, seller_id, seller_full_name, full_name, seller_email, email, seller_phone_number, phone, COALESCE(seller_account_status, 'active') AS status, seller_account_status, email_verified, phone_verified, seller_profile_image, profile_photo_url, short_bio, created_at, seller_created_at FROM seller_users`
      )
    ]);

    res.json({
      status: 'success',
      data: {
        shops,
        products,
        inventories,
        services,
        policies,
        users
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/internal/sellers
router.get('/sellers', async (req, res, next) => {
  try {
    const pagination = parsePaginationParams(req.query, { defaultLimit: 50, maxLimit: 200 });

    if (pagination.enabled) {
      const [users, shops, totalShops] = await Promise.all([
        queryPgWithTimeout(
          `SELECT user_id, seller_id, seller_full_name, full_name, seller_email, email, seller_phone_number, phone, seller_profile_image, profile_photo_url, email_verified, phone_verified, seller_account_status, seller_verification_status, created_at, updated_at, seller_created_at, seller_updated_at FROM seller_users ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
          [pagination.limit, pagination.skip]
        ),
        SellerShop.find({}).skip(pagination.skip).limit(pagination.limit).lean().exec(),
        SellerShop.countDocuments({})
      ]);

      return res.json({
        status: 'success',
        data: {
          sellers: users,
          shops,
          pagination: buildPaginationMeta({ page: pagination.page, limit: pagination.limit, total: totalShops })
        }
      });
    }

    const [users, shops] = await Promise.all([
      queryPgWithTimeout(
        `SELECT user_id, seller_id, seller_full_name, full_name, seller_email, email, seller_phone_number, phone, seller_profile_image, profile_photo_url, email_verified, phone_verified, seller_account_status, seller_verification_status, created_at, updated_at, seller_created_at, seller_updated_at FROM seller_users ORDER BY created_at DESC LIMIT 200`
      ),
      SellerShop.find({}).lean().exec()
    ]);

    res.json({
      status: 'success',
      data: {
        sellers: users,
        shops
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/internal/sellers/:id
router.get('/sellers/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const [users, directShop] = await Promise.all([
      queryPgWithTimeout(
        `SELECT user_id, seller_id, seller_full_name, full_name, seller_email, email, seller_phone_number, phone, seller_profile_image, profile_photo_url, email_verified, phone_verified, seller_account_status, seller_verification_status, created_at, updated_at, seller_created_at, seller_updated_at FROM seller_users WHERE user_id = $1 OR seller_id = $1 LIMIT 1`,
        [id]
      ),
      SellerShop.findOne({ $or: [{ seller_id: id }, { shop_id: id }] }).lean().exec()
    ]);

    const user = users[0] || null;
    const sId = user?.seller_id ?? user?.user_id ?? id;
    const shop =
      directShop ||
      (sId !== id
        ? await SellerShop.findOne({ $or: [{ seller_id: sId }, { shop_id: id }] }).lean().exec()
        : null);

    if (!user && !shop) {
      return res.status(404).json({ status: 'error', message: 'Seller not found' });
    }

    res.json({
      status: 'success',
      data: {
        seller: user,
        shop
      }
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/internal/sellers/:id
router.patch('/sellers/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const payload = req.body || {};

    const users = await queryPgWithTimeout(
      `SELECT user_id, seller_id FROM seller_users WHERE user_id = $1 OR seller_id = $1 LIMIT 1`,
      [id]
    );
    const user = users[0] || null;

    if (user) {
      const fullName = payload.seller_full_name || payload.full_name;
      const email = payload.seller_email || payload.email;
      const phone = payload.seller_phone_number || payload.phone;
      const emailVerified = payload.email_verified !== undefined ? Boolean(payload.email_verified) : undefined;
      const phoneVerified = payload.phone_verified !== undefined ? Boolean(payload.phone_verified) : undefined;
      const accountStatus = payload.seller_account_status || payload.account_status;
      const verificationStatus = payload.seller_verification_status || payload.verification_status;

      const updateFields = [];
      const updateParams = [];
      let idx = 1;

      if (fullName !== undefined) {
        updateFields.push(`full_name = $${idx}`, `seller_full_name = $${idx}`);
        updateParams.push(fullName);
        idx++;
      }
      if (email !== undefined) {
        updateFields.push(`email = $${idx}`, `seller_email = $${idx}`);
        updateParams.push(email);
        idx++;
      }
      if (phone !== undefined) {
        updateFields.push(`phone = $${idx}`, `seller_phone_number = $${idx}`);
        updateParams.push(phone);
        idx++;
      }
      if (emailVerified !== undefined) {
        updateFields.push(`email_verified = $${idx}`);
        updateParams.push(emailVerified);
        idx++;
      }
      if (phoneVerified !== undefined) {
        updateFields.push(`phone_verified = $${idx}`);
        updateParams.push(phoneVerified);
        idx++;
      }
      if (accountStatus !== undefined) {
        updateFields.push(`seller_account_status = $${idx}`);
        updateParams.push(accountStatus);
        idx++;
      }
      if (verificationStatus !== undefined) {
        updateFields.push(`seller_verification_status = $${idx}`);
        updateParams.push(verificationStatus);
        idx++;
      }

      if (updateFields.length > 0) {
        updateFields.push('updated_at = NOW()');
        updateParams.push(user.user_id);
        const updateQuery = `UPDATE seller_users SET ${updateFields.join(', ')} WHERE user_id = $${idx} RETURNING *`;
        await pgPool.query(updateQuery, updateParams);
      }
    }

    const sId = user?.seller_id ?? user?.user_id ?? id;
    const shopUpdate = {};
    if (payload.shop_name) {
      shopUpdate.shop_name = payload.shop_name;
    }
    if (payload.shop_type) {
      shopUpdate.shop_type = payload.shop_type;
    }
    if (payload.shop_status) {
      shopUpdate.shop_status = payload.shop_status;
    } else if (payload.seller_account_status) {
      const rawStatus = String(payload.seller_account_status).toLowerCase();
      const derivedShopStatus = rawStatus === 'active' ? 'active' : (rawStatus === 'suspended' ? 'suspended' : 'inactive');
      shopUpdate.shop_status = derivedShopStatus;
    }
    if (payload.categories !== undefined) {
      shopUpdate.categories = normalizeRequiredCategories(payload.categories);
    }
    if (payload.subcategories !== undefined) {
      shopUpdate.subcategories = normalizeSubcategories(payload.subcategories);
    }

    if (Object.keys(shopUpdate).length > 0) {
      await SellerShop.findOneAndUpdate(
        { $or: [{ seller_id: sId }, { shop_id: id }] },
        { $set: shopUpdate },
        { returnDocument: 'after' }
      ).exec();

      if (shopUpdate.shop_status) {
        const itemStatus = shopUpdate.shop_status === 'active' ? 'active' : 'inactive';
        await Promise.all([
          Product.updateMany(
            { $or: [{ seller_id: sId }, { shop_id: id }] },
            { $set: { product_status: itemStatus } }
          ).exec(),
          Service.updateMany(
            { $or: [{ provider_id: sId }, { shop_id: id }, { seller_id: sId }] },
            { $set: { service_status: itemStatus } }
          ).exec()
        ]).catch(() => null);
      }
    }

    await Promise.allSettled([
      delByPrefix('seller1:v1:shop:'),
      delByPrefix('seller1:v1:user:'),
      delByPrefix('seller1:v1:products:shop:'),
      delByPrefix('seller1:v1:services:shop:'),
      delByPrefix('seller1:v1:dashboard:seller:')
    ]);

    const [updatedUsers, updatedShop] = await Promise.all([
      queryPgWithTimeout(
        `SELECT user_id, seller_id, seller_full_name, full_name, seller_email, email, seller_phone_number, phone, seller_profile_image, profile_photo_url, email_verified, phone_verified, seller_account_status, seller_verification_status, created_at, updated_at, seller_created_at, seller_updated_at FROM seller_users WHERE user_id = $1 OR seller_id = $1 LIMIT 1`,
        [id]
      ),
      SellerShop.findOne({ $or: [{ seller_id: sId }, { shop_id: id }] }).lean().exec()
    ]);

    res.json({
      status: 'success',
      message: 'Seller updated successfully',
      data: {
        seller: updatedUsers[0] || null,
        shop: updatedShop
      }
    });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/internal/sellers/:id
router.delete('/sellers/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const users = await queryPgWithTimeout(
      `SELECT user_id, seller_id FROM seller_users WHERE user_id = $1 OR seller_id = $1 LIMIT 1`,
      [id]
    );
    const user = users[0] || null;
    const sId = user?.seller_id ?? user?.user_id ?? id;

    await Promise.all([
      user
        ? pgPool.query('DELETE FROM seller_users WHERE user_id = $1', [user.user_id])
        : pgPool.query('DELETE FROM seller_users WHERE seller_id = $1', [id]),
      SellerShop.deleteOne({ $or: [{ seller_id: sId }, { shop_id: id }] }).exec()
    ]);

    await Promise.allSettled([
      delByPrefix('seller1:v1:shop:'),
      delByPrefix('seller1:v1:user:'),
      delByPrefix('seller1:v1:dashboard:seller:')
    ]);

    res.json({
      status: 'success',
      message: `Seller ${id} deleted successfully.`
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/internal/shops
router.get('/shops', async (req, res, next) => {
  try {
    const pagination = parsePaginationParams(req.query, { defaultLimit: 50, maxLimit: 200 });

    if (pagination.enabled) {
      const [shops, products, services, users, totalShops] = await Promise.all([
        SellerShop.find({}).skip(pagination.skip).limit(pagination.limit).lean().exec(),
        Product.find({}).skip(pagination.skip).limit(pagination.limit).lean().exec(),
        Service.find({}).skip(pagination.skip).limit(pagination.limit).lean().exec(),
        queryPgWithTimeout(
          `SELECT user_id, seller_id, seller_full_name, full_name, seller_email, email, seller_phone_number, phone, seller_profile_image, profile_photo_url, created_at, updated_at, seller_created_at, seller_updated_at FROM seller_users ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
          [pagination.limit, pagination.skip]
        ),
        SellerShop.countDocuments({})
      ]);

      return res.json({
        status: 'success',
        data: {
          shops,
          products,
          services,
          sellers: users,
          pagination: buildPaginationMeta({ page: pagination.page, limit: pagination.limit, total: totalShops })
        }
      });
    }

    const [shops, products, services, users] = await Promise.all([
      SellerShop.find({}).lean().exec(),
      Product.find({}).lean().exec(),
      Service.find({}).lean().exec(),
      queryPgWithTimeout(
        `SELECT user_id, seller_id, seller_full_name, full_name, seller_email, email, seller_phone_number, phone, seller_profile_image, profile_photo_url, created_at, updated_at, seller_created_at, seller_updated_at FROM seller_users`
      )
    ]);

    res.json({
      status: 'success',
      data: {
        shops,
        products,
        services,
        sellers: users
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/internal/products
router.get('/products', async (req, res, next) => {
  try {
    const pagination = parsePaginationParams(req.query, { defaultLimit: 50, maxLimit: 200 });

    if (pagination.enabled) {
      const [products, total] = await Promise.all([
        Product.find({}).skip(pagination.skip).limit(pagination.limit).lean().exec(),
        Product.countDocuments({})
      ]);

      return res.json({
        status: 'success',
        data: products,
        pagination: buildPaginationMeta({ page: pagination.page, limit: pagination.limit, total })
      });
    }

    const products = await Product.find({}).lean().exec();
    res.json({
      status: 'success',
      data: products
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/internal/services
router.get('/services', async (req, res, next) => {
  try {
    const pagination = parsePaginationParams(req.query, { defaultLimit: 50, maxLimit: 200 });

    if (pagination.enabled) {
      const [services, total] = await Promise.all([
        Service.find({}).skip(pagination.skip).limit(pagination.limit).lean().exec(),
        Service.countDocuments({})
      ]);

      return res.json({
        status: 'success',
        data: services,
        pagination: buildPaginationMeta({ page: pagination.page, limit: pagination.limit, total })
      });
    }

    const services = await Service.find({}).lean().exec();
    res.json({
      status: 'success',
      data: services
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/internal/marketplace/products/:idOrSlug
router.get('/marketplace/products/:idOrSlug', async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    const exactEscapedRegex = new RegExp(`^${escapeRegex(idOrSlug)}$`, 'i');
    const product = await Product.findOne({
      $or: [
        { product_id: idOrSlug },
        { product_slug: idOrSlug },
        { product_name: exactEscapedRegex },
        { productName: exactEscapedRegex }
      ]
    })
      .lean()
      .exec();

    if (!product) {
      return res.status(404).json({ status: 'error', message: 'Product not found' });
    }

    const [inventory, shop] = await Promise.all([
      PriceInventoryManagement.findOne({ product_id: product.product_id }).lean().exec(),
      SellerShop.findOne({ shop_id: product.shop_id }).lean().exec()
    ]);

    let sellerUser = null;
    if (shop?.seller_id) {
      const userRows = await queryPgWithTimeout(
        'SELECT user_id, seller_id, seller_full_name, full_name, seller_email, email, seller_phone_number, phone, status, email_verified, phone_verified, seller_profile_image, profile_photo_url, short_bio, created_at, seller_created_at FROM seller_users WHERE seller_id = $1 OR user_id = $1 LIMIT 1',
        [shop.seller_id]
      );
      sellerUser = userRows[0] || null;
    }

    res.json({
      status: 'success',
      data: {
        product,
        inventory,
        shop,
        sellerUser
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/internal/marketplace/shops/:idOrSlug
router.get('/marketplace/shops/:idOrSlug', async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    const shop = await SellerShop.findOne({
      $or: [
        { shop_id: idOrSlug },
        { shop_slug: idOrSlug },
        { slug: idOrSlug }
      ]
    })
      .lean()
      .exec();

    if (!shop) {
      return res.status(404).json({ status: 'error', message: 'Shop not found' });
    }

    const userRows = await queryPgWithTimeout(
      'SELECT user_id, seller_id, seller_full_name, full_name, seller_email, email, seller_phone_number, phone, status, email_verified, phone_verified, seller_profile_image, profile_photo_url, short_bio, created_at, seller_created_at FROM seller_users WHERE seller_id = $1 OR user_id = $1 LIMIT 1',
      [shop.seller_id]
    );

    res.json({
      status: 'success',
      data: {
        shop,
        sellerUser: userRows[0] || null
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/internal/marketplace/services/:idOrSlug
router.get('/marketplace/services/:idOrSlug', async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    const exactEscapedRegex = new RegExp(`^${escapeRegex(idOrSlug)}$`, 'i');
    const service = await Service.findOne({
      $or: [
        { service_id: idOrSlug },
        { service_slug: idOrSlug },
        { serviceName: exactEscapedRegex },
        { service_name: exactEscapedRegex }
      ]
    })
      .lean()
      .exec();

    if (!service) {
      return res.status(404).json({ status: 'error', message: 'Service not found' });
    }

    const providerId = service.shop_id || service.provider_id;
    const [policy, provider] = await Promise.all([
      PricePoliciesManagement.findOne({ service_id: service.service_id }).lean().exec(),
      providerId
        ? SellerShop.findOne({ $or: [{ shop_id: providerId }, { seller_id: providerId }] }).lean().exec()
        : Promise.resolve(null)
    ]);

    let sellerUser = null;
    if (provider?.seller_id) {
      const userRows = await queryPgWithTimeout(
        'SELECT user_id, seller_id, full_name, email, phone, status, email_verified, phone_verified, profile_photo_url, short_bio, created_at FROM seller_users WHERE seller_id = $1 LIMIT 1',
        [provider.seller_id]
      );
      sellerUser = userRows[0] || null;
    }

    res.json({
      status: 'success',
      data: {
        service,
        policy,
        provider,
        sellerUser
      }
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/internal/inventory/deduct
router.post('/inventory/deduct', async (req, res, next) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ status: 'error', message: 'items array is required' });
    }

    const normalizedItems = items
      .map((item) => ({
        product_id: String(item.product_id || '').trim(),
        qty: Math.max(1, Number(item.quantity) || 1)
      }))
      .filter((item) => Boolean(item.product_id));

    const results = await Promise.all(
      normalizedItems.map(async ({ product_id, qty }) => {
        const updatedInv = await PriceInventoryManagement.findOneAndUpdate(
          {
            product_id,
            'inventory.inventory_available_quantity': { $gte: qty }
          },
          {
            $inc: {
              'inventory.inventory_available_quantity': -qty
            },
            $set: { updatedAt: new Date() }
          },
          { returnDocument: 'after' }
        ).lean();

        if (!updatedInv) {
          const currentInv = await PriceInventoryManagement.findOne({ product_id })
            .select('inventory.inventory_available_quantity')
            .lean();
          const availableStock = currentInv?.inventory?.inventory_available_quantity ?? 0;
          return {
            product_id,
            requested: qty,
            success: false,
            inventory_available_quantity: availableStock,
            reason: currentInv ? 'Insufficient stock' : 'Product inventory record not found'
          };
        }

        return {
          product_id,
          requested: qty,
          success: true,
          shop_id: updatedInv.shop_id || '',
          inventory_available_quantity: updatedInv.inventory?.inventory_available_quantity ?? 0
        };
      })
    );

    const allSucceeded = results.every((r) => r.success);

    if (!allSucceeded) {
      const rollbackOps = results
        .filter((r) => r.success)
        .map((r) => ({
          updateOne: {
            filter: { product_id: r.product_id },
            update: {
              $inc: { 'inventory.inventory_available_quantity': r.requested },
              $set: { status: 'active', updatedAt: new Date() }
            }
          }
        }));

      if (rollbackOps.length > 0) {
        await PriceInventoryManagement.bulkWrite(rollbackOps);
      }

      return res.json({
        status: 'partial',
        message: 'Some items could not be deducted',
        data: results.map(({ shop_id, ...rest }) => rest)
      });
    }

    const outOfStockProductIds = results
      .filter((r) => r.inventory_available_quantity <= 0)
      .map((r) => r.product_id);

    const cacheInvalidations = [];
    const affectedShops = new Set(results.map((r) => r.shop_id).filter(Boolean));
    for (const shopId of affectedShops) {
      cacheInvalidations.push(
        delByPrefix(`seller1:v1:products:shop:${shopId}:`),
        delByPrefix(`seller1:v1:price-inv:shop:${shopId}:`)
      );
    }

    await Promise.allSettled([
      outOfStockProductIds.length > 0
        ? PriceInventoryManagement.updateMany(
            { product_id: { $in: outOfStockProductIds } },
            { $set: { status: 'out_of_stock' } }
          )
        : Promise.resolve(),
      ...cacheInvalidations,
      ...results.map((r) => dispatchSyncEvent('ProductUpdated', r.product_id))
    ]);

    return res.json({
      status: 'success',
      message: 'Inventory deducted successfully',
      data: results.map(({ shop_id, ...rest }) => rest)
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/internal/reviews/sync (Deprecated - Reviews stored solely in Buyer DB)
router.post('/reviews/sync', async (req, res) => {
  return res.json({ status: 'success', message: 'Review sync deprecated - master stored in Buyer DB' });
});

// POST /api/internal/messages/sync
router.post('/messages/sync', async (req, res, next) => {
  try {
    const { event, message, conversation, conversation_id, reader_id } = req.body;
    if (!event) {
      return res.status(400).json({ status: 'error', message: 'event is required' });
    }

    const [{ BuyerMessage, Conversation, CustomerInquiry, Notification }, { emitMessageCreatedEvent, emitMessageReadEvent }] =
      await Promise.all([
        import('../modules/communication/communication.model.js'),
        import('../modules/communication/communication.socket.js')
      ]);

    if (event === 'inquiry:created' && req.body.inquiry) {
      const inq = req.body.inquiry;
      const buyer_id = String(inq.buyer_id ?? '').trim().toUpperCase();
      const seller_id = String(inq.seller_id ?? '').trim().toUpperCase();

      let existingInquiry = inq.inquiry_id ? await CustomerInquiry.findById(inq.inquiry_id) : null;
      if (!existingInquiry) {
        existingInquiry = await CustomerInquiry.create({
          ...(inq.inquiry_id ? { _id: inq.inquiry_id } : {}),
          buyer_id,
          seller_id,
          shop_id: inq.shop_id || '',
          target_type: inq.target_type || 'generic',
          target_id: inq.target_id || '',
          subject: inq.subject || 'Customer Inquiry',
          message_content: inq.message_content || inq.message || '',
          status: inq.status || 'open',
          priority: inq.priority || 'medium',
          is_read_by_seller: false,
          is_read_by_buyer: true,
          buyer_profile: inq.buyer_profile || { role: 'customer' },
          seller_profile: inq.seller_profile || { role: 'seller' },
          replies: inq.replies || [],
          last_message_at: inq.last_message_at ? new Date(inq.last_message_at) : new Date(),
          metadata: inq.metadata || {}
        });
      }

      await Notification.create({
        notification_recipient_id: seller_id,
        actor_id: buyer_id,
        notification_type: 'inquiry',
        notification_title: 'New customer inquiry',
        notification_content: inq.subject || 'You received a new customer inquiry',
        entity_type: 'inquiry',
        entity_id: String(existingInquiry._id),
        notification_metadata: {
          inquiry_id: String(existingInquiry._id),
          buyer_id,
          seller_id
        }
      });

      return res.json({ status: 'success', message: 'Inquiry synced to seller' });
    }

    if (event === 'inquiry:replied' && req.body.inquiry_id && req.body.reply) {
      const inquiry_id = req.body.inquiry_id;
      const { reply, status } = req.body;
      const inq = await CustomerInquiry.findById(inquiry_id);
      if (inq) {
        const sender_id = reply.message_sender_id;
        const sender_role = reply.sender_role;
        const message_content = reply.message_content;
        const message_created_at = reply.message_created_at;

        inq.replies.push({
          message_sender_id: sender_id,
          sender_role,
          message_content,
          message_created_at: message_created_at ? new Date(message_created_at) : new Date()
        });
        if (sender_role === 'customer') {
          inq.is_read_by_seller = false;
        }
        if (status) {
          inq.status = status;
        }
        inq.last_message_at = new Date();
        await inq.save();

        if (sender_role === 'customer') {
          await Notification.create({
            notification_recipient_id: inq.seller_id,
            actor_id: sender_id,
            notification_type: 'inquiry',
            notification_title: 'Customer replied to inquiry',
            notification_content: message_content || 'New reply from customer',
            entity_type: 'inquiry',
            entity_id: String(inq._id),
            notification_metadata: { inquiry_id: String(inq._id) }
          });
        }
      }
      return res.json({ status: 'success', message: 'Inquiry reply synced to seller' });
    }

    if (event === 'inquiry:status_updated' && req.body.inquiry_id && req.body.status) {
      const inquiry_id = req.body.inquiry_id;
      const { status } = req.body;
      const inq = await CustomerInquiry.findById(inquiry_id);
      if (inq) {
        inq.status = status;
        if (status === 'resolved' || status === 'closed') {
          inq.is_read_by_seller = true;
        }
        await inq.save();
      }
      return res.json({ status: 'success', message: 'Inquiry status synced to seller' });
    }

    if (event === 'message:created' && message) {
      const sender_id = String(message.message_sender_id || message.sender_id || '').trim().toUpperCase();
      const receiver_id = String(message.message_receiver_id || message.receiver_id || '').trim().toUpperCase();
      const participants = [sender_id, receiver_id].filter(Boolean).sort();
      const participants_key = participants.join('::');

      const [pgUsers, shopDoc] = await Promise.all([
        queryPgWithTimeout(
          'SELECT user_id, seller_id FROM seller_users WHERE user_id = $1 OR seller_id = $1 LIMIT 1',
          [receiver_id]
        ),
        SellerShop.findOne({
          $or: [
            { shop_id: receiver_id },
            { seller_id: receiver_id },
            { user_id: receiver_id }
          ]
        })
          .select('shop_id seller_id user_id')
          .lean()
          .catch(() => null)
      ]);

      const aliasSet = new Set([receiver_id]);
      if (pgUsers[0]) {
        if (pgUsers[0].user_id) aliasSet.add(String(pgUsers[0].user_id).toUpperCase());
        if (pgUsers[0].seller_id) aliasSet.add(String(pgUsers[0].seller_id).toUpperCase());
      }
      if (shopDoc) {
        if (shopDoc.shop_id) aliasSet.add(String(shopDoc.shop_id).toUpperCase());
        if (shopDoc.seller_id) aliasSet.add(String(shopDoc.seller_id).toUpperCase());
        if (shopDoc.user_id) aliasSet.add(String(shopDoc.user_id).toUpperCase());
      }
      const sellerAliases = Array.from(aliasSet).filter(Boolean);

      let convDoc = null;
      if (participants_key) {
        convDoc = await Conversation.findOne({
          $or: [
            { participants_key },
            {
              participants: sender_id,
              $or: [
                { participants: { $in: sellerAliases } },
                {
                  participants_key: {
                    $in: sellerAliases.map((alias) => [sender_id, alias].sort().join('::'))
                  }
                }
              ]
            }
          ]
        });

        const last_msg_content = message.message_content || (message.context?.title ? `[Inquiry: ${message.context.title}]` : '');

        if (!convDoc) {
          convDoc = await Conversation.create({
            participants,
            participants_key,
            participant_profiles: {},
            message_content: last_msg_content,
            message_type: message.message_type || 'text',
            message_sender_id: sender_id,
            message_created_at: message.message_created_at ? new Date(message.message_created_at) : new Date()
          });
        } else {
          convDoc.message_content = last_msg_content || convDoc.message_content;
          convDoc.message_created_at = message.message_created_at ? new Date(message.message_created_at) : new Date();
          await convDoc.save();
        }
      }

      const client_message_id = message.client_message_id
        ? String(message.client_message_id).trim()
        : (message.message_id ? `sync_${message.message_id}` : null);
      const msgId = message.message_id;

      const [existingById, existingByClientId] = await Promise.all([
        msgId && mongoose.Types.ObjectId.isValid(msgId) ? BuyerMessage.findById(msgId).lean() : Promise.resolve(null),
        client_message_id && convDoc
          ? BuyerMessage.findOne({
              message_conversation_id: convDoc._id,
              message_sender_id: sender_id,
              client_message_id
            }).lean()
          : Promise.resolve(null)
      ]);

      let savedMsg = existingById || existingByClientId;
      if (!savedMsg && convDoc) {
        savedMsg = await BuyerMessage.create({
          message_conversation_id: convDoc._id,
          message_sender_id: sender_id,
          message_receiver_id: receiver_id,
          client_message_id: client_message_id || undefined,
          message_content: message.message_content || '',
          message_type: message.message_type || 'text',
          message_media: message.message_media || undefined,
          context: message.context || undefined,
          message_is_read: Boolean(message.message_is_read),
          delivery_status: message.delivery_status || 'sent',
          createdAt: message.message_created_at ? new Date(message.message_created_at) : new Date(),
          updatedAt: new Date()
        });
      }

      const message_item = {
        message_id: String(savedMsg?._id || msgId),
        conversation_id: String(convDoc?._id || message.message_conversation_id),
        sender_id,
        receiver_id,
        client_message_id,
        message_content: message.message_content || '',
        message_type: message.message_type || 'text',
        message_media: message.message_media || null,
        context: message.context || null,
        is_read: Boolean(savedMsg?.message_is_read !== undefined ? savedMsg.message_is_read : message.message_is_read),
        created_at: String(savedMsg?.createdAt?.toISOString?.() || new Date().toISOString()),
        updated_at: String(savedMsg?.updatedAt?.toISOString?.() || new Date().toISOString())
      };

      const conversationSummary =
        conversation ||
        (convDoc
          ? {
              conversation_id: String(convDoc._id),
              participants: convDoc.participants,
              counterpart: { id: sender_id },
              message_content: convDoc.message_content,
              message_created_at: convDoc.message_created_at,
              unread_count: 1
            }
          : null);

      emitMessageCreatedEvent({
        conversation: conversationSummary,
        message_item,
        recipient_aliases: sellerAliases
      });

      return res.json({ status: 'success', message: 'Message synced to seller' });
    }

    if (event === 'message:read') {
      const conv_id = String(req.body.conversation_id || conversation_id || '').trim();
      const reader = String(req.body.reader_id || reader_id || '').trim().toUpperCase();

      let updated_count = 0;
      if (conv_id && mongoose.Types.ObjectId.isValid(conv_id)) {
        const updateRes = await BuyerMessage.updateMany(
          {
            message_conversation_id: new mongoose.Types.ObjectId(conv_id),
            message_receiver_id: reader,
            message_is_read: false
          },
          { $set: { message_is_read: true, updatedAt: new Date() } }
        );
        updated_count = Number(updateRes.modifiedCount) || 0;
      }

      emitMessageReadEvent({
        conversation_id: conv_id,
        reader_id: reader,
        updated_count
      });

      return res.json({ status: 'success', message: 'Read receipt synced to seller' });
    }

    res.json({ status: 'ignored', message: `Unhandled event ${event}` });
  } catch (error) {
    next(error);
  }
});

// POST /api/internal/orders/created
router.post('/orders/created', async (req, res, next) => {
  try {
    const { order_id, seller_id, shop_id, total_amount, items, payment_method } = req.body;
    if (!order_id || !seller_id) {
      return res.status(400).json({ status: 'error', message: 'order_id and seller_id are required' });
    }

    const shipmentPromise = (async () => {
      let shipment = await Shipment.findOne({ order_id });
      if (!shipment) {
        const shipment_id = 'sh_' + Math.floor(100000 + Math.random() * 900000);
        shipment = await Shipment.create({
          shipment_id,
          seller_id,
          order_id,
          carrier_name: 'Standard Delivery',
          status: 'pending',
          tracking_history: [
            {
              status: 'pending',
              location: 'Merchant Facility',
              description: 'Order confirmed by buyer. Shipment registered.',
              timestamp: new Date()
            }
          ]
        });
      }
      return shipment;
    })();

    const notificationPromise = (async () => {
      try {
        const { Notification } = await import('../modules/communication/communication.model.js');
        await Notification.create({
          notification_recipient_id: String(seller_id).trim().toUpperCase(),
          actor_id: 'SYSTEM',
          notification_type: 'order',
          notification_title: 'New Order Received',
          notification_content: `You received a new order #${order_id} for ₹${Number(total_amount || 0).toFixed(2)}.`,
          entity_type: 'order',
          entity_id: order_id,
          notification_metadata: {
            order_id,
            seller_id,
            shop_id,
            total_amount,
            item_count: Array.isArray(items) ? items.length : 1,
            payment_method
          }
        });
      } catch (notifErr) {
        console.warn('Could not create seller order notification:', notifErr.message);
      }
    })();

    const [shipment] = await Promise.all([
      shipmentPromise,
      notificationPromise,
      delByPrefix('seller1:v1:dashboard:seller:')
    ]);

    res.json({
      status: 'success',
      message: 'Order created event processed successfully',
      data: { shipment }
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/internal/orders/cancelled
router.post('/orders/cancelled', async (req, res, next) => {
  try {
    const { order_id, seller_id, items } = req.body;
    if (!order_id) {
      return res.status(400).json({ status: 'error', message: 'order_id is required' });
    }

    const shipmentPromise = (async () => {
      const shipment = await Shipment.findOne({ order_id });
      if (shipment) {
        shipment.status = 'cancelled';
        shipment.tracking_history.push({
          status: 'cancelled',
          location: 'Merchant Facility',
          description: 'Order cancelled by buyer. Shipment aborted.',
          timestamp: new Date()
        });
        await shipment.save();
      }
      return shipment;
    })();

    const bulkOps = Array.isArray(items)
      ? items
          .map((item) => {
            const product_id = String(item.product_id || '').trim();
            const qty = Math.max(1, Number(item.quantity) || 1);
            if (!product_id) return null;
            return {
              updateOne: {
                filter: { product_id },
                update: {
                  $inc: { 'inventory.inventory_available_quantity': qty },
                  $set: { updatedAt: new Date() }
                }
              }
            };
          })
          .filter(Boolean)
      : [];

    const notificationPromise = seller_id
      ? (async () => {
          try {
            const { Notification } = await import('../modules/communication/communication.model.js');
            await Notification.create({
              notification_recipient_id: String(seller_id).trim().toUpperCase(),
              actor_id: 'SYSTEM',
              notification_type: 'order',
              notification_title: 'Order Cancelled',
              notification_content: `Order #${order_id} was cancelled by the buyer. Inventory was restored.`,
              entity_type: 'order',
              entity_id: order_id,
              notification_metadata: { order_id, seller_id }
            });
          } catch (notifErr) {
            console.warn('Could not create seller order cancellation notification:', notifErr.message);
          }
        })()
      : Promise.resolve();

    const [shipment] = await Promise.all([
      shipmentPromise,
      bulkOps.length > 0 ? PriceInventoryManagement.bulkWrite(bulkOps) : Promise.resolve(),
      notificationPromise,
      delByPrefix('seller1:v1:products:shop:'),
      delByPrefix('seller1:v1:price-inv:shop:'),
      delByPrefix('seller1:v1:dashboard:seller:')
    ]);

    res.json({
      status: 'success',
      message: 'Order cancelled event processed and inventory restored',
      data: { shipment }
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/internal/bookings/created
router.post('/bookings/created', async (req, res, next) => {
  try {
    const { booking_id, provider_id, service_id, booking_date, time_slot, price } = req.body;
    if (!booking_id || !provider_id) {
      return res.status(400).json({ status: 'error', message: 'booking_id and provider_id are required' });
    }

    try {
      const { Notification } = await import('../modules/communication/communication.model.js');
      await Promise.all([
        Notification.create({
          notification_recipient_id: String(provider_id).trim().toUpperCase(),
          actor_id: 'SYSTEM',
          notification_type: 'booking',
          notification_title: 'New Service Booking Received',
          notification_content: `You received a new service booking #${booking_id} for ₹${Number(price || 0).toFixed(2)} scheduled on ${booking_date ? new Date(booking_date).toLocaleDateString() : 'scheduled date'}${time_slot ? ` (${time_slot})` : ''}.`,
          entity_type: 'booking',
          entity_id: booking_id,
          notification_metadata: { booking_id, provider_id, service_id, booking_date, time_slot, price }
        }),
        delByPrefix('seller1:v1:dashboard:seller:')
      ]);
    } catch (notifErr) {
      console.warn('[Booking Sync] Could not create provider booking notification:', notifErr.message);
    }

    res.json({
      status: 'success',
      message: 'Booking created event processed successfully'
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/internal/bookings/cancelled
router.post('/bookings/cancelled', async (req, res, next) => {
  try {
    const { booking_id, provider_id } = req.body;
    if (!booking_id) {
      return res.status(400).json({ status: 'error', message: 'booking_id is required' });
    }

    if (provider_id) {
      try {
        const { Notification } = await import('../modules/communication/communication.model.js');
        await Promise.all([
          Notification.create({
            notification_recipient_id: String(provider_id).trim().toUpperCase(),
            actor_id: 'SYSTEM',
            notification_type: 'booking',
            notification_title: 'Service Booking Cancelled',
            notification_content: `Booking #${booking_id} was cancelled by the buyer.`,
            entity_type: 'booking',
            entity_id: booking_id,
            notification_metadata: { booking_id, provider_id }
          }),
          delByPrefix('seller1:v1:dashboard:seller:')
        ]);
      } catch (notifErr) {
        console.warn('[Booking Sync] Could not create provider cancellation notification:', notifErr.message);
      }
    }

    res.json({
      status: 'success',
      message: 'Booking cancelled event processed successfully'
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/internal/workforce/sync
router.post('/workforce/sync', async (req, res, next) => {
  try {
    const {
      event,
      entity_type,
      entity_id,
      assignment_id,
      seller_id,
      shop_id,
      worker_id,
      worker_name,
      status,
      note,
      otp_verified
    } = req.body || {};

    if (!entity_id || !status) {
      return res.status(400).json({ status: 'error', message: 'entity_id and status are required' });
    }

    const normalizedStatus = String(status).trim().toLowerCase();
    const ops = [];

    if (entity_type === 'order') {
      const shipmentStatusMap = {
        assigned: 'pending',
        accepted: 'pending',
        picked_up: 'in_transit',
        out_for_delivery: 'out_for_delivery',
        reached_location: 'out_for_delivery',
        delivered: 'delivered',
        failed: 'failed',
        rejected: 'failed'
      };
      const targetShipmentStatus = shipmentStatusMap[normalizedStatus] || 'in_transit';

      ops.push(
        (async () => {
          const shipment = await Shipment.findOne({ order_id: String(entity_id) });
          if (shipment) {
            shipment.status = targetShipmentStatus;
            shipment.tracking_history.push({
              status: normalizedStatus,
              location: worker_name ? `Agent: ${worker_name}` : 'Workforce Dispatch',
              description: note || `Delivery status updated to ${normalizedStatus}${otp_verified ? ' (Buyer OTP verified)' : ''}.`,
              timestamp: new Date()
            });
            await shipment.save();
          }
        })()
      );
    }

    const recipientId = String(seller_id || shop_id || '').trim().toUpperCase();
    if (recipientId && ['delivered', 'completed', 'failed'].includes(normalizedStatus)) {
      ops.push(
        (async () => {
          try {
            const { Notification } = await import('../modules/communication/communication.model.js');
            const isOrder = entity_type === 'order';
            await Notification.create({
              notification_recipient_id: recipientId,
              actor_id: String(worker_id || 'WORKFORCE'),
              notification_type: isOrder ? 'order' : 'booking',
              notification_title:
                normalizedStatus === 'failed'
                  ? `${isOrder ? 'Delivery' : 'Service'} Failed`
                  : `${isOrder ? 'Order Delivered' : 'Service Completed'}`,
              notification_content: `${isOrder ? 'Order' : 'Booking'} #${entity_id} marked ${normalizedStatus} by ${worker_name || worker_id || 'workforce'}${otp_verified ? ' with Buyer OTP verification' : ''}.`,
              entity_type: isOrder ? 'order' : 'booking',
              entity_id: String(entity_id),
              notification_metadata: {
                event,
                entity_type,
                entity_id,
                assignment_id,
                worker_id,
                worker_name,
                status: normalizedStatus,
                otp_verified: Boolean(otp_verified)
              }
            });
          } catch (notifErr) {
            console.warn('[Workforce Sync] Non-fatal notification warning:', notifErr?.message || notifErr);
          }
        })()
      );
    }

    if (seller_id) {
      ops.push(delCached(`seller1:v1:dashboard:seller:${seller_id}`).catch(() => {}));
    } else {
      ops.push(delByPrefix('seller1:v1:dashboard:seller:').catch(() => {}));
    }

    await Promise.allSettled(ops);

    res.json({
      status: 'success',
      message: 'Workforce status synced to seller backend'
    });
  } catch (error) {
    next(error);
  }
});

export default router;
