import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import jwt from 'jsonwebtoken';

import { env } from '../src/config/env.js';

function startHttpServer(appOrHandler) {
  return new Promise((resolve) => {
    const server = http.createServer(appOrHandler);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${addr.port}`,
      });
    });
  });
}

test('sellerWorkforceRoutes: /pending enforces status=pending and /approve forwards to server3', async () => {
  const capturedRequests = [];

  const mockServer3 = await startHttpServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const bodyStr = Buffer.concat(chunks).toString('utf8');
      capturedRequests.push({
        method: req.method,
        url: req.url,
        key: req.headers['x-internal-service-key'],
        body: bodyStr ? JSON.parse(bodyStr) : null,
      });

      res.writeHead(200, { 'Content-Type': 'application/json' });
      if (req.url.includes('/approve')) {
        res.end(
          JSON.stringify({
            success: true,
            message: 'Application approved.',
            data: {
              applicationId: 'DLV-APP-1',
              employeeId: 'DLV-20261209-0001',
              status: 'approved',
              temporaryPassword: 'OT-TestPass1!',
              mustChangePassword: true,
              tempPasswordUsed: false,
            },
          }),
        );
        return;
      }

      res.end(
        JSON.stringify({
          success: true,
          data: {
            applications: [],
            total: 0,
            page: 1,
            limit: 20,
            pages: 1,
            counts: { all: 1, pending: 0, under_review: 0, resubmission_required: 0, approved: 1, rejected: 0 },
          },
        }),
      );
    });
  });

  process.env.DELIVERY_BACKEND_URL = mockServer3.baseUrl;
  const { urlsConfig } = await import('../src/config/urls.config.js');
  urlsConfig.backend.delivery = mockServer3.baseUrl;

  const { default: sellerWorkforceRoutes } = await import(`../src/routes/sellerWorkforceRoutes.js?t=${Date.now()}`);
  const app = express();
  app.use(express.json());
  app.use('/api/seller/workforce', sellerWorkforceRoutes);

  const mockServer1 = await startHttpServer(app);

  try {
    const sellerToken = jwt.sign(
      { seller_id: 'SEL-1', shop_id: 'SHOP-1', role: 'seller', email: 'seller@test.com' },
      env.jwtSecret,
    );

    const pendingRes = await fetch(`${mockServer1.baseUrl}/api/seller/workforce/delivery/applications/pending`, {
      headers: { Authorization: `Bearer ${sellerToken}` },
    });
    assert.equal(pendingRes.status, 200);
    const pendingJson = await pendingRes.json();
    assert.equal(pendingJson.success, true);
    assert.equal(pendingJson.data.counts.approved, 1);

    const firstUpstream = capturedRequests[0];
    assert.ok(firstUpstream.url.includes('/api/internal/workforce/delivery/applications'));
    assert.ok(firstUpstream.url.includes('status=pending'));
    assert.ok(firstUpstream.url.includes('shop_id=SHOP-1'));

    const approveRes = await fetch(
      `${mockServer1.baseUrl}/api/seller/workforce/delivery/applications/DLV-APP-1/approve`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${sellerToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ test_unverified_override: true, override_reason: 'Test run' }),
      },
    );
    assert.equal(approveRes.status, 200);
    const approveJson = await approveRes.json();
    assert.equal(approveJson.data.employeeId, 'DLV-20261209-0001');
    assert.equal(approveJson.data.temporaryPassword, 'OT-TestPass1!');
    assert.equal(approveJson.data.mustChangePassword, true);
    assert.equal(approveJson.data.tempPasswordUsed, false);
  } finally {
    mockServer1.server.close();
    mockServer3.server.close();
  }
});
