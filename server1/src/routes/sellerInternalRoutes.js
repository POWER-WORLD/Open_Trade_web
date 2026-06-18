import express from 'express';
import { pgPool } from '../config/postgres.js';
import { SellerShop } from '../modules/account/entities/SellerShopEntity.js';
import { Product } from '../modules/product/product.model.js';
import { Service } from '../modules/services/services.model.js';
import { PriceInventoryManagement } from '../modules/priceInventoryManagement/priceInventoryManagement.model.js';
import { PricePoliciesManagement } from '../modules/pricePoliciesManagement/pricePoliciesManagement.model.js';

import { authConfig } from '../config/auth.config.js';

const router = express.Router();

// Middleware to check internal service key
function requireInternalKey(req, res, next) {
  const incomingKey = req.headers['x-internal-service-key'];
  const expectedKey = authConfig.internalServiceKeys.seller;

  if (!incomingKey || incomingKey !== expectedKey) {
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

export default router;
