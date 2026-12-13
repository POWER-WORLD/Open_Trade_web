import express from 'express';
import { urlsConfig } from '../config/urls.config.js';
import { authConfig } from '../config/auth.config.js';
import { requireAuth } from '../modules/identity/index.js';
import { SellerShop } from '../modules/account/entities/SellerShopEntity.js';
import { fetchJsonWithTimeout } from '../utils/httpClient.js';
import { delCached } from '../utils/cacheService.js';

const router = express.Router();
const DELIVERY_BACKEND_URL = (urlsConfig.backend?.delivery || process.env.DELIVERY_BACKEND_URL || 'http://localhost:5003').replace(/\/+$/, '');

function getDeliveryInternalKey() {
  const rawKey =
    authConfig.internalServiceKeys?.delivery ||
    process.env.DELIVERY_INTERNAL_API_KEY ||
    process.env.INTERNAL_SERVICE_KEY ||
    'openedtrade-internal-service-key-2026';
  return String(rawKey || '').replace(/^["']|["']$/g, '').trim();
}

async function fetchServiceAssignmentsMap(shopId) {
  const assignmentMap = new Map();
  if (!shopId) return assignmentMap;
  try {
    const qs = new URLSearchParams({ shop_id: String(shopId), limit: '200' }).toString();
    const res = await fetchJsonWithTimeout(`${DELIVERY_BACKEND_URL}/api/internal/workforce/service/assignments?${qs}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-service-key': getDeliveryInternalKey()
      },
      timeoutMs: 4000,
      retries: 0
    });
    const list = res.ok ? (res.data?.data?.assignments || []) : [];
    for (const asg of list) {
      const bid = String(asg.booking_id || asg.requestId || '').trim();
      const status = String(asg.assignment_status || asg.status || '').toLowerCase();
      if (bid && !['cancelled', 'rejected'].includes(status) && !assignmentMap.has(bid)) {
        assignmentMap.set(bid, {
          assignment_id: asg.assignment_id || asg.assignmentId || null,
          executor_id: asg.executor_id || asg.employeeId || null,
          executor_name: asg.worker_name || null,
          executor_phone: asg.worker_phone || null,
          assignment_status: status || null
        });
      }
    }
  } catch {
    // Non-fatal: bookings still return cleanly when assignment service is unreachable
  }
  return assignmentMap;
}

function enrichBooking(booking, assignmentMap) {
  if (!booking) return booking;
  const asg = assignmentMap.get(String(booking.booking_id || '')) || null;
  return {
    ...booking,
    buyer_full_name: booking.buyer_full_name || 'Customer',
    buyer_email: booking.buyer_email || '',
    buyer_phone_number: booking.buyer_phone_number || '',
    currency: booking.currency || 'INR',
    booking_price: Number(booking.booking_price ?? booking.price ?? 0),
    price: Number(booking.price ?? booking.booking_price ?? 0),
    booking_status: booking.booking_status || booking.status || 'pending',
    executor_id: asg?.executor_id || booking.executor_id || null,
    executor_name: asg?.executor_name || booking.executor_name || null,
    executor_phone: asg?.executor_phone || booking.executor_phone || null,
    assignment_id: asg?.assignment_id || booking.assignment_id || null,
    assignment_status: asg?.assignment_status || booking.assignment_status || null
  };
}
const BOOKING_STATUS_VALUES = [
  'pending',
  'confirmed',
  'executor_assigned',
  'in_progress',
  'paused',
  'completed',
  'cancelled',
  'failed'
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
    queryParams.set('seller_identifiers', sellerIdentifiers.join(','));

    Object.entries(req.query).forEach(([key, val]) => {
      if (val !== undefined && val !== null) {
        queryParams.set(key, String(val));
      }
    });

    const url = `${buyerBackendUrl}/api/internal/bookings?${queryParams.toString()}`;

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

    if (!result.ok) {
      return res.status(result.status).json({
        status: 'error',
        message: `Failed to fetch bookings from buyer backend: ${result.text}`
      });
    }

    const shopId = req.auth?.shop_id || sellerIdentifiers[0] || '';
    const assignmentMap = await fetchServiceAssignmentsMap(shopId);
    const payloadData = result.data?.data || {};
    const bookings = Array.isArray(payloadData.bookings)
      ? payloadData.bookings.map((b) => enrichBooking(b, assignmentMap))
      : [];

    res.json({
      status: 'success',
      data: {
        ...payloadData,
        bookings
      }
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
    const url = `${buyerBackendUrl}/api/internal/bookings/${encodeURIComponent(id)}`;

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
      return res.status(404).json({ status: 'error', message: 'Booking not found' });
    }

    if (!result.ok) {
      return res.status(result.status).json({
        status: 'error',
        message: `Failed to fetch booking from buyer backend: ${result.text}`
      });
    }

    const booking = result.data?.data?.booking;
    const booking_provider_id = booking?.provider_id || booking?.seller_id;
    if (!sellerIdentifiers.includes(booking_provider_id)) {
      return res.status(403).json({ status: 'error', message: 'Forbidden: You do not own this booking' });
    }

    const shopId = req.auth?.shop_id || booking_provider_id || '';
    const assignmentMap = await fetchServiceAssignmentsMap(shopId);

    res.json({
      status: 'success',
      data: {
        ...(result.data?.data || {}),
        booking: enrichBooking(booking, assignmentMap)
      }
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

    const url = `${buyerBackendUrl}/api/internal/bookings/${encodeURIComponent(id)}/status`;

    let result;
    try {
      result = await fetchJsonWithTimeout(url, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-internal-service-key': getInternalKey()
        },
        body: JSON.stringify({ status }),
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

    if (result.status === 404) {
      return res.status(404).json({ status: 'error', message: 'Booking not found' });
    }

    if (!result.ok) {
      return res.status(result.status).json({
        status: 'error',
        message: `Failed to update booking status on buyer backend: ${result.text}`
      });
    }

    const seller_id = String(req.auth?.seller_id ?? req.auth?.user_id ?? '');
    if (seller_id) {
      await delCached(`seller1:v1:dashboard:seller:${seller_id}`).catch(() => {});
    }

    res.json({
      status: 'success',
      message: 'Booking status updated',
      data: result.data?.data
    });
  } catch (error) {
    next(error);
  }
});

export default router;
