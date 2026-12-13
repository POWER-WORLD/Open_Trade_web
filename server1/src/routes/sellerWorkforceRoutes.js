/**
 * Seller Workforce Routes
 * Routes: /api/seller/workforce/*
 * Validates seller JWT via canonical requireAuth, enforces shop isolation,
 * and proxies directly to server3 (/api/internal/workforce/*).
 */

import express from 'express';
import { requireAuth } from '../modules/identity/index.js';
import { EmailService } from '../modules/identity/services/emailService.js';
import { urlsConfig } from '../config/urls.config.js';
import { authConfig } from '../config/auth.config.js';
import { fetchJsonWithTimeout } from '../utils/httpClient.js';

const router = express.Router();
const emailService = new EmailService();

const DELIVERY_BACKEND_URL = (urlsConfig.backend?.delivery || process.env.DELIVERY_BACKEND_URL || 'http://localhost:5003').replace(/\/+$/, '');

function getDeliveryInternalKey() {
  const rawKey =
    authConfig.internalServiceKeys?.delivery ||
    process.env.DELIVERY_INTERNAL_API_KEY ||
    process.env.INTERNAL_SERVICE_KEY ||
    'openedtrade-internal-service-key-2026';
  return String(rawKey || '').replace(/^["']|["']$/g, '').trim();
}

router.use(requireAuth, (req, res, next) => {
  req.seller = req.auth;
  next();
});

async function proxyToWorkforceBackend(workforcePath, method, queryOverrides, body) {
  const query = new URLSearchParams(
    Object.fromEntries(
      Object.entries(queryOverrides || {}).filter(([, v]) => v !== undefined && v !== null && v !== ''),
    ),
  );
  const qs = query.toString() ? `?${query.toString()}` : '';
  const url = `${DELIVERY_BACKEND_URL}/api/internal/workforce${workforcePath}${qs}`;
  const init = {
    method,
    headers: {
      'Content-Type': 'application/json',
      'x-internal-service-key': getDeliveryInternalKey(),
    },
    timeoutMs: 10000,
    retries: method === 'GET' ? 1 : 0,
  };
  if (body && method !== 'GET') {
    init.body = JSON.stringify(body);
  }
  const { status, data } = await fetchJsonWithTimeout(url, init);
  return { status, data };
}

function getSellerContext(req) {
  return {
    shop_id: String(req.seller?.shop_id ?? '').trim(),
    seller_id: String(req.seller?.seller_id ?? req.seller?.user_id ?? '').trim(),
  };
}

function handleProxyError(res, err, fallbackMessage) {
  return res.status(err?.code === 'CIRCUIT_OPEN' ? 503 : 500).json({
    success: false,
    message: fallbackMessage,
    data: null,
    error: String(err?.message || err),
  });
}

async function dispatchOnboardingEmailIfCredentials(data, role, isReissue = false) {
  const payload = data?.data;
  if (!payload || !payload.temporaryPassword || !payload.email) {
    return false;
  }
  const result = await emailService.sendWorkforceOnboardingEmail({
    to: payload.email,
    fullName: payload.fullName,
    employeeId: payload.employeeId,
    temporaryPassword: payload.temporaryPassword,
    role,
    shopName: payload.shop_name,
    isReissue,
  });
  return Boolean(result?.dispatched);
}

const DOMAIN_CONFIGS = [
  {
    role: 'delivery-agent',
    segment: 'delivery',
    workerSegment: 'agents',
    label: 'delivery',
  },
  {
    role: 'service-executor',
    segment: 'service',
    workerSegment: 'executors',
    label: 'service',
  },
];

for (const { role, segment, workerSegment, label } of DOMAIN_CONFIGS) {
  // List applications (with explicit pending enforcement on /pending route)
  router.get([`/${segment}/applications`, `/${segment}/applications/pending`], async (req, res) => {
    try {
      const { shop_id } = getSellerContext(req);
      const isPendingRoute = req.path.endsWith('/pending');
      const { page, limit, city, delivery_vehicle_type, categories, status, q } = req.query;
      const effectiveStatus = isPendingRoute && !status ? 'pending' : status;

      const { status: s, data } = await proxyToWorkforceBackend(
        `/${segment}/applications`,
        'GET',
        { page, limit, city, delivery_vehicle_type, categories, status: effectiveStatus, q, shop_id },
      );
      return res.status(s).json(data);
    } catch (e) {
      return handleProxyError(res, e, `Failed to fetch ${label} applications.`);
    }
  });

  // Get single application
  router.get(`/${segment}/applications/:application_id`, async (req, res) => {
    try {
      const { shop_id } = getSellerContext(req);
      const { status: s, data } = await proxyToWorkforceBackend(
        `/${segment}/applications/${encodeURIComponent(req.params.application_id)}`,
        'GET',
        { shop_id },
      );
      return res.status(s).json(data);
    } catch (e) {
      return handleProxyError(res, e, `Failed to fetch ${label} application.`);
    }
  });

  // Submit manual application
  router.post(`/${segment}/applications`, async (req, res) => {
    try {
      const { shop_id, seller_id } = getSellerContext(req);
      const { status: s, data } = await proxyToWorkforceBackend(
        `/${segment}/applications`,
        'POST',
        {},
        { ...req.body, shop_id, seller_id },
      );
      return res.status(s).json(data);
    } catch (e) {
      return handleProxyError(res, e, `Failed to submit ${label} application.`);
    }
  });

  // Approve application (returns one-time temp password + dispatches email if SMTP configured)
  router.patch(`/${segment}/applications/:application_id/approve`, async (req, res) => {
    try {
      const { shop_id, seller_id } = getSellerContext(req);
      const { status: s, data } = await proxyToWorkforceBackend(
        `/${segment}/applications/${encodeURIComponent(req.params.application_id)}/approve`,
        'PATCH',
        {},
        { ...req.body, shop_id, seller_id },
      );

      if (s < 400 && data?.success && data?.data) {
        const emailDispatched = await dispatchOnboardingEmailIfCredentials(data, role, false);
        data.data.email_dispatched = emailDispatched;
      }

      return res.status(s).json(data);
    } catch (e) {
      return handleProxyError(res, e, `Failed to approve ${label} application.`);
    }
  });

  // Reject / Resubmission / Under Review
  for (const decision of ['reject', 'resubmission', 'under-review']) {
    router.patch(`/${segment}/applications/:application_id/${decision}`, async (req, res) => {
      try {
        const { shop_id, seller_id } = getSellerContext(req);
        const { status: s, data } = await proxyToWorkforceBackend(
          `/${segment}/applications/${encodeURIComponent(req.params.application_id)}/${decision}`,
          'PATCH',
          {},
          { ...req.body, shop_id, seller_id },
        );
        return res.status(s).json(data);
      } catch (e) {
        return handleProxyError(res, e, `Failed to update ${label} application (${decision}).`);
      }
    });
  }

  // Active Workforce Directory
  router.get(`/${segment}/${workerSegment}`, async (req, res) => {
    try {
      const { shop_id } = getSellerContext(req);
      const { page, limit, q, status, region, categories } = req.query;
      const { status: s, data } = await proxyToWorkforceBackend(
        `/${segment}/${workerSegment}`,
        'GET',
        { page, limit, q, status, region, categories, shop_id },
      );
      return res.status(s).json(data);
    } catch (e) {
      return handleProxyError(res, e, `Failed to fetch ${label} workers.`);
    }
  });

  router.get(`/${segment}/${workerSegment}/:employee_id`, async (req, res) => {
    try {
      const { shop_id } = getSellerContext(req);
      const { status: s, data } = await proxyToWorkforceBackend(
        `/${segment}/${workerSegment}/${encodeURIComponent(req.params.employee_id)}`,
        'GET',
        { shop_id },
      );
      return res.status(s).json(data);
    } catch (e) {
      return handleProxyError(res, e, `Failed to fetch ${label} worker.`);
    }
  });

  router.patch(`/${segment}/${workerSegment}/:employee_id`, async (req, res) => {
    try {
      const { shop_id, seller_id } = getSellerContext(req);
      const { status: s, data } = await proxyToWorkforceBackend(
        `/${segment}/${workerSegment}/${encodeURIComponent(req.params.employee_id)}`,
        'PATCH',
        {},
        { ...req.body, shop_id, seller_id },
      );
      return res.status(s).json(data);
    } catch (e) {
      return handleProxyError(res, e, `Failed to update ${label} worker.`);
    }
  });

  router.patch(`/${segment}/${workerSegment}/:employee_id/status`, async (req, res) => {
    try {
      const { shop_id, seller_id } = getSellerContext(req);
      const { status: s, data } = await proxyToWorkforceBackend(
        `/${segment}/${workerSegment}/${encodeURIComponent(req.params.employee_id)}/status`,
        'PATCH',
        {},
        { ...req.body, shop_id, seller_id },
      );
      return res.status(s).json(data);
    } catch (e) {
      return handleProxyError(res, e, `Failed to update ${label} worker status.`);
    }
  });

  const handleReissueTempPassword = async (req, res) => {
    try {
      const { shop_id, seller_id } = getSellerContext(req);
      const { status: s, data } = await proxyToWorkforceBackend(
        `/${segment}/${workerSegment}/${encodeURIComponent(req.params.employee_id)}/reissue-temp-password`,
        'POST',
        {},
        { ...req.body, shop_id, seller_id },
      );

      if (s < 400 && data?.success && data?.data) {
        const emailDispatched = await dispatchOnboardingEmailIfCredentials(data, role, true);
        data.data.email_dispatched = emailDispatched;
      }

      return res.status(s).json(data);
    } catch (e) {
      return handleProxyError(res, e, `Failed to re-issue temporary password for ${label} worker.`);
    }
  };

  router.post(`/${segment}/${workerSegment}/:employee_id/reissue-temp-password`, handleReissueTempPassword);
  router.post(`/${segment}/${workerSegment}/:employee_id/reset-password`, handleReissueTempPassword);

  // Assignments
  router.get(`/${segment}/assignments`, async (req, res) => {
    try {
      const { shop_id } = getSellerContext(req);
      const { page, limit, status, employee_id, q } = req.query;
      const { status: s, data } = await proxyToWorkforceBackend(
        `/${segment}/assignments`,
        'GET',
        { page, limit, status, employee_id, q, shop_id },
      );
      return res.status(s).json(data);
    } catch (e) {
      return handleProxyError(res, e, `Failed to fetch ${label} assignments.`);
    }
  });

  router.post(`/${segment}/assignments`, async (req, res) => {
    try {
      const { shop_id, seller_id } = getSellerContext(req);
      const { status: s, data } = await proxyToWorkforceBackend(
        `/${segment}/assignments`,
        'POST',
        {},
        { ...req.body, shop_id, seller_id },
      );
      return res.status(s).json(data);
    } catch (e) {
      return handleProxyError(res, e, `Failed to create ${label} assignment.`);
    }
  });

  // Analytics
  router.get(`/${segment}/analytics`, async (req, res) => {
    try {
      const { shop_id } = getSellerContext(req);
      const { status: s, data } = await proxyToWorkforceBackend(
        `/${segment}/analytics`,
        'GET',
        { shop_id },
      );
      return res.status(s).json(data);
    } catch (e) {
      return handleProxyError(res, e, `Failed to fetch ${label} analytics.`);
    }
  });
}

export default router;
