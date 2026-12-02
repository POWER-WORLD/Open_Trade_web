import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

process.env.NODE_ENV = 'test';
process.env.ADMIN_MONGO_DATABASE_URL = 'mongodb://localhost:27017/test_admin';
process.env.ADMIN_SECRET_KEY = 'test-admin-secret-key';
process.env.SELLER_BACKEND_URL = 'http://seller.local';
process.env.BUYER_BACKEND_URL = 'http://buyer.local';
process.env.DELIVERY_BACKEND_URL = 'http://delivery.local';
process.env.INTERNAL_SERVICE_TIMEOUT_MS = '2500';

const require = createRequire(import.meta.url);
const { buyerApiClient } = require('../dist/services/serviceClients.js');

test('buyerApiClient encodes CMS keys, forwards review_status, maps targetType, and attaches timeout signal', async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];

  globalThis.fetch = async (url, options = {}) => {
    calls.push({ url, options });
    return new Response(
      JSON.stringify({
        status: 'success',
        data: {
          orders: [{ order_id: 'ORD-1' }],
          pagination: { total: 1, page: 1, limit: 25, totalPages: 1 },
          items: [],
        },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  };

  try {
    await buyerApiClient.getCmsPage('terms/privacy policy');
    assert.equal(calls[0].url, 'http://buyer.local/api/internal/cms/pages/terms%2Fprivacy%20policy');
    assert.ok(calls[0].options.signal instanceof AbortSignal);

    await buyerApiClient.updateReviewStatus('REV 1/2', 'hidden');
    assert.equal(calls[1].url, 'http://buyer.local/api/internal/reviews/REV%201%2F2/status');
    assert.equal(calls[1].options.method, 'PATCH');
    assert.deepEqual(JSON.parse(calls[1].options.body), { review_status: 'hidden', status: 'hidden' });

    await buyerApiClient.getReviews({ targetType: 'product', page: '2', limit: '10' });
    assert.equal(calls[2].url, 'http://buyer.local/api/internal/reviews?target_type=product&page=2&limit=10');

    const ordersResult = await buyerApiClient.getOrdersWithMeta({
      seller_identifiers: ['SEL-1', 'SHOP-1'],
      status: 'delivered',
      page: 1,
      limit: 25,
    });
    assert.equal(
      calls[3].url,
      'http://buyer.local/api/internal/orders?seller_identifiers=SEL-1%2CSHOP-1&status=delivered&page=1&limit=25',
    );
    assert.equal(ordersResult.orders.length, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('buyerApiClient degrades gracefully when upstream fails or returns HTTP 500', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('upstream error', { status: 500 });

  try {
    const orders = await buyerApiClient.getOrders('SEL-1');
    assert.deepEqual(orders, []);
    const page = await buyerApiClient.getCmsPage('about');
    assert.equal(page, null);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
