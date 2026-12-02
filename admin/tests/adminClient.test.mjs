import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  AdminApiError,
  adminFetchJson,
  buildAdminQueryUrl,
  clearAdminClientState,
  extractPaginatedList,
  getAdminCacheSize,
  invalidateAdminCache,
} from '../src/lib/adminClient.ts';

const originalFetch = globalThis.fetch;

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('adminClient', () => {
  beforeEach(() => {
    clearAdminClientState();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearAdminClientState();
  });

  it('deduplicates concurrent in-flight GET requests for the same URL', async () => {
    let callCount = 0;
    let releaseFetch;
    const gate = new Promise((resolve) => {
      releaseFetch = resolve;
    });

    globalThis.fetch = async () => {
      callCount += 1;
      await gate;
      return jsonResponse({ users: [{ id: 'u-1' }], total: 1 });
    };

    const p1 = adminFetchJson('/api/admin/users?limit=25&page=1');
    const p2 = adminFetchJson('/api/admin/users?limit=25&page=1');

    assert.equal(callCount, 1);
    releaseFetch();

    const [r1, r2] = await Promise.all([p1, p2]);
    assert.deepEqual(r1, { users: [{ id: 'u-1' }], total: 1 });
    assert.deepEqual(r2, { users: [{ id: 'u-1' }], total: 1 });
    assert.equal(callCount, 1);
  });

  it('serves cached GET responses within TTL and invalidates on write mutations', async () => {
    let callCount = 0;
    globalThis.fetch = async (url, init = {}) => {
      callCount += 1;
      if (init.method === 'PATCH') {
        return jsonResponse({ ok: true });
      }
      return jsonResponse({ version: callCount });
    };

    const first = await adminFetchJson('/api/admin/stats', { ttlMs: 20_000 });
    const second = await adminFetchJson('/api/admin/stats', { ttlMs: 20_000 });

    assert.deepEqual(first, { version: 1 });
    assert.deepEqual(second, { version: 1 });
    assert.equal(callCount, 1);
    assert.equal(getAdminCacheSize(), 1);

    // Mutation must invalidate cached GET responses
    await adminFetchJson('/api/admin/users/123', {
      method: 'PATCH',
      body: JSON.stringify({ full_name: 'Updated' }),
    });
    assert.equal(getAdminCacheSize(), 0);

    const third = await adminFetchJson('/api/admin/stats', { ttlMs: 20_000 });
    assert.deepEqual(third, { version: 3 });
    assert.equal(callCount, 3);
  });

  it('respects cache TTL expiration and prefix invalidation', async () => {
    let callCount = 0;
    globalThis.fetch = async (url) => {
      callCount += 1;
      return jsonResponse({ url, n: callCount });
    };

    await adminFetchJson('/api/admin/users?page=1', { ttlMs: 25 });
    await adminFetchJson('/api/admin/orders?page=1', { ttlMs: 20_000 });
    assert.equal(getAdminCacheSize(), 2);

    invalidateAdminCache('/api/admin/users');
    assert.equal(getAdminCacheSize(), 1);

    await adminFetchJson('/api/admin/users?page=1', { ttlMs: 25 });
    assert.equal(callCount, 3);

    await new Promise((r) => setTimeout(r, 40));
    await adminFetchJson('/api/admin/users?page=1', { ttlMs: 25 });
    assert.equal(callCount, 4);
  });

  it('aborts caller promise immediately on AbortController without breaking sibling dedup callers', async () => {
    let releaseFetch;
    const gate = new Promise((resolve) => {
      releaseFetch = resolve;
    });

    globalThis.fetch = async () => {
      await gate;
      return jsonResponse({ ok: true });
    };

    const controllerA = new AbortController();
    const controllerB = new AbortController();

    const pA = adminFetchJson('/api/admin/products?page=1', { signal: controllerA.signal });
    const pB = adminFetchJson('/api/admin/products?page=1', { signal: controllerB.signal });

    controllerA.abort();
    await assert.rejects(pA, (err) => err instanceof AdminApiError && err.isAborted === true);

    releaseFetch();
    const resB = await pB;
    assert.deepEqual(resB, { ok: true });
  });

  it('converts fetch timeouts and 504 responses into AdminApiError with isTimeout=true', async () => {
    globalThis.fetch = async (_url, init = {}) => {
      return new Promise((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => {
          reject(init.signal.reason || new DOMException('Timed out', 'TimeoutError'));
        });
      });
    };

    await assert.rejects(
      adminFetchJson('/api/admin/slow', { timeoutMs: 25, dedupe: false }),
      (err) => err instanceof AdminApiError && err.status === 504 && err.isTimeout === true
    );
  });

  it('builds deterministic query URLs omitting empty/nullish params', () => {
    const url = buildAdminQueryUrl('/api/admin/users', {
      search: '  alice  ',
      page: 2,
      limit: 25,
      status: undefined,
      role: null,
      empty: '   ',
    });

    assert.equal(url, '/api/admin/users?limit=25&page=2&search=alice');
    assert.equal(buildAdminQueryUrl('/api/admin/stats', {}), '/api/admin/stats');
  });

  it('extracts both paginated payloads and legacy raw array responses', () => {
    const paginated = extractPaginatedList(
      {
        users: [{ id: 1 }, { id: 2 }],
        total: 52,
        page: 2,
        limit: 25,
        totalPages: 3,
        counts: { all: 52, sellers: 20, buyers: 32 },
      },
      ['users', 'items'],
      1,
      25
    );

    assert.equal(paginated.isPaginated, true);
    assert.equal(paginated.items.length, 2);
    assert.equal(paginated.total, 52);
    assert.equal(paginated.page, 2);
    assert.equal(paginated.totalPages, 3);
    assert.deepEqual(paginated.counts, { all: 52, sellers: 20, buyers: 32 });

    const legacy = extractPaginatedList([{ id: 'a' }, { id: 'b' }, { id: 'c' }], ['users'], 1, 2);
    assert.equal(legacy.isPaginated, false);
    assert.equal(legacy.items.length, 3);
    assert.equal(legacy.total, 3);
    assert.equal(legacy.totalPages, 2);
  });
});

