import express from 'express';
import { urlsConfig } from '../config/urls.config.js';
import { authConfig } from '../config/auth.config.js';
import { requireAuth } from '../modules/identity/index.js';
import { SellerShop } from '../modules/account/entities/SellerShopEntity.js';
import { fetchJsonWithTimeout } from '../utils/httpClient.js';
import { delCached } from '../utils/cacheService.js';

const router = express.Router();
const ORDER_STATUS_VALUES = [
  'pending',
  'confirmed',
  'processing',
  'packed',
  'pickup_requested',
  'shipped',
  'in_transit',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'returned',
  'refunded'
];

const getInternalKey = () => {
  const rawKey =
    authConfig.internalServiceKeys?.seller ||
    process.env.SELLER_INTERNAL_API_KEY ||
    process.env.INTERNAL_SERVICE_KEY ||
    'openedtrade-internal-service-key-2026';
  return String(rawKey || '').replace(/^["']|["']$/g, '').trim();
};

const normalizeStatus = (value) => String(value || '').trim().toLowerCase();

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
        { shop_id: { $in: baseIdentifiers } }
      ]
    },
    { seller_id: 1, shop_id: 1 }
  )
    .lean()
    .exec();

  const expandedIdentifiers = [
    ...baseIdentifiers,
    ...shops.flatMap((shop) => [shop?.seller_id, shop?.shop_id])
  ];

  return normalizeIdentifiers(expandedIdentifiers);
};

