import express from 'express';
import { urlsConfig } from '../config/urls.config.js';
import { authConfig } from '../config/auth.config.js';
import { requireAuth } from '../modules/identity/index.js';
import { SellerShop } from '../modules/account/entities/SellerShopEntity.js';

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
  'refunded',
];

const getInternalKey = () => {
  const rawKey = authConfig.internalServiceKeys?.seller || process.env.SELLER_INTERNAL_API_KEY || process.env.INTERNAL_SERVICE_KEY || 'openedtrade-internal-service-key-2026';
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
        { sellerId: { $in: baseIdentifiers } },
        { shopId: { $in: baseIdentifiers } },
        { seller_id: { $in: baseIdentifiers } },
        { shop_id: { $in: baseIdentifiers } }
      ]
    },
    { sellerId: 1, shopId: 1, seller_id: 1, shop_id: 1 }
  )
    .lean()
    .exec();

  const expandedIdentifiers = [
    ...baseIdentifiers,
    ...shops.flatMap((shop) => [shop?.sellerId, shop?.shopId, shop?.seller_id, shop?.shop_id])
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

    const sellerId = (req.auth.seller_id || req.auth.user_id).toString();
    const sellerIdentifiers = await resolveSellerIdentifiers(req.auth);
    const queryParams = new URLSearchParams();
    queryParams.set('sellerId', sellerId);
    queryParams.set('seller_id', sellerId);
    if (sellerIdentifiers.length > 0) {
      queryParams.set('sellerIdentifiers', sellerIdentifiers.join(','));
      queryParams.set('seller_identifiers', sellerIdentifiers.join(','));
    }

    // Forward all parameters from the client query string
    Object.entries(req.query).forEach(([key, val]) => {
      if (val !== undefined && val !== null) {
        queryParams.set(key, String(val));
      }
    });

    const url = `${buyerBackendUrl}/api/internal/orders?${queryParams.toString()}`;

    let response;
    try {
      response = await fetch(url, {
        headers: {
          'x-internal-service-key': getInternalKey()
        }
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

    if (!response.ok) {
      const errText = await response.text();
      const statusCode = response.status === 401 || response.status === 403 ? 502 : response.status;
      return res.status(statusCode).json({
        status: 'error',
        message: `Failed to fetch orders from buyer backend: ${errText}`
      });
    }

    const resData = await response.json();

    res.json({
      status: 'success',
      data: resData.data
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

    const url = `${buyerBackendUrl}/api/internal/orders/${id}`;

    const response = await fetch(url, {
      headers: {
        'x-internal-service-key': getInternalKey()
      }
    });

    if (response.status === 404) {
      return res.status(404).json({ status: 'error', message: 'Order not found' });
    }

    if (!response.ok) {
      const errText = await response.text();
      const statusCode = response.status === 401 || response.status === 403 ? 502 : response.status;
      return res.status(statusCode).json({
        status: 'error',
        message: `Failed to fetch order from buyer backend: ${errText}`
      });
    }

    const resData = await response.json();

    // Security validation: verify order belongs to this seller
    const orderSellerId = resData.data?.order?.sellerId || resData.data?.order?.seller_id || resData.data?.order?.shopId || resData.data?.order?.shop_id;
    if (orderSellerId && sellerIdentifiers.length > 0 && !sellerIdentifiers.includes(orderSellerId)) {
      return res.status(403).json({ status: 'error', message: 'Forbidden: You do not own this order' });
    }

    res.json({
      status: 'success',
      data: resData.data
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
      return res.status(400).json({ status: 'error', message: `Invalid status "${status}". Allowed statuses: ${ORDER_STATUS_VALUES.join(', ')}` });
    }

    const sellerIdentifiers = await resolveSellerIdentifiers(req.auth);
    const sellerId = (req.auth.seller_id || req.auth.user_id).toString();

    // Verify order ownership before updating
    const checkUrl = `${buyerBackendUrl}/api/internal/orders/${id}`;
    const checkRes = await fetch(checkUrl, {
      headers: {
        'x-internal-service-key': getInternalKey()
      }
    });

    if (checkRes.status === 404) {
      return res.status(404).json({ status: 'error', message: 'Order not found' });
    }

    if (checkRes.ok) {
      const checkData = await checkRes.json();
      const orderSellerId = checkData.data?.order?.sellerId || checkData.data?.order?.seller_id || checkData.data?.order?.shopId || checkData.data?.order?.shop_id;
      if (orderSellerId && sellerIdentifiers.length > 0 && !sellerIdentifiers.includes(orderSellerId)) {
        return res.status(403).json({ status: 'error', message: 'Forbidden: You do not own this order' });
      }
    }

    const url = `${buyerBackendUrl}/api/internal/orders/${id}/status`;

    const response = await fetch(url, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-service-key': getInternalKey()
      },
      body: JSON.stringify({
        status: normalizedStatus,
        order_status: normalizedStatus,
        actor_type: 'seller',
        actorType: 'seller',
        changed_by: sellerId,
        changedBy: sellerId,
        seller_id: sellerId,
        sellerId: sellerId,
        message: message || notes || undefined,
      })
    });

    if (response.status === 404) {
      return res.status(404).json({ status: 'error', message: 'Order not found' });
    }

    if (!response.ok) {
      const errText = await response.text();
      let parsedErr = { message: errText };
      try {
        parsedErr = JSON.parse(errText);
      } catch {}
      return res.status(response.status).json({
        status: 'error',
        message: parsedErr.message || `Failed to update order status: ${errText}`
      });
    }

    const resData = await response.json();

    res.json({
      status: 'success',
      message: 'Order status updated successfully',
      data: resData.data
    });
  } catch (error) {
    next(error);
  }
});

export default router;
