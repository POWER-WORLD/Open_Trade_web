/**
 * Seller Workforce Routes
 * Routes: /api/seller/workforce/*
 * Validates seller JWT, then proxies to server4 (admin backend) via admin secret.
 */

import express from 'express';
import jwt from 'jsonwebtoken';

const router = express.Router();

const ADMIN_BACKEND_URL = (process.env.ADMIN_BACKEND_URL || 'http://localhost:5004').replace(/\/+$/, '');
const ADMIN_SECRET_KEY = process.env.ADMIN_SECRET_KEY || 'workforce-control-secret-key-2024';

function requireSellerAuth(req, res, next) {
  const authHeader = req.headers['authorization'] || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return res.status(401).json({ success: false, message: 'Unauthorized: missing seller token.', data: null, error: null });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || '');
    req.seller = decoded;
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Unauthorized: invalid or expired token.', data: null, error: null });
  }
}

router.use(requireSellerAuth);

async function proxyToAdminBackend(adminPath, method, queryOverrides, body) {
  const query = new URLSearchParams(
    Object.fromEntries(Object.entries(queryOverrides || {}).filter(([, v]) => v !== undefined && v !== null && v !== ''))
  );
  const qs = query.toString() ? ('?' + query.toString()) : '';
  const url = ADMIN_BACKEND_URL + adminPath + qs;
  const init = { method, headers: { 'Content-Type': 'application/json', 'x-admin-secret': ADMIN_SECRET_KEY } };
  if (body && method !== 'GET') init.body = JSON.stringify(body);
  const response = await fetch(url, init);
  const data = await response.json().catch(() => null);
  return { status: response.status, data };
}

// --- Delivery Fleet ---

router.get('/delivery/agents', async (req, res) => {
  try {
    const shopId = String(req.seller.shopId || req.seller.shop_id || '');
    const { page, limit, q, status, region } = req.query;
    const { status: s, data } = await proxyToAdminBackend('/admin/delivery/agents', 'GET', { page, limit, q, status, region, shopId });
    return res.status(s).json(data);
  } catch (e) { return res.status(500).json({ success: false, message: 'Failed to fetch delivery agents.', data: null, error: String(e) }); }
});

router.get('/delivery/agents/:employeeId', async (req, res) => {
  try {
    const { status: s, data } = await proxyToAdminBackend('/admin/delivery/agents/' + req.params.employeeId, 'GET');
    return res.status(s).json(data);
  } catch (e) { return res.status(500).json({ success: false, message: 'Failed to fetch delivery agent.', data: null, error: String(e) }); }
});

router.get(['/delivery/applications', '/delivery/applications/pending'], async (req, res) => {
  try {
    const shopId = String(req.seller.shopId || req.seller.shop_id || '');
    const { page, limit, city, delivery_vehicle_type, status, q } = req.query;
    const { status: s, data } = await proxyToAdminBackend('/admin/delivery/applications', 'GET', { page, limit, city, delivery_vehicle_type, status, q, shopId });
    return res.status(s).json(data);
  } catch (e) { return res.status(500).json({ success: false, message: 'Failed to fetch delivery applications.', data: null, error: String(e) }); }
});

router.get('/delivery/applications/:applicationId', async (req, res) => {
  try {
    const { status: s, data } = await proxyToAdminBackend('/admin/delivery/applications/' + req.params.applicationId, 'GET');
    return res.status(s).json(data);
  } catch (e) { return res.status(500).json({ success: false, message: 'Failed to fetch application.', data: null, error: String(e) }); }
});

router.patch('/delivery/applications/:applicationId/approve', async (req, res) => {
  try {
    const shopId = String(req.seller.shopId || req.seller.shop_id || '');
    const sellerId = String(req.seller.sellerId || req.seller.seller_id || '');
    const { status: s, data } = await proxyToAdminBackend(
      '/admin/delivery/applications/' + req.params.applicationId + '/approve',
      'PATCH',
      {},
      { ...req.body, shopId, sellerId }
    );
    return res.status(s).json(data);
  } catch (e) { return res.status(500).json({ success: false, message: 'Failed to approve delivery application.', data: null, error: String(e) }); }
});

