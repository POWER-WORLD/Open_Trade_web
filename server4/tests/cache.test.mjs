import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const {
  BoundedTtlCache,
  CACHE_KEYS,
  adminSummaryCache,
  invalidateAdminSummaryCaches,
} = require('../dist/utils/cache.js');

test('BoundedTtlCache stores and retrieves values before TTL expires', async () => {
  const cache = new BoundedTtlCache({ maxEntries: 5, defaultTtlMs: 200 });
  cache.set('k1', { count: 42 });
  assert.deepEqual(cache.get('k1'), { count: 42 });

  await new Promise((resolve) => setTimeout(resolve, 230));
  assert.equal(cache.get('k1'), undefined);
});

test('BoundedTtlCache evicts oldest entry when maxEntries is exceeded', () => {
  const cache = new BoundedTtlCache({ maxEntries: 2, defaultTtlMs: 5000 });
  cache.set('a', 1);
  cache.set('b', 2);
  // Touch 'a' so 'b' becomes oldest
  assert.equal(cache.get('a'), 1);
  cache.set('c', 3);

  assert.equal(cache.size, 2);
  assert.equal(cache.get('a'), 1);
  assert.equal(cache.get('b'), undefined);
  assert.equal(cache.get('c'), 3);
});

test('BoundedTtlCache invalidatePrefix and invalidateAdminSummaryCaches clear matching entries', () => {
  const cache = new BoundedTtlCache({ maxEntries: 10, defaultTtlMs: 5000 });
  cache.set('prefix:1', 'x');
  cache.set('prefix:2', 'y');
  cache.set('other:1', 'z');

  const removed = cache.invalidatePrefix('prefix:');
  assert.equal(removed, 2);
  assert.equal(cache.get('prefix:1'), undefined);
  assert.equal(cache.get('other:1'), 'z');

  adminSummaryCache.set(CACHE_KEYS.ADMIN_STATS, { totalUsers: 10 });
  adminSummaryCache.set(`${CACHE_KEYS.DELIVERY_ANALYTICS_PREFIX}all`, { totalWorkers: 5 });
  adminSummaryCache.set(`${CACHE_KEYS.SERVICE_ANALYTICS_PREFIX}shop1`, { totalWorkers: 2 });

  invalidateAdminSummaryCaches();
  assert.equal(adminSummaryCache.get(CACHE_KEYS.ADMIN_STATS), undefined);
  assert.equal(adminSummaryCache.get(`${CACHE_KEYS.DELIVERY_ANALYTICS_PREFIX}all`), undefined);
  assert.equal(adminSummaryCache.get(`${CACHE_KEYS.SERVICE_ANALYTICS_PREFIX}shop1`), undefined);
});
