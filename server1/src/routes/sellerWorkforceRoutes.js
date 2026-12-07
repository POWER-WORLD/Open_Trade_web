/**
 * Seller Workforce Routes
 * Routes: /api/seller/workforce/*
 * Validates seller JWT via canonical requireAuth, then proxies to server4 (admin backend).
 */

import express from 'express';
import { requireAuth } from '../modules/identity/index.js';
import { urlsConfig } from '../config/urls.config.js';
import { fetchJsonWithTimeout } from '../utils/httpClient.js';

const router = express.Router();

const ADMIN_BACKEND_URL = (urlsConfig.backend?.admin || process.env.ADMIN_BACKEND_URL || 'http://localhost:5004').replace(/\/+$/, '');
const ADMIN_SECRET_KEY = process.env.ADMIN_SECRET_KEY || 'workforce-control-secret-key-2024';

router.use(requireAuth, (req, res, next) => {
  req.seller = req.auth;
  next();
});

async function proxyToAdminBackend(adminPath, method, queryOverrides, body) {
  const query = new URLSearchParams(
    Object.fromEntries(Object.entries(queryOverrides || {}).filter(([, v]) => v !== undefined && v !== null && v !== ''))
  );
  const qs = query.toString() ? `?${query.toString()}` : '';
  const url = `${ADMIN_BACKEND_URL}${adminPath}${qs}`;
  const init = {
    method,
    headers: {
      'Content-Type': 'application/json',
      'x-admin-secret': ADMIN_SECRET_KEY
    },
    timeoutMs: 8000,
    retries: method === 'GET' ? 1 : 0
  };
  if (body && method !== 'GET') {
    init.body = JSON.stringify(body);
  }
  const { status, data } = await fetchJsonWithTimeout(url, init);
  return { status, data };
}

function hasShopMismatch(payload, sellerShopId) {
  if (!sellerShopId || !payload || typeof payload !== 'object') {
    return false;
  }
  const record = payload.data?.agent || payload.data?.executor || payload.data?.application || payload.data || payload;
  const recordShopId = record?.shop_id ? String(record.shop_id).trim() : '';
  return Boolean(recordShopId && recordShopId !== sellerShopId);
}

// --- Delivery Fleet ---

router.get('/delivery/agents', async (req, res) => {
  try {
    const shop_id = String(req.seller.shop_id || '');
    const { page, limit, q, status, region } = req.query;
    const { status: s, data } = await proxyToAdminBackend('/admin/delivery/agents', 'GET', { page, limit, q, status, region, shop_id });
    return res.status(s).json(data);
  } catch (e) {
    return res.status(e?.code === 'CIRCUIT_OPEN' ? 503 : 500).json({ success: false, message: 'Failed to fetch delivery agents.', data: null, error: String(e?.message || e) });
  }
});

router.get('/delivery/agents/:employee_id', async (req, res) => {
  try {
    const shop_id = String(req.seller.shop_id || '');
    const { status: s, data } = await proxyToAdminBackend(`/admin/delivery/agents/${encodeURIComponent(req.params.employee_id)}`, 'GET', { shop_id });
    if (s < 400 && hasShopMismatch(data, shop_id)) {
      return res.status(403).json({ success: false, message: 'Forbidden: delivery agent belongs to another shop.', data: null, error: null });
    }
    return res.status(s).json(data);
  } catch (e) {
    return res.status(e?.code === 'CIRCUIT_OPEN' ? 503 : 500).json({ success: false, message: 'Failed to fetch delivery agent.', data: null, error: String(e?.message || e) });
  }
});

router.get(['/delivery/applications', '/delivery/applications/pending'], async (req, res) => {
  try {
    const shop_id = String(req.seller.shop_id || '');
    const { page, limit, city, delivery_vehicle_type, status, q } = req.query;
    const { status: s, data } = await proxyToAdminBackend('/admin/delivery/applications', 'GET', { page, limit, city, delivery_vehicle_type, status, q, shop_id });
    return res.status(s).json(data);
  } catch (e) {
    return res.status(e?.code === 'CIRCUIT_OPEN' ? 503 : 500).json({ success: false, message: 'Failed to fetch delivery applications.', data: null, error: String(e?.message || e) });
  }
});