router.patch('/delivery/applications/:applicationId/reject', async (req, res) => {
  try {
    const shopId = String(req.seller.shopId || req.seller.shop_id || '');
    const sellerId = String(req.seller.sellerId || req.seller.seller_id || '');
    const { status: s, data } = await proxyToAdminBackend(
      '/admin/delivery/applications/' + req.params.applicationId + '/reject',
      'PATCH',
      {},
      { ...req.body, shopId, sellerId }
    );
    return res.status(s).json(data);
  } catch (e) { return res.status(500).json({ success: false, message: 'Failed to reject delivery application.', data: null, error: String(e) }); }
});

router.patch('/delivery/applications/:applicationId/resubmission', async (req, res) => {
  try {
    const shopId = String(req.seller.shopId || req.seller.shop_id || '');
    const sellerId = String(req.seller.sellerId || req.seller.seller_id || '');
    const { status: s, data } = await proxyToAdminBackend(
      '/admin/delivery/applications/' + req.params.applicationId + '/resubmission',
      'PATCH',
      {},
      { ...req.body, shopId, sellerId }
    );
    return res.status(s).json(data);
  } catch (e) { return res.status(500).json({ success: false, message: 'Failed to request resubmission for delivery application.', data: null, error: String(e) }); }
});

router.post('/delivery/applications', async (req, res) => {
  try {
    const shopId = String(req.seller.shopId || req.seller.shop_id || '');
    const sellerId = String(req.seller.sellerId || req.seller.seller_id || '');
    const { status: s, data } = await proxyToAdminBackend('/admin/applications/delivery-agent', 'POST', {}, { ...req.body, shopId, sellerId });
    return res.status(s).json(data);
  } catch (e) { return res.status(500).json({ success: false, message: 'Failed to submit delivery application.', data: null, error: String(e) }); }
});

router.get('/delivery/assignments', async (req, res) => {
  try {
    const shopId = String(req.seller.shopId || req.seller.shop_id || '');
    const { page, limit, status, employeeId } = req.query;
    const { status: s, data } = await proxyToAdminBackend('/admin/delivery/assignments', 'GET', { page, limit, status, employeeId, shopId });
    return res.status(s).json(data);
  } catch (e) { return res.status(500).json({ success: false, message: 'Failed to fetch delivery assignments.', data: null, error: String(e) }); }
});

router.get('/delivery/analytics', async (req, res) => {
  try {
    const shopId = String(req.seller.shopId || req.seller.shop_id || '');
    const { status: s, data } = await proxyToAdminBackend('/admin/delivery/analytics', 'GET', { shopId });
    return res.status(s).json(data);
  } catch (e) { return res.status(500).json({ success: false, message: 'Failed to fetch delivery analytics.', data: null, error: String(e) }); }
});

// --- Service Workforce ---

router.get('/service/executors', async (req, res) => {
  try {
    const shopId = String(req.seller.shopId || req.seller.shop_id || '');
    const { page, limit, q, status, category } = req.query;
    const { status: s, data } = await proxyToAdminBackend('/admin/service/executors', 'GET', { page, limit, q, status, category, shopId });
    return res.status(s).json(data);
  } catch (e) { return res.status(500).json({ success: false, message: 'Failed to fetch service executors.', data: null, error: String(e) }); }
});

router.get('/service/executors/:employeeId', async (req, res) => {
  try {
    const { status: s, data } = await proxyToAdminBackend('/admin/service/executors/' + req.params.employeeId, 'GET');
    return res.status(s).json(data);
  } catch (e) { return res.status(500).json({ success: false, message: 'Failed to fetch service executor.', data: null, error: String(e) }); }
});

