# OpenedTrade Seller Backend (`server1`)

Node.js / Express backend for the OpenedTrade Seller Portal (`seller1`), handling seller identity, shop management, catalog/pricing/SKU/promotions/shipping, messaging/notifications, financials, workforce proxying, and internal cross-platform synchronization.

## Architecture & Key Modules

- **Entrypoints**:
  - `src/server.js`: Standalone HTTP + Socket.IO server (`port 5001` by default) with parallel MongoDB/PostgreSQL initialization and `SIGINT`/`SIGTERM` graceful connection draining (`httpServer`, Socket.IO, `pgPool`, Mongoose, and Redis cache).
  - `api/index.js` (`vercel.json`): Serverless Express export with lazy, retry-safe DB initialization (`src/app.js`).
- **Middleware Pipeline (`src/app.js`, `src/utils/apiHelpers.js`)**:
  - `helmet()` security headers and precompiled wildcard CORS (`src/shared/utils/corsHelper.js`).
  - Built-in `node:zlib` (`br` / `gzip`) response compression for compressible payloads `>= 1024` bytes (`Vary: Accept-Encoding`).
  - Sliding-window rate limiting on `/api/auth` (`429` + `Retry-After`) and `Cache-Control: private, no-store` on `/api/auth`, `/api/seller`, `/api/financial`, and `/api/internal`.
  - Conditional `ETag` + `304 Not Modified` responses (`sendWithETag`) on semi-static reads (`products`, `services`, `portfolio`, `shipping/settings`, `shipping/partners`).

## Performance, Caching & Resilience

- **Outbound HTTP Resilience (`src/utils/httpClient.js`)**:
  - `fetchWithTimeout` and `fetchJsonWithTimeout` enforce `AbortSignal.timeout(8000)` (configurable), bounded retries (`1` retry on `GET` 5xx/network failures; `0` on mutations), and a per-origin circuit breaker (opens after 5 consecutive failures for 15s).
  - Used across cross-service calls to `server2` (orders, bookings, dashboard, reviews, shipping, event sync) and `server4` (workforce).
- **Distributed & In-Memory Caching (`src/utils/cacheService.js`)**:
  - Redis-backed cache (`REDIS_URL`) with single-flight request coalescing and a bounded LRU in-memory fallback (max 500 entries, max 30s TTL).
  - Read caches for `products`, `services`, `price-inventory`, `price-policies`, `sku`, `promotions`, `shipping/settings`, `shipping/partners`, `portfolio`, and `seller/dashboard/stats`, invalidated immediately on writes and internal sync mutations.
- **Tenant Isolation & Backward-Compatible Pagination (`src/utils/apiHelpers.js`)**:
  - `resolveAuthorizedShopId` enforces JWT `seller_id` / `shop_id` ownership on product and service routes (rejecting mismatched client-supplied `shop_id` / `provider_id` with `403`).
  - `parsePaginationParams` provides opt-in `?page=&limit=` pagination (capped at `maxLimit`) across catalog, pricing, SKU, promotions, shipping, and `/api/internal/*` list endpoints while preserving legacy response shapes when omitted.
- **Serverless Sync Safety (`src/shared/utils/eventDispatcher.js`)**:
  - Parallelizes dependent Mongo lookups and registers background sync promises with Vercel's `waitUntil` context when present.

## Verification & Testing

```bash
# Typecheck
npx tsc --noEmit

# Build to dist/
npm run build

# Run unit tests (Node built-in test runner)
node --test tests/dbAndCache.test.mjs tests/apiAndHttp.test.mjs
```
