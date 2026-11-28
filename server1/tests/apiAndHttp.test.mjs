import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import zlib from 'node:zlib';

import {
  fetchJsonWithTimeout,
  fetchWithTimeout,
  resetCircuitBreaker
} from '../src/utils/httpClient.js';
import {
  buildPaginationMeta,
  createCompressionMiddleware,
  createRateLimiter,
  parsePaginationParams,
  resolveAuthorizedShopId,
  sendWithETag
} from '../src/utils/apiHelpers.js';
import { escapeRegex } from '../src/shared/utils/regexHelper.js';
import { isOriginAllowed } from '../src/shared/utils/corsHelper.js';

function startTestServer(handler) {
  return new Promise((resolve) => {
    const server = http.createServer(handler);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${address.port}`
      });
    });
  });
}

test('httpClient: fetchWithTimeout aborts slow upstream requests', async () => {
  const { server, baseUrl } = await startTestServer((req, res) => {
    setTimeout(() => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
    }, 300);
  });

  try {
    resetCircuitBreaker(baseUrl);
    await assert.rejects(
      () => fetchWithTimeout(`${baseUrl}/slow`, { timeoutMs: 50, retries: 0 }),
      (err) => err?.name === 'TimeoutError' || err?.name === 'AbortError'
    );
  } finally {
    resetCircuitBreaker(baseUrl);
    server.close();
  }
});

test('httpClient: retries GET once on 5xx and opens circuit breaker after threshold', async () => {
  let hits = 0;
  let mode = 'flaky';

  const { server, baseUrl } = await startTestServer((req, res) => {
    hits += 1;
    if (mode === 'flaky' && hits === 1) {
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'temporary' }));
      return;
    }
    if (mode === 'down') {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'down' }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, hits }));
  });

  try {
    resetCircuitBreaker(baseUrl);
    const flakyRes = await fetchJsonWithTimeout(`${baseUrl}/flaky`, {
      method: 'GET',
      retries: 1,
      retryDelayMs: 10,
      timeoutMs: 1000
    });
    assert.equal(flakyRes.ok, true);
    assert.equal(flakyRes.data.hits, 2);

    mode = 'down';
    for (let i = 0; i < 5; i += 1) {
      const failRes = await fetchJsonWithTimeout(`${baseUrl}/down`, {
        method: 'POST',
        timeoutMs: 1000
      });
      assert.equal(failRes.status, 500);
    }

    await assert.rejects(
      () => fetchJsonWithTimeout(`${baseUrl}/down`, { method: 'GET', retries: 0 }),
      (err) => err?.code === 'CIRCUIT_OPEN' && err?.statusCode === 503
    );
  } finally {
    resetCircuitBreaker(baseUrl);
    server.close();
  }
});

test('escapeRegex: escapes special regex metacharacters safely', () => {
  const input = 'shop-name.*+?^${}()|[]\\test';
  const escaped = escapeRegex(input);
  const re = new RegExp(`^${escaped}$`, 'i');

  assert.equal(re.test(input), true);
  assert.equal(re.test('shop-nameXYZtest'), false);
  assert.equal(escapeRegex(null), '');
});

test('resolveAuthorizedShopId: enforces JWT ownership and rejects cross-tenant overrides', async () => {
  const owned = await resolveAuthorizedShopId({
    auth: { seller_id: 'USR-1', shop_id: 'SHP-1' },
    requestedShopId: 'SHP-1'
  });
  assert.equal(owned, 'SHP-1');

  await assert.rejects(
    () =>
      resolveAuthorizedShopId({
        auth: { seller_id: 'USR-1', shop_id: 'SHP-1' },
        requestedShopId: 'SHP-OTHER'
      }),
    (err) => err?.statusCode === 403
  );

  const fallbackOwned = await resolveAuthorizedShopId({
    auth: { seller_id: 'USR-2' },
    requestedShopId: 'SHP-2',
    lookupShopBySellerId: async (sellerId) => (sellerId === 'USR-2' ? 'SHP-2' : null)
  });
  assert.equal(fallbackOwned, 'SHP-2');

  await assert.rejects(
    () =>
      resolveAuthorizedShopId({
        auth: { seller_id: 'USR-2' },
        requestedShopId: 'SHP-OTHER',
        lookupShopBySellerId: async () => 'SHP-2'
      }),
    (err) => err?.statusCode === 403
  );
});

test('parsePaginationParams & buildPaginationMeta: opt-in behavior and limit capping', () => {
  const omitted = parsePaginationParams({});
  assert.deepEqual(omitted, { enabled: false, page: 1, limit: 0, skip: 0 });

  const capped = parsePaginationParams({ page: '3', limit: '500' }, { defaultLimit: 20, maxLimit: 100 });
  assert.deepEqual(capped, { enabled: true, page: 3, limit: 100, skip: 200 });

  const meta = buildPaginationMeta({ page: 3, limit: 25, total: 55 });
  assert.deepEqual(meta, { page: 3, limit: 25, total: 55, totalPages: 3 });
});

test('sendWithETag: emits ETag/Cache-Control and returns 304 on matching If-None-Match', () => {
  const headers = {};
  let statusCode = 200;
  let sentBody = null;
  let ended = false;

  const makeRes = () => ({
    setHeader: (k, v) => {
      headers[k.toLowerCase()] = v;
    },
    status: (code) => {
      statusCode = code;
      return {
        end: () => {
          ended = true;
        }
      };
    },
    type: () => ({
      send: (body) => {
        sentBody = body;
      }
    })
  });

  const payload = { items: [1, 2, 3] };
  sendWithETag({ headers: {} }, makeRes(), payload, { maxAge: 30 });
  assert.equal(statusCode, 200);
  assert.equal(headers['cache-control'], 'private, max-age=30, must-revalidate');
  assert.ok(headers.etag);
  assert.equal(sentBody, JSON.stringify(payload));

  statusCode = 200;
  ended = false;
  sendWithETag({ headers: { 'if-none-match': headers.etag } }, makeRes(), payload, { maxAge: 30 });
  assert.equal(statusCode, 304);
  assert.equal(ended, true);
});

test('createCompressionMiddleware: gzips large JSON responses and skips small payloads', async () => {
  const middleware = createCompressionMiddleware({ threshold: 1024 });

  const runMiddleware = (acceptEncoding, bodyString) =>
    new Promise((resolve) => {
      const headers = { 'Content-Type': 'application/json' };
      const req = { method: 'GET', headers: { 'accept-encoding': acceptEncoding } };
      const res = {
        statusCode: 200,
        getHeader: (k) => headers[Object.keys(headers).find((h) => h.toLowerCase() === k.toLowerCase())],
        setHeader: (k, v) => {
          headers[k] = v;
        },
        removeHeader: (k) => {
          const match = Object.keys(headers).find((h) => h.toLowerCase() === k.toLowerCase());
          if (match) delete headers[match];
        },
        write: () => true,
        end: (chunk) => {
          resolve({ headers, body: chunk });
        }
      };

      middleware(req, res, () => {
        res.end(bodyString);
      });
    });

  const largePayload = JSON.stringify({ data: 'x'.repeat(2500) });
  const gzipped = await runMiddleware('gzip', largePayload);
  assert.equal(gzipped.headers['Content-Encoding'], 'gzip');
  assert.equal(zlib.gunzipSync(gzipped.body).toString('utf8'), largePayload);

  const smallPayload = JSON.stringify({ ok: true });
  const uncompressed = await runMiddleware('gzip', smallPayload);
  assert.equal(uncompressed.headers['Content-Encoding'], undefined);
  assert.equal(uncompressed.body.toString('utf8'), smallPayload);
});

test('createRateLimiter: enforces sliding window limit with 429 and Retry-After', () => {
  const limiter = createRateLimiter({ windowMs: 60000, max: 2, keyPrefix: 'test-auth' });

  const invoke = (ip) => {
    const headers = {};
    let nextCalled = false;
    let statusCode = 200;
    let jsonPayload = null;
    const req = { ip, headers: {} };
    const res = {
      setHeader: (k, v) => {
        headers[k] = v;
      },
      status: (code) => {
        statusCode = code;
        return {
          json: (body) => {
            jsonPayload = body;
          }
        };
      }
    };
    limiter(req, res, () => {
      nextCalled = true;
    });
    return { nextCalled, statusCode, headers, jsonPayload };
  };

  assert.equal(invoke('10.0.0.1').nextCalled, true);
  assert.equal(invoke('10.0.0.1').nextCalled, true);
  const blocked = invoke('10.0.0.1');
  assert.equal(blocked.nextCalled, false);
  assert.equal(blocked.statusCode, 429);
  assert.ok(Number(blocked.headers['Retry-After']) >= 1);
  assert.equal(invoke('10.0.0.2').nextCalled, true);
});

test('corsHelper: matches exact and wildcard origins consistently', () => {
  const origins = ['http://localhost:3001', 'https://*.openedtrade.com', 'https://*.vercel.app'];
  assert.equal(isOriginAllowed('http://localhost:3001', origins), true);
  assert.equal(isOriginAllowed('https://seller.openedtrade.com', origins), true);
  assert.equal(isOriginAllowed('https://preview-123.vercel.app', origins), true);
  assert.equal(isOriginAllowed('https://evil.example.com', origins), false);
});