// GET /api/seller/orders
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const buyerBackendUrl = (urlsConfig.backend?.buyer || '').replace(/\/+$/, '');
    if (!buyerBackendUrl) {
      return res.status(503).json({
        status: 'error',
        message: 'Buyer backend service URL is not configured.'
      });
    }

    const seller_id = String(req.auth.seller_id ?? req.auth.user_id);
    const sellerIdentifiers = await resolveSellerIdentifiers(req.auth);
    const queryParams = new URLSearchParams();
    queryParams.set('seller_id', seller_id);
    if (sellerIdentifiers.length > 0) {
      queryParams.set('seller_identifiers', sellerIdentifiers.join(','));
    }

    Object.entries(req.query).forEach(([key, val]) => {
      if (val !== undefined && val !== null) {
        queryParams.set(key, String(val));
      }
    });

    const url = `${buyerBackendUrl}/api/internal/orders?${queryParams.toString()}`;

    let result;
    try {
      result = await fetchJsonWithTimeout(url, {
        method: 'GET',
        headers: {
          'x-internal-service-key': getInternalKey()
        },
        timeoutMs: 8000,
        retries: 1
      });
    } catch (networkErr) {
      console.warn('[Orders Proxy] Buyer service unreachable:', networkErr.message);
      return res.json({
        status: 'success',
        data: {
          orders: [],
          total: 0,
          page: Number(req.query.page) || 1,
          limit: Number(req.query.limit) || 10,
          pages: 0,
          warning: 'Buyer backend service is currently unreachable'
        }
      });
    }

    if (!result.ok) {
      const statusCode = result.status === 401 || result.status === 403 ? 502 : result.status;
      return res.status(statusCode).json({
        status: 'error',
        message: `Failed to fetch orders from buyer backend: ${result.text}`
      });
    }

    res.json({
      status: 'success',
      data: result.data?.data
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/seller/orders/:id
router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const buyerBackendUrl = (urlsConfig.backend?.buyer || '').replace(/\/+$/, '');
    if (!buyerBackendUrl) {
      return res.status(503).json({
        status: 'error',
        message: 'Buyer backend service URL is not configured.'
      });
    }

    const sellerIdentifiers = await resolveSellerIdentifiers(req.auth);
    const { id } = req.params;
    const url = `${buyerBackendUrl}/api/internal/orders/${encodeURIComponent(id)}`;

    let result;
    try {
      result = await fetchJsonWithTimeout(url, {
        method: 'GET',
        headers: {
          'x-internal-service-key': getInternalKey()
        },
        timeoutMs: 8000,
        retries: 1
      });
    } catch (networkErr) {
      const statusCode = networkErr?.code === 'CIRCUIT_OPEN' ? 503 : 504;
      return res.status(statusCode).json({
        status: 'error',
        message: `Buyer backend unavailable: ${networkErr.message}`
      });
    }

    if (result.status === 404) {
      return res.status(404).json({ status: 'error', message: 'Order not found' });
    }

    if (!result.ok) {
      const statusCode = result.status === 401 || result.status === 403 ? 502 : result.status;
      return res.status(statusCode).json({
        status: 'error',
        message: `Failed to fetch order from buyer backend: ${result.text}`
      });
    }

    const order_seller_id = result.data?.data?.order?.seller_id ?? result.data?.data?.order?.shop_id;
    if (order_seller_id && sellerIdentifiers.length > 0 && !sellerIdentifiers.includes(order_seller_id)) {
      return res.status(403).json({ status: 'error', message: 'Forbidden: You do not own this order' });
    }

    res.json({
      status: 'success',
      data: result.data?.data
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/seller/orders/:id/status
router.patch('/:id/status', requireAuth, async (req, res, next) => {
  try {
    const buyerBackendUrl = (urlsConfig.backend?.buyer || '').replace(/\/+$/, '');
    if (!buyerBackendUrl) {
      return res.status(503).json({
        status: 'error',
        message: 'Buyer backend service URL is not configured.'
      });
    }

    const { id } = req.params;
    const { status, message, notes } = req.body;

    const normalizedStatus = normalizeStatus(status);
    if (!ORDER_STATUS_VALUES.includes(normalizedStatus)) {
      return res.status(400).json({
        status: 'error',
        message: `Invalid status "${status}". Allowed statuses: ${ORDER_STATUS_VALUES.join(', ')}`
      });
    }

    const sellerIdentifiers = await resolveSellerIdentifiers(req.auth);
    const seller_id = String(req.auth.seller_id ?? req.auth.user_id);

    const checkUrl = `${buyerBackendUrl}/api/internal/orders/${encodeURIComponent(id)}`;
    let checkRes;
    try {
      checkRes = await fetchJsonWithTimeout(checkUrl, {
        method: 'GET',
        headers: {
          'x-internal-service-key': getInternalKey()
        },
        timeoutMs: 8000,
        retries: 1
      });
    } catch (networkErr) {
      const statusCode = networkErr?.code === 'CIRCUIT_OPEN' ? 503 : 504;
      return res.status(statusCode).json({
        status: 'error',
        message: `Buyer backend unavailable: ${networkErr.message}`
      });
    }

    if (checkRes.status === 404) {
      return res.status(404).json({ status: 'error', message: 'Order not found' });
    }

    if (checkRes.ok) {
      const order_seller_id = checkRes.data?.data?.order?.seller_id ?? checkRes.data?.data?.order?.shop_id;
      if (order_seller_id && sellerIdentifiers.length > 0 && !sellerIdentifiers.includes(order_seller_id)) {
        return res.status(403).json({ status: 'error', message: 'Forbidden: You do not own this order' });
      }
    }

    const url = `${buyerBackendUrl}/api/internal/orders/${encodeURIComponent(id)}/status`;
    let updateRes;
    try {
      updateRes = await fetchJsonWithTimeout(url, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-internal-service-key': getInternalKey()
        },
        body: JSON.stringify({
          order_status: normalizedStatus,
          actor_type: 'seller',
          changed_by: seller_id,
          seller_id,
          message: message || notes || undefined
        }),
        timeoutMs: 8000,
        retries: 0
      });
    } catch (networkErr) {
      const statusCode = networkErr?.code === 'CIRCUIT_OPEN' ? 503 : 504;
      return res.status(statusCode).json({
        status: 'error',
        message: `Buyer backend unavailable: ${networkErr.message}`
      });
    }

    if (updateRes.status === 404) {
      return res.status(404).json({ status: 'error', message: 'Order not found' });
    }

    if (!updateRes.ok) {
      return res.status(updateRes.status).json({
        status: 'error',
        message: updateRes.data?.message || `Failed to update order status: ${updateRes.text}`
      });
    }

    if (seller_id) {
      await delCached(`seller1:v1:dashboard:seller:${seller_id}`).catch(() => {});
    }

    res.json({
      status: 'success',
      message: 'Order status updated successfully',
      data: updateRes.data?.data
    });
  } catch (error) {
    next(error);
  }
});

export default router;