router.get(['/service/applications', '/service/applications/pending'], async (req, res) => {
  try {
    const shopId = String(req.seller.shopId || req.seller.shop_id || '');
    const { page, limit, q, status } = req.query;
    const { status: s, data } = await proxyToAdminBackend('/admin/service-applications', 'GET', { page, limit, q, status, shopId });
    return res.status(s).json(data);
  } catch (e) { return res.status(500).json({ success: false, message: 'Failed to fetch service applications.', data: null, error: String(e) }); }
});

router.get('/service/applications/:applicationId', async (req, res) => {
  try {
    const { status: s, data } = await proxyToAdminBackend('/admin/service-applications/' + req.params.applicationId, 'GET');
    return res.status(s).json(data);
  } catch (e) { return res.status(500).json({ success: false, message: 'Failed to fetch service application.', data: null, error: String(e) }); }
});

router.patch('/service/applications/:applicationId/approve', async (req, res) => {
  try {
    const shopId = String(req.seller.shopId || req.seller.shop_id || '');
    const sellerId = String(req.seller.sellerId || req.seller.seller_id || '');
    const { status: s, data } = await proxyToAdminBackend(
      '/admin/service-applications/' + req.params.applicationId + '/approve',
      'PATCH',
      {},
      { ...req.body, shopId, sellerId }
    );
    return res.status(s).json(data);
  } catch (e) { return res.status(500).json({ success: false, message: 'Failed to approve service application.', data: null, error: String(e) }); }
});

router.patch('/service/applications/:applicationId/reject', async (req, res) => {
  try {
    const shopId = String(req.seller.shopId || req.seller.shop_id || '');
    const sellerId = String(req.seller.sellerId || req.seller.seller_id || '');
    const { status: s, data } = await proxyToAdminBackend(
      '/admin/service-applications/' + req.params.applicationId + '/reject',
      'PATCH',
      {},
      { ...req.body, shopId, sellerId }
    );
    return res.status(s).json(data);
  } catch (e) { return res.status(500).json({ success: false, message: 'Failed to reject service application.', data: null, error: String(e) }); }
});

router.patch('/service/applications/:applicationId/resubmission', async (req, res) => {
  try {
    const shopId = String(req.seller.shopId || req.seller.shop_id || '');
    const sellerId = String(req.seller.sellerId || req.seller.seller_id || '');
    const { status: s, data } = await proxyToAdminBackend(
      '/admin/service-applications/' + req.params.applicationId + '/resubmission',
      'PATCH',
      {},
      { ...req.body, shopId, sellerId }
    );
    return res.status(s).json(data);
  } catch (e) { return res.status(500).json({ success: false, message: 'Failed to request resubmission for service application.', data: null, error: String(e) }); }
});

router.post('/service/applications', async (req, res) => {
  try {
    const shopId = String(req.seller.shopId || req.seller.shop_id || '');
    const sellerId = String(req.seller.sellerId || req.seller.seller_id || '');
    const { status: s, data } = await proxyToAdminBackend('/admin/applications/service-executor', 'POST', {}, { ...req.body, shopId, sellerId });
    return res.status(s).json(data);
  } catch (e) { return res.status(500).json({ success: false, message: 'Failed to submit service application.', data: null, error: String(e) }); }
});

router.get('/service/assignments', async (req, res) => {
  try {
    const shopId = String(req.seller.shopId || req.seller.shop_id || '');
    const { page, limit, status, employeeId } = req.query;
    const { status: s, data } = await proxyToAdminBackend('/admin/service/assignments', 'GET', { page, limit, status, employeeId, shopId });
    return res.status(s).json(data);
  } catch (e) { return res.status(500).json({ success: false, message: 'Failed to fetch service assignments.', data: null, error: String(e) }); }
});

router.get('/service/analytics', async (req, res) => {
  try {
    const shopId = String(req.seller.shopId || req.seller.shop_id || '');
    const { status: s, data } = await proxyToAdminBackend('/admin/service/analytics', 'GET', { shopId });
    return res.status(s).json(data);
  } catch (e) { return res.status(500).json({ success: false, message: 'Failed to fetch service analytics.', data: null, error: String(e) }); }
});

export default router;
