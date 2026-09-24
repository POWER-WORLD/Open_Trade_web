import express from 'express';
import { urlsConfig } from '../config/urls.config.js';
import { authConfig } from '../config/auth.config.js';
import { requireAuth } from '../modules/identity/index.js';
import { SellerShop } from '../modules/account/entities/SellerShopEntity.js';

const router = express.Router();
const BOOKING_STATUS_VALUES = ['pending', 'confirmed', 'executor_assigned', 'in_progress', 'paused', 'completed', 'cancelled', 'failed'];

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

// GET /api/seller/bookings
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const buyerBackendUrl = (urlsConfig.backend?.buyer || '').replace(/\/+$/, '');
    if (!buyerBackendUrl) {
      return res.status(503).json({
        status: 'error',
        message: 'Buyer backend service URL is not configured.'
      });
    }

    const sellerIdentifiers = await resolveSellerIdentifiers(req.auth);

    if (sellerIdentifiers.length === 0) {
      return res.status(401).json({ status: 'error', message: 'Unauthorized: seller identity missing' });
    }

    const queryParams = new URLSearchParams();
    queryParams.set('sellerIdentifiers', sellerIdentifiers.join(','));

    // Forward all parameters from the client query string
    Object.entries(req.query).forEach(([key, val]) => {
      if (val !== undefined && val !== null) {
        queryParams.set(key, String(val));
      }
    });

    const url = `${buyerBackendUrl}/api/internal/bookings?${queryParams.toString()}`;

    let response;
    try {
      response = await fetch(url, {
        headers: {
          'x-internal-service-key': getInternalKey()
        }
      });
    } catch (networkErr) {
      console.warn('[Bookings Proxy] Buyer service unreachable:', networkErr.message);
      return res.json({
        status: 'success',
        data: {
          bookings: [],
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
      return res.status(response.status).json({
        status: 'error',
        message: `Failed to fetch bookings from buyer backend: ${errText}`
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

// GET /api/seller/bookings/:id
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

    if (sellerIdentifiers.length === 0) {
      return res.status(401).json({ status: 'error', message: 'Unauthorized: seller identity missing' });
    }

    const { id } = req.params;

    const url = `${buyerBackendUrl}/api/internal/bookings/${id}`;

    const response = await fetch(url, {
      headers: {
        'x-internal-service-key': getInternalKey()
      }
    });

    if (response.status === 404) {
      return res.status(404).json({ status: 'error', message: 'Booking not found' });
    }

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({
        status: 'error',
        message: `Failed to fetch booking from buyer backend: ${errText}`
      });
    }

    const resData = await response.json();

    // Security validation: verify booking belongs to this seller
    if (!sellerIdentifiers.includes(resData.data?.booking?.providerId)) {
      return res.status(403).json({ status: 'error', message: 'Forbidden: You do not own this booking' });
    }

    res.json({
      status: 'success',
      data: resData.data
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/seller/bookings/:id/status
router.patch('/:id/status', requireAuth, async (req, res, next) => {
  try {
    const buyerBackendUrl = (urlsConfig.backend?.buyer || '').replace(/\/+$/, '');
    if (!buyerBackendUrl) {
      return res.status(503).json({
        status: 'error',
        message: 'Buyer backend service URL is not configured.'
      });
    }

    const sellerIdentifiers = await resolveSellerIdentifiers(req.auth);

    if (sellerIdentifiers.length === 0) {
      return res.status(401).json({ status: 'error', message: 'Unauthorized: seller identity missing' });
    }

    const { id } = req.params;
    const { status } = req.body;

    if (!BOOKING_STATUS_VALUES.includes(normalizeStatus(status))) {
      return res.status(400).json({ status: 'error', message: 'Invalid status' });
    }

    const url = `${buyerBackendUrl}/api/internal/bookings/${id}/status`;

    const response = await fetch(url, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-service-key': getInternalKey()
      },
      body: JSON.stringify({ status })
    });

    if (response.status === 404) {
      return res.status(404).json({ status: 'error', message: 'Booking not found' });
    }

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({
        status: 'error',
        message: `Failed to update booking status on buyer backend: ${errText}`
      });
    }

    const resData = await response.json();

    res.json({
      status: 'success',
      message: 'Booking status updated',
      data: resData.data
    });
  } catch (error) {
    next(error);
  }
});

export default router;
