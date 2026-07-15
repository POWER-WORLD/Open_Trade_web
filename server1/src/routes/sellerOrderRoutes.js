import express from 'express';
import { urlsConfig } from '../config/urls.config.js';
import { authConfig } from '../config/auth.config.js';
import { requireAuth } from '../modules/identity/index.js';

const router = express.Router();
const ORDER_STATUS_VALUES = ['pending', 'confirmed', 'processing', 'packed', 'pickup_requested', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'returned', 'refunded'];

const normalizeStatus = (value) => String(value || '').trim().toLowerCase();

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
    const queryParams = new URLSearchParams();
    queryParams.set('sellerId', sellerId);

    // Forward all parameters from the client query string
    Object.entries(req.query).forEach(([key, val]) => {
      if (val !== undefined && val !== null) {
        queryParams.set(key, String(val));
      }
    });

    const url = `${buyerBackendUrl}/api/internal/orders?${queryParams.toString()}`;

    const response = await fetch(url, {
      headers: {
        'x-internal-service-key': authConfig.internalServiceKeys.seller
      }
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({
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

    const sellerId = (req.auth.seller_id || req.auth.user_id).toString();
    const { id } = req.params;

    const url = `${buyerBackendUrl}/api/internal/orders/${id}`;

    const response = await fetch(url, {
      headers: {
        'x-internal-service-key': authConfig.internalServiceKeys.seller
      }
    });

    if (response.status === 404) {
      return res.status(404).json({ status: 'error', message: 'Order not found' });
    }

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({
        status: 'error',
        message: `Failed to fetch order from buyer backend: ${errText}`
      });
    }

    const resData = await response.json();

    // Security validation: verify order belongs to this seller
    if (resData.data?.order?.sellerId !== sellerId) {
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

    const sellerId = (req.auth.seller_id || req.auth.user_id).toString();
    const { id } = req.params;
    const { status } = req.body;

    if (!ORDER_STATUS_VALUES.includes(normalizeStatus(status))) {
      return res.status(400).json({ status: 'error', message: 'Invalid status' });
    }

    const url = `${buyerBackendUrl}/api/internal/orders/${id}/status`;

    const response = await fetch(url, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-service-key': authConfig.internalServiceKeys.seller
      },
      body: JSON.stringify({ status })
    });

    if (response.status === 404) {
      return res.status(404).json({ status: 'error', message: 'Order not found' });
    }

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({
        status: 'error',
        message: `Failed to update order status on buyer backend: ${errText}`
      });
    }

    const resData = await response.json();

    res.json({
      status: 'success',
      message: 'Order status updated',
      data: resData.data
    });
  } catch (error) {
    next(error);
  }
});

export default router;