router.get('/delivery/applications/:application_id', async (req, res) => {
  try {
    const shop_id = String(req.seller.shop_id || '');
    const { status: s, data } = await proxyToAdminBackend(`/admin/delivery/applications/${encodeURIComponent(req.params.application_id)}`, 'GET', { shop_id });
    if (s < 400 && hasShopMismatch(data, shop_id)) {
      return res.status(403).json({ success: false, message: 'Forbidden: application belongs to another shop.', data: null, error: null });
    }
    return res.status(s).json(data);
  } catch (e) {
    return res.status(e?.code === 'CIRCUIT_OPEN' ? 503 : 500).json({ success: false, message: 'Failed to fetch application.', data: null, error: String(e?.message || e) });
  }
});

router.patch('/delivery/applications/:application_id/approve', async (req, res) => {
  try {
    const shop_id = String(req.seller.shop_id ?? '');
    const seller_id = String(req.seller.seller_id ?? '');
    const { status: s, data } = await proxyToAdminBackend(
      `/admin/delivery/applications/${encodeURIComponent(req.params.application_id)}/approve`,
      'PATCH',
      {},
      { ...req.body, shop_id, seller_id }
    );
    return res.status(s).json(data);
  } catch (e) {
    return res.status(e?.code === 'CIRCUIT_OPEN' ? 503 : 500).json({ success: false, message: 'Failed to approve delivery application.', data: null, error: String(e?.message || e) });
  }
});

router.patch('/delivery/applications/:application_id/reject', async (req, res) => {
  try {
    const shop_id = String(req.seller.shop_id ?? '');
    const seller_id = String(req.seller.seller_id ?? '');
    const { status: s, data } = await proxyToAdminBackend(
      `/admin/delivery/applications/${encodeURIComponent(req.params.application_id)}/reject`,
      'PATCH',
      {},
      { ...req.body, shop_id, seller_id }
    );
    return res.status(s).json(data);
  } catch (e) {
    return res.status(e?.code === 'CIRCUIT_OPEN' ? 503 : 500).json({ success: false, message: 'Failed to reject delivery application.', data: null, error: String(e?.message || e) });
  }
});

router.patch('/delivery/applications/:application_id/resubmission', async (req, res) => {
  try {
    const shop_id = String(req.seller.shop_id ?? '');
    const seller_id = String(req.seller.seller_id ?? '');
    const { status: s, data } = await proxyToAdminBackend(
      `/admin/delivery/applications/${encodeURIComponent(req.params.application_id)}/resubmission`,
      'PATCH',
      {},
      { ...req.body, shop_id, seller_id }
    );
    return res.status(s).json(data);
  } catch (e) {
    return res.status(e?.code === 'CIRCUIT_OPEN' ? 503 : 500).json({ success: false, message: 'Failed to request resubmission for delivery application.', data: null, error: String(e?.message || e) });
  }
});

router.post('/delivery/applications', async (req, res) => {
  try {
    const shop_id = String(req.seller.shop_id ?? '');
    const seller_id = String(req.seller.seller_id ?? '');
    const { status: s, data } = await proxyToAdminBackend('/admin/applications/delivery-agent', 'POST', {}, { ...req.body, shop_id, seller_id });
    return res.status(s).json(data);
  } catch (e) {
    return res.status(e?.code === 'CIRCUIT_OPEN' ? 503 : 500).json({ success: false, message: 'Failed to submit delivery application.', data: null, error: String(e?.message || e) });
  }
});

router.get('/delivery/assignments', async (req, res) => {
  try {
    const shop_id = String(req.seller.shop_id || '');
    const { page, limit, status, employee_id } = req.query;
    const { status: s, data } = await proxyToAdminBackend('/admin/delivery/assignments', 'GET', { page, limit, status, employee_id, shop_id });
    return res.status(s).json(data);
  } catch (e) {
    return res.status(e?.code === 'CIRCUIT_OPEN' ? 503 : 500).json({ success: false, message: 'Failed to fetch delivery assignments.', data: null, error: String(e?.message || e) });
  }
});

