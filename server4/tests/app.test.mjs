import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';

process.env.NODE_ENV = 'test';
process.env.ADMIN_MONGO_DATABASE_URL = 'mongodb://localhost:27017/test_admin';
process.env.ADMIN_SECRET_KEY = 'test-admin-secret-key';

const require = createRequire(import.meta.url);
const { app } = require('../dist/server.js');
const workforceRouter = require('../dist/routes/workforceRoutes.js').default;

function startTestServer() {
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

function rawRequest({ port, path, method = 'GET', headers = {}, body = undefined }) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path, method, headers }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          headers: res.headers,
          buffer: Buffer.concat(chunks),
        });
      });
    });
    req.on('error', reject);
    if (body !== undefined) {
      req.write(body);
    }
    req.end();
  });
}

test('Express app serves health, enforces adminAuth, handles 404/400 JSON errors, and compresses large payloads', async () => {
  const { server, port } = await startTestServer();
  try {
    const health = await rawRequest({ port, path: '/health' });
    assert.equal(health.status, 200);
    assert.equal(JSON.parse(health.buffer.toString()).status, 'healthy');

    const unauth = await rawRequest({ port, path: '/admin/stats' });
    assert.equal(unauth.status, 403);

    const notFound = await rawRequest({ port, path: '/does-not-exist' });
    assert.equal(notFound.status, 404);
    assert.equal(JSON.parse(notFound.buffer.toString()).error, 'Route not found.');

    const badJson = await rawRequest({
      port,
      path: '/admin/users/test-id',
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-secret': 'test-admin-secret-key',
      },
      body: '{bad-json',
    });
    assert.equal(badJson.status, 400);
    assert.equal(JSON.parse(badJson.buffer.toString()).error, 'Invalid JSON request body.');

    // Verify gzip compression when response >= 1024 bytes via /admin/analytics? or error/large JSON route
    // Mount temporary large response route isn't needed if we test compressionMiddleware directly:
    const { compressionMiddleware } = require('../dist/middleware/compression.js');
    const express = require('express');
    const compApp = express();
    compApp.use(compressionMiddleware(100));
    compApp.get('/big', (_req, res) => {
      res.json({ payload: 'x'.repeat(2048) });
    });
    compApp.get('/small', (_req, res) => {
      res.json({ ok: true });
    });

    const compSrv = await new Promise((resolve) => {
      const s = compApp.listen(0, '127.0.0.1', () => resolve({ s, port: s.address().port }));
    });
    try {
      const bigRes = await rawRequest({
        port: compSrv.port,
        path: '/big',
        headers: { 'Accept-Encoding': 'gzip' },
      });
      assert.equal(bigRes.headers['content-encoding'], 'gzip');
      const unzipped = JSON.parse(zlib.gunzipSync(bigRes.buffer).toString());
      assert.equal(unzipped.payload.length, 2048);

      const smallRes = await rawRequest({
        port: compSrv.port,
        path: '/small',
        headers: { 'Accept-Encoding': 'gzip' },
      });
      assert.equal(smallRes.headers['content-encoding'], undefined);
      assert.deepEqual(JSON.parse(smallRes.buffer.toString()), { ok: true });
    } finally {
      await new Promise((resolve) => compSrv.s.close(resolve));
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('workforceRoutes registers /service/assignments/active before /:assignmentId and has no duplicate POST assignment routes', () => {
  const routes = workforceRouter.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      path: layer.route.path,
      methods: Object.keys(layer.route.methods).filter((m) => layer.route.methods[m]),
    }));

  const activeIndex = routes.findIndex((r) => r.path === '/service/assignments/active' && r.methods.includes('get'));
  const paramIndex = routes.findIndex((r) => r.path === '/service/assignments/:assignmentId' && r.methods.includes('get'));
  assert.ok(activeIndex >= 0, 'GET /service/assignments/active should exist');
  assert.ok(paramIndex >= 0, 'GET /service/assignments/:assignmentId should exist');
  assert.ok(activeIndex < paramIndex, '/service/assignments/active must be registered before /:assignmentId');

  const delAgentAssignmentsPosts = routes.filter(
    (r) => r.path === '/delivery/agents/:employeeId/assignments' && r.methods.includes('post'),
  );
  const srvExecAssignmentsPosts = routes.filter(
    (r) => r.path === '/service/executors/:employeeId/assignments' && r.methods.includes('post'),
  );
  assert.equal(delAgentAssignmentsPosts.length, 1);
  assert.equal(srvExecAssignmentsPosts.length, 1);
});
