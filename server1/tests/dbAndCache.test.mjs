import test from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.REDIS_URL = '';

const {
  cacheService,
  getCached,
  setCached,
  delCached,
  delByPrefix,
  withCache,
} = await import('../src/utils/cacheService.js');

const {
  buildNotificationFilterQuery,
  buildUnreadNotificationQuery,
} = await import('../src/modules/communication/communication.service.js');

const {
  buildBatchTransactionCandidates,
  getSellerBalanceMetrics,
} = await import('../src/routes/financialRoutes.js');

test('cacheService stores, retrieves, expires, and deletes keys', async () => {
  cacheService.resetMemoryCache();

  await setCached('seller1:v1:test:a', { ok: true }, 10);
  const hit = await getCached('seller1:v1:test:a');
  assert.deepEqual(hit, { ok: true });

  await delCached('seller1:v1:test:a');
  assert.equal(await getCached('seller1:v1:test:a'), null);

  await setCached('seller1:v1:test:expired', { old: true }, 0);
  assert.equal(await getCached('seller1:v1:test:expired'), null);
});

test('cacheService delByPrefix clears only matching namespace keys', async () => {
  cacheService.resetMemoryCache();

  await setCached('seller1:v1:shop:S1:info', { id: 'S1' }, 20);
  await setCached('seller1:v1:shop:S1:hours', { open: true }, 20);
  await setCached('seller1:v1:shop:S2:info', { id: 'S2' }, 20);

  await delByPrefix('seller1:v1:shop:S1:');

  assert.equal(await getCached('seller1:v1:shop:S1:info'), null);
  assert.equal(await getCached('seller1:v1:shop:S1:hours'), null);
  assert.deepEqual(await getCached('seller1:v1:shop:S2:info'), { id: 'S2' });
});

test('cacheService withCache performs single-flight coalescing', async () => {
  cacheService.resetMemoryCache();
  let calls = 0;

  const fetcher = async () => {
    calls += 1;
    await new Promise((resolve) => setTimeout(resolve, 15));
    return { count: 42 };
  };

  const [r1, r2, r3] = await Promise.all([
    withCache('seller1:v1:coalesce:k1', 20, fetcher),
    withCache('seller1:v1:coalesce:k1', 20, fetcher),
    withCache('seller1:v1:coalesce:k1', 20, fetcher),
  ]);

  assert.equal(calls, 1);
  assert.deepEqual(r1, { count: 42 });
  assert.deepEqual(r2, { count: 42 });
  assert.deepEqual(r3, { count: 42 });
});

test('cacheService enforces bounded LRU cap of 500 entries', async () => {
  cacheService.resetMemoryCache();

  for (let i = 0; i < 510; i += 1) {
    await setCached(`seller1:v1:lru:${i}`, i, 20);
  }

  assert.equal(await getCached('seller1:v1:lru:0'), null);
  assert.equal(await getCached('seller1:v1:lru:9'), null);
  assert.equal(await getCached('seller1:v1:lru:509'), 509);
});

test('buildNotificationFilterQuery preserves recipient isolation across type, isRead, and search', () => {
  const query = buildNotificationFilterQuery({
    actorId: 'seller_123',
    notificationType: 'ORDER',
    isRead: false,
    search: 'Invoice[1]',
  });

  assert.ok(Array.isArray(query.$and), 'Expected $and array to avoid $or overwrites');
  assert.equal(query.$and.length, 4);
  assert.deepEqual(query.$and[0], {
    $or: [
      { notification_recipient_id: 'SELLER_123' },
      { recipientId: 'SELLER_123' },
    ],
  });
  assert.deepEqual(query.$and[1], {
    $or: [
      { notification_type: 'order' },
      { type: 'order' },
    ],
  });
  assert.deepEqual(query.$and[2], {
    $or: [
      { notification_is_read: false },
      { isRead: false },
    ],
  });
  assert.equal(query.$and[3].$or[0].notification_title.$regex, 'Invoice\\[1\\]');
});

test('buildUnreadNotificationQuery scopes unread filter strictly to actor', () => {
  const query = buildUnreadNotificationQuery({
    actorId: 'sel_9',
    notificationType: 'inquiry',
  });

  assert.ok(Array.isArray(query.$and));
  assert.equal(query.$and.length, 3);
  assert.deepEqual(query.$and[0], {
    $or: [
      { notification_recipient_id: 'SEL_9' },
      { recipientId: 'SEL_9' },
    ],
  });
  assert.deepEqual(query.$and[2], {
    $or: [
      { notification_is_read: false },
      { isRead: false },
    ],
  });
});

test('buildBatchTransactionCandidates deduplicates orders/bookings and skips invalid amounts', () => {
  const candidates = buildBatchTransactionCandidates(
    'SELLER_1',
    [
      { order_id: 'ORD-1', total_amount: '150.50', created_at: '2026-01-01T00:00:00Z' },
      { order_id: 'ORD-1', total_amount: '150.50', created_at: '2026-01-01T00:00:00Z' },
      { order_id: 'ORD-BAD', total_amount: 'not-a-number' },
    ],
    [
      { booking_id: 'BKG-1', price: 299, created_at: '2026-01-02T00:00:00Z' },
    ]
  );

  assert.equal(candidates.length, 2);
  assert.equal(candidates[0].type, 'order_earnings');
  assert.equal(candidates[0].reference_id, 'ORD-1');
  assert.equal(candidates[0].amount, 150.5);
  assert.equal(candidates[1].type, 'booking_earnings');
  assert.equal(candidates[1].reference_id, 'BKG-1');
  assert.equal(candidates[1].amount, 299);
});

test('getSellerBalanceMetrics computes totals from single FILTER query', async () => {
  let capturedSql = '';
  let capturedParams = [];
  const fakeRunner = {
    async query(sql, params) {
      capturedSql = sql;
      capturedParams = params;
      return {
        rows: [
          {
            total_earnings: '1250.75',
            total_debits: '250.25',
            withdrawn_amount: '200.00',
          },
        ],
      };
    },
  };

  const metrics = await getSellerBalanceMetrics(fakeRunner, 'SELLER_42');
  assert.match(capturedSql, /FILTER\s*\(WHERE/i);
  assert.deepEqual(capturedParams, ['SELLER_42']);
  assert.equal(metrics.totalEarnings, 1250.75);
  assert.equal(metrics.totalDebits, 250.25);
  assert.equal(metrics.withdrawnAmount, 200);
  assert.equal(metrics.availableBalance, 1000.5);
});