router.post('/delivery/assignments', async (req, res) => {
  try {
    const shop_id = String(req.seller.shop_id ?? '');
    const seller_id = String(req.seller.seller_id ?? '');
    const { status: s, data } = await proxyToAdminBackend('/admin/delivery/assignments', 'POST', {}, { ...req.body, shop_id, seller_id });
    return res.status(s).json(data);
  } catch (e) {
    return res.status(e?.code === 'CIRCUIT_OPEN' ? 503 : 500).json({ success: false, message: 'Failed to create delivery assignment.', data: null, error: String(e?.message || e) });
  }
});

router.get('/delivery/analytics', async (req, res) => {
  try {
    const shop_id = String(req.seller.shop_id || '');
    const { status: s, data } = await proxyToAdminBackend('/admin/delivery/analytics', 'GET', { shop_id });
    return res.status(s).json(data);
  } catch (e) {
    return res.status(e?.code === 'CIRCUIT_OPEN' ? 503 : 500).json({ success: false, message: 'Failed to fetch delivery analytics.', data: null, error: String(e?.message || e) });
  }
});

// --- Service Workforce ---

router.get('/service/executors', async (req, res) => {
  try {
    const shop_id = String(req.seller.shop_id || '');
    const { page, limit, q, status, categories } = req.query;
    const { status: s, data } = await proxyToAdminBackend('/admin/service/executors', 'GET', { page, limit, q, status, categories, shop_id });
    return res.status(s).json(data);
  } catch (e) {
    return res.status(e?.code === 'CIRCUIT_OPEN' ? 503 : 500).json({ success: false, message: 'Failed to fetch service executors.', data: null, error: String(e?.message || e) });
  }
});

router.get('/service/executors/:employee_id', async (req, res) => {
  try {
    const shop_id = String(req.seller.shop_id || '');
    const { status: s, data } = await proxyToAdminBackend(`/admin/service/executors/${encodeURIComponent(req.params.employee_id)}`, 'GET', { shop_id });
    if (s < 400 && hasShopMismatch(data, shop_id)) {
      return res.status(403).json({ success: false, message: 'Forbidden: service executor belongs to another shop.', data: null, error: null });
    }
    return res.status(s).json(data);
  } catch (e) {
    return res.status(e?.code === 'CIRCUIT_OPEN' ? 503 : 500).json({ success: false, message: 'Failed to fetch service executor.', data: null, error: String(e?.message || e) });
  }
});

router.get(['/service/applications', '/service/applications/pending'], async (req, res) => {
  try {
    const shop_id = String(req.seller.shop_id || '');
    const { page, limit, q, status } = req.query;
    const { status: s, data } = await proxyToAdminBackend('/admin/service-applications', 'GET', { page, limit, q, status, shop_id });
    return res.status(s).json(data);
  } catch (e) {
    return res.status(e?.code === 'CIRCUIT_OPEN' ? 503 : 500).json({ success: false, message: 'Failed to fetch service applications.', data: null, error: String(e?.message || e) });
  }
});

router.get('/service/applications/:application_id', async (req, res) => {
  try {
    const shop_id = String(req.seller.shop_id || '');
    const { status: s, data } = await proxyToAdminBackend(`/admin/service-applications/${encodeURIComponent(req.params.application_id)}`, 'GET', { shop_id });
    if (s < 400 && hasShopMismatch(data, shop_id)) {
      return res.status(403).json({ success: false, message: 'Forbidden: service application belongs to another shop.', data: null, error: null });
    }
    return res.status(s).json(data);
  } catch (e) {
    return res.status(e?.code === 'CIRCUIT_OPEN' ? 503 : 500).json({ success: false, message: 'Failed to fetch service application.', data: null, error: String(e?.message || e) });
  }
});

