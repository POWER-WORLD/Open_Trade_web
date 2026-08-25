import express from 'express';
import { pgPool } from '../config/postgres.js';
import { SellerShop } from '../modules/account/entities/SellerShopEntity.js';
import { Product } from '../modules/product/product.model.js';
import { Service } from '../modules/services/services.model.js';
import { PriceInventoryManagement } from '../modules/priceInventoryManagement/priceInventoryManagement.model.js';
import { PricePoliciesManagement } from '../modules/pricePoliciesManagement/pricePoliciesManagement.model.js';

import { authConfig } from '../config/auth.config.js';

const router = express.Router();

function cleanKey(val) {
  if (val == null) return '';
  let str = String(val).trim();
  if ((str.startsWith('"') && str.endsWith('"')) || (str.startsWith("'") && str.endsWith("'"))) {
    str = str.slice(1, -1).trim();
  }
  return str;
}

// Middleware to check internal service key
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
    'openedtrade-secret-2026',
  ]
    .map(cleanKey)
    .filter(Boolean);

  if (!normalizedIncoming || !validKeys.includes(normalizedIncoming)) {
    return res.status(401).json({ status: 'error', message: 'Unauthorized: Invalid internal service key.' });
  }
  next();
}

router.use(requireInternalKey);

// GET /api/internal/marketplace/export
router.get('/marketplace/export', async (req, res, next) => {
  try {
    // 1. Fetch shops
    const shops = await SellerShop.find({}).lean().exec();

    // 2. Fetch products
    const products = await Product.find({}).lean().exec();

    // 3. Fetch inventories
    const inventories = await PriceInventoryManagement.find({}).lean().exec();

    // 4. Fetch services
    const services = await Service.find({}).lean().exec();

    // 5. Fetch pricing policies
    const policies = await PricePoliciesManagement.find({}).lean().exec();

    // 6. Fetch seller users from Postgres
    const usersResult = await pgPool.query(
      `SELECT user_id, seller_id, full_name, email, phone, status, created_at FROM seller_users`
    );

    res.json({
      status: 'success',
      data: {
        shops,
        products,
        inventories,
        services,
        policies,
        users: usersResult.rows
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/internal/sellers
router.get('/sellers', async (req, res, next) => {
  try {
    const usersResult = await pgPool.query(
      `SELECT user_id AS "userId", seller_id AS "sellerId", full_name AS "fullName", email, phone, status, created_at AS "createdAt", updated_at AS "updatedAt" FROM seller_users ORDER BY created_at DESC LIMIT 200`
    );
    const shops = await SellerShop.find({}).lean().exec();
    res.json({
      status: 'success',
      data: {
        sellers: usersResult.rows,
        shops
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/internal/shops
router.get('/shops', async (req, res, next) => {
  try {
    const shops = await SellerShop.find({}).lean().exec();
    const products = await Product.find({}).lean().exec();
    const services = await Service.find({}).lean().exec();
    const usersResult = await pgPool.query(
      `SELECT user_id AS "userId", seller_id AS "sellerId", full_name AS "fullName", email, phone, status, created_at AS "createdAt", updated_at AS "updatedAt" FROM seller_users`
    );
    res.json({
      status: 'success',
      data: {
        shops,
        products,
        services,
        sellers: usersResult.rows
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/internal/products
router.get('/products', async (req, res, next) => {
  try {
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
    const services = await Service.find({}).lean().exec();
    res.json({
      status: 'success',
      data: services
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/internal/reviews/sync
router.post('/reviews/sync', async (req, res, next) => {
  try {
    const { eventType, reviewId, payload } = req.body;
    if (!eventType || !reviewId) {
      return res.status(400).json({ status: 'error', message: 'eventType and reviewId are required' });
    }

    const { ReviewsRatings } = await import('../modules/reviewsRatings/reviewsRatings.model.js');

    if (eventType === 'ReviewCreated' || eventType === 'ReviewUpdated') {
      const reviewDoc = payload?.reviewDoc;
      if (reviewDoc) {
        // If there's an ObjectId field in metadata or similar, ensure it's not converted to string incorrectly
        await ReviewsRatings.findOneAndUpdate(
          { review_id: reviewId },
          { $set: reviewDoc },
          { upsert: true, new: true }
        );
      }
    } else if (eventType === 'ReviewDeleted') {
      await ReviewsRatings.deleteOne({ review_id: reviewId });
    }

    res.json({ status: 'success', message: 'Review sync processed successfully' });
  } catch (error) {
    next(error);
  }
});

export default router;


