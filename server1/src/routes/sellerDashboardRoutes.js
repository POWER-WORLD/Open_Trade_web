import express from 'express';
import { pgPool } from '../config/postgres.js';
import { SellerShop } from '../modules/account/entities/SellerShopEntity.js';
import { Product } from '../modules/product/product.model.js';
import { Service } from '../modules/services/services.model.js';
import { requireAuth } from '../modules/identity/index.js';
import { normalizeSpaceType } from '../modules/catalog/entities/sellerTaxonomy.js';
import { urlsConfig } from '../config/urls.config.js';
import { authConfig } from '../config/auth.config.js';

const router = express.Router();

const getInternalKey = () => {
  const rawKey = authConfig.internalServiceKeys?.seller || process.env.SELLER_INTERNAL_API_KEY || process.env.INTERNAL_SERVICE_KEY || 'openedtrade-internal-service-key-2026';
  return String(rawKey || '').replace(/^["']|["']$/g, '').trim();
};

const normalizeIdentifiers = (values = []) => {
  const identifiers = values
    .map((value) => (value == null ? '' : String(value).trim()))
    .filter(Boolean);
  return Array.from(new Set(identifiers));
};

const resolveSellerIdentifiers = async (auth = {}) => {
  const baseIdentifiers = normalizeIdentifiers([auth.seller_id, auth.user_id, auth.shop_id]);

  if (baseIdentifiers.length === 0) {
    return [];
  }

  const shops = await SellerShop.find(
    {
      $or: [
        { seller_id: { $in: baseIdentifiers } },
        { sellerId: { $in: baseIdentifiers } },
        { shop_id: { $in: baseIdentifiers } },
        { shopId: { $in: baseIdentifiers } }
      ]
    },
    { seller_id: 1, sellerId: 1, shop_id: 1, shopId: 1 }
  )
    .lean()
    .exec();

  const expandedIdentifiers = [
    ...baseIdentifiers,
    ...shops.flatMap((shop) => [shop?.seller_id, shop?.sellerId, shop?.shop_id, shop?.shopId])
  ];

  return normalizeIdentifiers(expandedIdentifiers);
};

// GET /api/seller/dashboard/stats
router.get('/stats', requireAuth, async (req, res, next) => {
  try {
    const sellerId = (req.auth.seller_id || req.auth.user_id).toString();
    const sellerIdentifiers = await resolveSellerIdentifiers(req.auth);

    // 1. Fetch shop profile info to identify commercial type (goods/services/hybrid)
    const shop = await SellerShop.findOne({
      $or: [
        { seller_id: sellerId },
        { sellerId },
        { shop_id: req.auth.shop_id },
        { shopId: req.auth.shop_id }
      ]
    }).lean().exec();

    const shopId = shop ? (shop.shop_id || shop.shopId) : null;
    const rawType = shop ? (shop.shop_type || shop.space_type || shop.spaceType || 'goods') : 'goods';
    const spaceType = normalizeSpaceType(rawType);

    // 2. Prepare parallel queries
    const queries = [];

    // Query 2.1: Products metrics (if applicable)
    let productsPromise = Promise.resolve({ total: 0, active: 0, inactive: 0 });
    if (shopId && (spaceType === 'goods' || spaceType === 'hybrid_seller')) {
      productsPromise = Promise.all([
        Product.countDocuments({ $or: [{ shop_id: shopId }, { shopId }] }),
        Product.countDocuments({ $or: [{ shop_id: shopId }, { shopId }], $or: [{ product_status: 'active' }, { status: 'active' }] })
      ]).then(([total, active]) => ({
        total,
        active,
        inactive: total - active
      }));
    }
    queries.push(productsPromise);

    // Query 2.2: Services metrics (if applicable)
    let servicesPromise = Promise.resolve({ total: 0, active: 0, inactive: 0 });
    if (shopId && (spaceType === 'services' || spaceType === 'hybrid_seller')) {
      servicesPromise = Promise.all([
        Service.countDocuments({ shopId }),
        Service.countDocuments({ shopId, status: 'active' })
      ]).then(([total, active]) => ({
        total,
        active,
        inactive: total - active
      }));
    }
    queries.push(servicesPromise);

    // Query 2.3: Reviews summary from buyer backend
    let reviewsPromise = Promise.resolve({ averageRating: 0, totalReviews: 0, ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } });
    if (shopId && (urlsConfig.backend?.buyer || process.env.BUYER_BACKEND_URL)) {
      const buyerUrl = (urlsConfig.backend?.buyer || process.env.BUYER_BACKEND_URL || 'http://localhost:5002').replace(/\/+$/, '');
      const url = `${buyerUrl}/api/internal/reviews/stats?shopId=${encodeURIComponent(shopId)}`;
      reviewsPromise = fetch(url, {
        headers: { 'x-internal-service-key': getInternalKey() }
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          const stats = json?.data?.stats || json?.data || {};
          return {
            averageRating: Number(stats.averageRating || 0),
            totalReviews: Number(stats.totalReviews || 0),
            ratingDistribution: stats.ratingBreakdown || stats.ratingDistribution || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
          };
        })
        .catch(() => ({ averageRating: 0, totalReviews: 0, ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } }));
    }
    queries.push(reviewsPromise);

    // Query 2.4: Postgres balance & earnings
    const dbEarningsPromise = pgPool.query(
      `SELECT SUM(amount) as total_earnings FROM seller_transactions
       WHERE seller_id = $1 AND amount > 0 AND status = 'completed'`,
      [sellerId]
    ).then((res) => parseFloat(res.rows[0]?.total_earnings || 0));
    queries.push(dbEarningsPromise);

    const dbDebitsPromise = pgPool.query(
      `SELECT SUM(ABS(amount)) as total_debits FROM seller_transactions
       WHERE seller_id = $1 AND amount < 0 AND status != 'failed'`,
      [sellerId]
    ).then((res) => parseFloat(res.rows[0]?.total_debits || 0));
    queries.push(dbDebitsPromise);

    // Query 2.5: Time-series earnings (last 30 days daily)
    const chartPromise = pgPool.query(
      `SELECT DATE_TRUNC('day', created_at) as date, SUM(amount) as amount, COUNT(*) as txn_count
       FROM seller_transactions
       WHERE seller_id = $1 AND amount > 0 AND status = 'completed'
         AND created_at >= NOW() - INTERVAL '30 days'
       GROUP BY DATE_TRUNC('day', created_at)
       ORDER BY date ASC`,
      [sellerId]
    ).then((res) => res.rows.map(row => ({
      date: new Date(row.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      earnings: parseFloat(row.amount || 0),
      count: parseInt(row.txn_count || 0, 10)
    })));
    queries.push(chartPromise);

    // Query 2.6: Recent financial ledger transactions
    const recentTxnsPromise = pgPool.query(
      `SELECT * FROM seller_transactions
       WHERE seller_id = $1
       ORDER BY created_at DESC LIMIT 5`,
      [sellerId]
    ).then((res) => res.rows);
    queries.push(recentTxnsPromise);

    const buyerBackendUrl = (urlsConfig.backend?.buyer || '').replace(/\/+$/, '');

    // Query 2.7: Escrow/Pending clearance stats from buyer backend
    let pendingClearancePromise = Promise.resolve(0);
    if (sellerIdentifiers.length > 0 && buyerBackendUrl) {
      const queryParams = new URLSearchParams({
        sellerIdentifiers: sellerIdentifiers.join(',')
      });
      const url = `${buyerBackendUrl}/api/internal/financials?${queryParams.toString()}`;
      pendingClearancePromise = fetch(url, {
        headers: { 'x-internal-service-key': getInternalKey() }
      })
        .then((res) => res.ok ? res.json() : null)
        .then((json) => json ? (parseFloat(json.data.pendingOrders || 0) + parseFloat(json.data.pendingBookings || 0)) : 0)
        .catch(() => 0);
    }
    queries.push(pendingClearancePromise);

    // Query 2.8: Order stats & recent orders from buyer backend (if goods seller)
    let ordersDataPromise = Promise.resolve({ stats: null, orders: [] });
    if (buyerBackendUrl && (spaceType === 'goods' || spaceType === 'hybrid_seller')) {
      const queryParams = new URLSearchParams({
        sellerId,
        page: '1',
        limit: '5'
      });
      if (sellerIdentifiers.length > 0) {
        queryParams.set('sellerIdentifiers', sellerIdentifiers.join(','));
      }
      const url = `${buyerBackendUrl}/api/internal/orders?${queryParams.toString()}`;
      ordersDataPromise = fetch(url, {
        headers: { 'x-internal-service-key': getInternalKey() }
      })
        .then((res) => res.ok ? res.json() : null)
        .then((json) => json ? { stats: json.data.stats, orders: json.data.orders } : { stats: null, orders: [] })
        .catch(() => ({ stats: null, orders: [] }));
    }
    queries.push(ordersDataPromise);

    // Query 2.9: Booking stats & recent bookings from buyer backend (if services seller)
    let bookingsDataPromise = Promise.resolve({ stats: null, bookings: [] });
    if (buyerBackendUrl && sellerIdentifiers.length > 0 && (spaceType === 'services' || spaceType === 'hybrid_seller')) {
      const queryParams = new URLSearchParams({
        sellerIdentifiers: sellerIdentifiers.join(','),
        page: '1',
        limit: '5'
      });
      const url = `${buyerBackendUrl}/api/internal/bookings?${queryParams.toString()}`;
      bookingsDataPromise = fetch(url, {
        headers: { 'x-internal-service-key': getInternalKey() }
      })
        .then((res) => res.ok ? res.json() : null)
        .then((json) => json ? { stats: json.data.stats, bookings: json.data.bookings } : { stats: null, bookings: [] })
        .catch(() => ({ stats: null, bookings: [] }));
    }
    queries.push(bookingsDataPromise);

    // 3. Resolve all promises concurrently
    const [
      productsStats,
      servicesStats,
      reviewsStats,
      totalEarnings,
      totalDebits,
      chartData,
      recentTransactions,
      pendingClearance,
      ordersData,
      bookingsData
    ] = await Promise.all(queries);

    const availableBalance = Math.max(0, totalEarnings - totalDebits);

    // 4. Send combined dashboard payload
    const resolvedShopName = shop ? (shop.shop_name || 'My Shop') : 'My Shop';
    const resolvedShopId = shop ? shop.shop_id : null;
    const resolvedSellerId = req.auth?.seller_id || req.auth?.user_id || sellerId;

    res.json({
      status: 'success',
      data: {
        spaceType,
        space_type: spaceType,
        shop_type: spaceType,
        shopType: spaceType,
        shop_name: resolvedShopName,
        shopName: resolvedShopName,
        spaceName: resolvedShopName,
        space_name: resolvedShopName,
        shop_id: resolvedShopId,
        shopId: resolvedShopId,
        seller_id: resolvedSellerId,
        sellerId: resolvedSellerId,
        products: productsStats,
        services: servicesStats,
        reviews: reviewsStats,
        financials: {
          totalEarnings,
          availableBalance,
          pendingClearance,
          chartData,
          recentTransactions
        },
        orders: ordersData,
        bookings: bookingsData
      }
    });

  } catch (error) {
    next(error);
  }
});

export default router;