router.patch('/service/applications/:application_id/approve', async (req, res) => {
  try {
    const shop_id = String(req.seller.shop_id ?? '');
    const seller_id = String(req.seller.seller_id ?? '');
    const { status: s, data } = await proxyToAdminBackend(
      `/admin/service-applications/${encodeURIComponent(req.params.application_id)}/approve`,
      'PATCH',
      {},
      { ...req.body, shop_id, seller_id }
    );
    return res.status(s).json(data);
  } catch (e) {
    return res.status(e?.code === 'CIRCUIT_OPEN' ? 503 : 500).json({ success: false, message: 'Failed to approve service application.', data: null, error: String(e?.message || e) });
  }
});

router.patch('/service/applications/:application_id/reject', async (req, res) => {
  try {
    const shop_id = String(req.seller.shop_id ?? '');
    const seller_id = String(req.seller.seller_id ?? '');
    const { status: s, data } = await proxyToAdminBackend(
      `/admin/service-applications/${encodeURIComponent(req.params.application_id)}/reject`,
      'PATCH',
      {},
      { ...req.body, shop_id, seller_id }
    );
    return res.status(s).json(data);
  } catch (e) {
    return res.status(e?.code === 'CIRCUIT_OPEN' ? 503 : 500).json({ success: false, message: 'Failed to reject service application.', data: null, error: String(e?.message || e) });
  }
});

router.patch('/service/applications/:application_id/resubmission', async (req, res) => {
  try {
    const shop_id = String(req.seller.shop_id ?? '');
    const seller_id = String(req.seller.seller_id ?? '');
    const { status: s, data } = await proxyToAdminBackend(
      `/admin/service-applications/${encodeURIComponent(req.params.application_id)}/resubmission`,
      'PATCH',
      {},
      { ...req.body, shop_id, seller_id }
    );
    return res.status(s).json(data);
  } catch (e) {
    return res.status(e?.code === 'CIRCUIT_OPEN' ? 503 : 500).json({ success: false, message: 'Failed to request resubmission for service application.', data: null, error: String(e?.message || e) });
  }
});

router.post('/service/applications', async (req, res) => {
  try {
    const shop_id = String(req.seller.shop_id ?? '');
    const seller_id = String(req.seller.seller_id ?? '');
    const { status: s, data } = await proxyToAdminBackend('/admin/applications/service-executor', 'POST', {}, { ...req.body, shop_id, seller_id });
    return res.status(s).json(data);
  } catch (e) {
    return res.status(e?.code === 'CIRCUIT_OPEN' ? 503 : 500).json({ success: false, message: 'Failed to submit service application.', data: null, error: String(e?.message || e) });
  }
});

router.get('/service/assignments', async (req, res) => {
  try {
    const shop_id = String(req.seller.shop_id || '');
    const { page, limit, status, employee_id } = req.query;
    const { status: s, data } = await proxyToAdminBackend('/admin/service/assignments', 'GET', { page, limit, status, employee_id, shop_id });
    return res.status(s).json(data);
  } catch (e) {
    return res.status(e?.code === 'CIRCUIT_OPEN' ? 503 : 500).json({ success: false, message: 'Failed to fetch service assignments.', data: null, error: String(e?.message || e) });
  }
});

router.post('/service/assignments', async (req, res) => {
  try {
    const shop_id = String(req.seller.shop_id ?? '');
    const seller_id = String(req.seller.seller_id ?? '');
    const { status: s, data } = await proxyToAdminBackend('/admin/service/assignments', 'POST', {}, { ...req.body, shop_id, seller_id });
    return res.status(s).json(data);
  } catch (e) {
    return res.status(e?.code === 'CIRCUIT_OPEN' ? 503 : 500).json({ success: false, message: 'Failed to create service assignment.', data: null, error: String(e?.message || e) });
  }
});

router.get('/service/analytics', async (req, res) => {
  try {
    const shop_id = String(req.seller.shop_id || '');
    const { status: s, data } = await proxyToAdminBackend('/admin/service/analytics', 'GET', { shop_id });
    return res.status(s).json(data);
  } catch (e) {
    return res.status(e?.code === 'CIRCUIT_OPEN' ? 503 : 500).json({ success: false, message: 'Failed to fetch service analytics.', data: null, error: String(e?.message || e) });
  }
});

export default router;
