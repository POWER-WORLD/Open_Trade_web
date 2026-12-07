import express from 'express';
import { pgPool } from '../config/postgres.js';
import { SellerShop } from '../modules/account/entities/SellerShopEntity.js';
import { Product } from '../modules/product/product.model.js';
import { Service } from '../modules/services/services.model.js';
import { requireAuth } from '../modules/identity/index.js';
import { normalizeSpaceType } from '../modules/catalog/entities/sellerTaxonomy.js';
import { urlsConfig } from '../config/urls.config.js';
import { authConfig } from '../config/auth.config.js';
import { fetchJsonWithTimeout } from '../utils/httpClient.js';
import { withCache } from '../utils/cacheService.js';

const router = express.Router();

const getInternalKey = () => {
  const rawKey =
    authConfig.internalServiceKeys?.seller ||
    process.env.SELLER_INTERNAL_API_KEY ||
    process.env.INTERNAL_SERVICE_KEY ||
    'openedtrade-internal-service-key-2026';
  return String(rawKey || '').replace(/^["']|["']$/g, '').trim();
};

const normalizeIdentifiers = (values = []) => {
  const identifiers = values
    .map((value) => (value == null ? '' : String(value).trim()))
    .filter(Boolean);
  return Array.from(new Set(identifiers));
};

const resolveSellerShopAndIdentifiers = async (auth = {}, seller_id) => {
  const baseIdentifiers = normalizeIdentifiers([auth.seller_id, auth.user_id, auth.shop_id, seller_id]);

  if (baseIdentifiers.length === 0) {
    return { sellerIdentifiers: [], shop: null };
  }

  const shops = await SellerShop.find(
    {
      $or: [
        { seller_id: { $in: baseIdentifiers } },
        { shop_id: { $in: baseIdentifiers } }
      ]
    },
    { seller_id: 1, shop_id: 1, shop_name: 1, shop_type: 1, space_type: 1 }
  )
    .lean()
    .exec();

  const expandedIdentifiers = [
    ...baseIdentifiers,
    ...shops.flatMap((s) => [s?.seller_id, s?.shop_id])
  ];

  const primaryShop =
    shops.find((s) => s.seller_id === seller_id || (auth.shop_id && s.shop_id === auth.shop_id)) ||
    shops[0] ||
    null;

  return {
    sellerIdentifiers: normalizeIdentifiers(expandedIdentifiers),
    shop: primaryShop
  };
};

// GET /api/seller/dashboard/stats
router.get('/stats', requireAuth, async (req, res, next) => {
  try {
    res.setHeader('Cache-Control', 'private, no-store');

    const seller_id = String(req.auth.seller_id ?? req.auth.user_id);

    const payload = await withCache(`seller1:v1:dashboard:seller:${seller_id}`, 30, async () => {
      const { sellerIdentifiers, shop } = await resolveSellerShopAndIdentifiers(req.auth, seller_id);

      const shop_id = shop ? shop.shop_id : null;
      const rawType = shop ? (shop.shop_type || shop.space_type || 'goods') : 'goods';
      const spaceType = normalizeSpaceType(rawType);
      const buyerBackendUrl = (urlsConfig.backend?.buyer || process.env.BUYER_BACKEND_URL || '').replace(/\/+$/, '');
      const internalHeaders = { 'x-internal-service-key': getInternalKey() };

      const productsPromise =
        shop_id && (spaceType === 'goods' || spaceType === 'hybrid_seller')
          ? Promise.all([
              Product.countDocuments({ shop_id }),
              Product.countDocuments({ shop_id, product_status: 'active' })
            ]).then(([total, active]) => ({
              total,
              active,
              inactive: total - active
            }))
          : Promise.resolve({ total: 0, active: 0, inactive: 0 });

      const servicesPromise =
        shop_id && (spaceType === 'services' || spaceType === 'hybrid_seller')
          ? Promise.all([
              Service.countDocuments({ provider_id: shop_id }),
              Service.countDocuments({ provider_id: shop_id, service_status: 'active' })
            ]).then(([total, active]) => ({
              total,
              active,
              inactive: total - active
            }))
          : Promise.resolve({ total: 0, active: 0, inactive: 0 });

      const reviewsPromise =
        shop_id && buyerBackendUrl
          ? fetchJsonWithTimeout(
              `${buyerBackendUrl}/api/internal/reviews/stats?shop_id=${encodeURIComponent(shop_id)}`,
              { method: 'GET', headers: internalHeaders, timeoutMs: 8000, retries: 1 }
            )
              .then((r) => (r.ok ? r.data : null))
              .then((json) => {
                const stats = json?.data?.stats || json?.data || {};
                return {
                  averageRating: Number(stats.averageRating || 0),
                  totalReviews: Number(stats.totalReviews || 0),
                  ratingDistribution: stats.ratingBreakdown || stats.ratingDistribution || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
                };
              })
              .catch(() => ({ averageRating: 0, totalReviews: 0, ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } }))
          : Promise.resolve({ averageRating: 0, totalReviews: 0, ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } });

      const dbSummaryPromise = pgPool
        .query(
          `SELECT
             COALESCE(SUM(amount) FILTER (WHERE amount > 0 AND status = 'completed'), 0) AS total_earnings,
             COALESCE(SUM(ABS(amount)) FILTER (WHERE amount < 0 AND status != 'failed'), 0) AS total_debits
           FROM seller_transactions
           WHERE seller_id = $1`,
          [seller_id]
        )
        .then((r) => ({
          totalEarnings: parseFloat(r.rows[0]?.total_earnings || 0),
          totalDebits: parseFloat(r.rows[0]?.total_debits || 0)
        }));

      const chartPromise = pgPool
        .query(
          `SELECT DATE_TRUNC('day', created_at) as date, SUM(amount) as amount, COUNT(*) as txn_count
           FROM seller_transactions
           WHERE seller_id = $1 AND amount > 0 AND status = 'completed'
             AND created_at >= NOW() - INTERVAL '30 days'
           GROUP BY DATE_TRUNC('day', created_at)
           ORDER BY date ASC`,
          [seller_id]
        )
        .then((r) =>
          r.rows.map((row) => ({
            date: new Date(row.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            earnings: parseFloat(row.amount || 0),
            count: parseInt(row.txn_count || 0, 10)
          }))
        );

      const recentTxnsPromise = pgPool
        .query(
          `SELECT transaction_id, seller_id, amount, type, reference_id, status, description, created_at
           FROM seller_transactions
           WHERE seller_id = $1
           ORDER BY created_at DESC LIMIT 5`,
          [seller_id]
        )
        .then((r) => r.rows);

      const pendingClearancePromise =
        sellerIdentifiers.length > 0 && buyerBackendUrl
          ? fetchJsonWithTimeout(
              `${buyerBackendUrl}/api/internal/financials?${new URLSearchParams({
                seller_identifiers: sellerIdentifiers.join(',')
              }).toString()}`,
              { method: 'GET', headers: internalHeaders, timeoutMs: 8000, retries: 1 }
            )
              .then((r) => (r.ok ? r.data : null))
              .then((json) =>
                json ? parseFloat(json.data?.pendingOrders || 0) + parseFloat(json.data?.pendingBookings || 0) : 0
              )
              .catch(() => 0)
          : Promise.resolve(0);

      const ordersDataPromise =
        buyerBackendUrl && (spaceType === 'goods' || spaceType === 'hybrid_seller')
          ? fetchJsonWithTimeout(
              `${buyerBackendUrl}/api/internal/orders?${new URLSearchParams({
                seller_id,
                page: '1',
                limit: '5',
                ...(sellerIdentifiers.length > 0 ? { seller_identifiers: sellerIdentifiers.join(',') } : {})
              }).toString()}`,
              { method: 'GET', headers: internalHeaders, timeoutMs: 8000, retries: 1 }
            )
              .then((r) => (r.ok ? r.data : null))
              .then((json) => (json ? { stats: json.data?.stats, orders: json.data?.orders } : { stats: null, orders: [] }))
              .catch(() => ({ stats: null, orders: [] }))
          : Promise.resolve({ stats: null, orders: [] });

      const bookingsDataPromise =
        buyerBackendUrl && sellerIdentifiers.length > 0 && (spaceType === 'services' || spaceType === 'hybrid_seller')
          ? fetchJsonWithTimeout(
              `${buyerBackendUrl}/api/internal/bookings?${new URLSearchParams({
                seller_identifiers: sellerIdentifiers.join(','),
                page: '1',
                limit: '5'
              }).toString()}`,
              { method: 'GET', headers: internalHeaders, timeoutMs: 8000, retries: 1 }
            )
              .then((r) => (r.ok ? r.data : null))
              .then((json) => (json ? { stats: json.data?.stats, bookings: json.data?.bookings } : { stats: null, bookings: [] }))
              .catch(() => ({ stats: null, bookings: [] }))
          : Promise.resolve({ stats: null, bookings: [] });

      const [
        productsStats,
        servicesStats,
        reviewsStats,
        dbSummary,
        chartData,
        recentTransactions,
        pendingClearance,
        ordersData,
        bookingsData
      ] = await Promise.all([
        productsPromise,
        servicesPromise,
        reviewsPromise,
        dbSummaryPromise,
        chartPromise,
        recentTxnsPromise,
        pendingClearancePromise,
        ordersDataPromise,
        bookingsDataPromise
      ]);

      const availableBalance = Math.max(0, (Number(dbSummary.totalEarnings) || 0) - (Number(dbSummary.totalDebits) || 0));
      const safePendingClearance = Number.isFinite(Number(pendingClearance)) ? Number(pendingClearance) : 0;

      const normalizedOrders = Array.isArray(ordersData?.orders)
        ? ordersData.orders.map((o) => ({
            ...o,
            order_total_amount: Number(o.order_total_amount ?? 0),
            order_currency: o.order_currency || 'INR',
            order_payment_method: o.order_payment_method || 'cod',
            order_payment_status: o.order_payment_status || 'pending',
            order_created_at: o.order_created_at || o.created_at || new Date().toISOString()
          }))
        : [];

      const normalizedBookings = Array.isArray(bookingsData?.bookings)
        ? bookingsData.bookings.map((b) => ({
            ...b,
            price: Number(b.price ?? b.booking_price ?? 0),
            booking_price: Number(b.booking_price ?? b.price ?? 0),
            currency: b.currency || 'INR',
            payment_status: b.payment_status || 'pending',
            booking_created_at: b.booking_created_at || b.created_at || new Date().toISOString()
          }))
        : [];

      return {
        status: 'success',
        data: {
          space_type: spaceType,
          shop_type: spaceType,
          shop_name: shop?.shop_name ?? 'My Shop',
          shop_id: shop?.shop_id ?? null,
          seller_id: req.auth?.seller_id ?? seller_id,
          products: productsStats,
          services: servicesStats,
          reviews: reviewsStats,
          financials: {
            totalEarnings: Number(dbSummary.totalEarnings) || 0,
            availableBalance,
            pendingClearance: safePendingClearance,
            chartData,
            recentTransactions
          },
          orders: {
            stats: ordersData?.stats || null,
            orders: normalizedOrders
          },
          bookings: {
            stats: bookingsData?.stats || null,
            bookings: normalizedBookings
          }
        }
      };
    });

    res.json(payload);
  } catch (error) {
    next(error);
  }
});

export default router;
