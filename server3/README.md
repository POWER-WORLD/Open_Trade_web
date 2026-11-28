# Server3 — OpenedTrade Delivery & Service Execution Backend

Express + TypeScript backend powering the OpenedTrade Delivery Agent (`delivery_person`) and Service Executor (`service_operator`) portals, onboarding workflows, and internal workforce APIs.

---

## 1. Performance Architecture

- **PostgreSQL Pool & Transactions (`src/db/pool.ts`)**
  - Uses `pg.Pool` with configurable bounds and session/statement timeouts (`PG_POOL_MAX`, `PG_IDLE_TIMEOUT_MS`, `PG_CONNECTION_TIMEOUT_MS`, `PG_STATEMENT_TIMEOUT_MS`, `PG_QUERY_TIMEOUT_MS`, `PG_IDLE_IN_TX_TIMEOUT_MS`).
  - Refreshes Neon IPv4 DNS resolution on a configurable TTL (`PG_DNS_CACHE_TTL_MS`, default `60000` ms) rather than caching a single startup IP permanently.
  - `query()` / `queryOne()` retry transient socket/timeout errors and throw on failure so mutations, transactions, and authentication never fail silently.
  - `withTransaction()` wraps multi-step `UPDATE` + status/proof `INSERT` operations in `BEGIN` / `COMMIT` / `ROLLBACK` with optimistic status checks (`WHERE ... AND delivery_status = $expected` / `service_status IS NOT DISTINCT FROM $expected`).
  - `safeReadQuery()` / `safeReadOne()` log exact PostgreSQL error codes and return safe empty fallbacks for legacy read-only queries subject to cross-service schema drift.

- **Single-Query Conditional Aggregates & SARGable Predicates (`src/modules/delivery/delivery.service.ts`, `src/modules/serviceExecutor/serviceExecutor.service.ts`)**
  - `deliveryService.getDashboard()` collapses five sequential `orders` count/sum/avg queries into one `COUNT(*) FILTER (...)` / `SUM(...) FILTER (...)` aggregate query executed concurrently with `listOrders()` via `Promise.all`.
  - `deliveryService.getPerformance()` collapses four sequential `orders` queries into one aggregate query.
  - `deliveryService.getAssignedOrders()` and `listOrders()` omit the unused `LEFT JOIN order_items` + `json_agg` aggregation and run `COUNT(*)` concurrently with the paginated data fetch.
  - `serviceExecutorService.getDashboard()` collapses summary and today counts into one query executed concurrently with `listBookings()`.
  - Daily metrics use index-friendly range predicates (`>= CURRENT_DATE AND < CURRENT_DATE + INTERVAL '1 day'`) instead of `::date` casts; status log fetches are bounded with `LIMIT 100`.

- **Runtime MongoDB Connection & Background Indexes (`src/database/mongodb.ts`)**
  - `connectMongoDB()` deduplicates concurrent cold-start connections with an in-flight `connectPromise` lock, configures `serverSelectionTimeoutMS: 5000`, `socketTimeoutMS: 20000`, `connectTimeoutMS: 10000`, and resets state on `disconnected` / `error` events.
  - `ensureWorkforceIndexes()` idempotently creates `{ background: true }` indexes across `delivery_agents`, `service_executors`, `delivery_agent_applications`, `service_executor_applications`, `delivery_assignments`, `service_assignments`, `work_sessions`, and `earnings`.
  - `ensureMongoConnected` middleware is attached only to routes that query MongoDB (`/api/auth/login`, `/api/auth/update-password`, `/api/auth/change-password`, `/api/applications/delivery-agent`, `/api/applications/service-executor`, `/api/applications/status`, and `/api/internal/workforce/*` after key validation), leaving `/api/auth/me`, `/api/applications/shops`, `/api/delivery/*`, and `/api/executor/*` free of MongoDB wait overhead.

- **Built-in Gzip Response Compression (`src/app.ts`)**
  - `gzipResponseMiddleware` uses Node's built-in `node:zlib` (`Z_BEST_SPEED`) to compress `application/json` and `text/*` responses larger than `1024` bytes when the client sends `Accept-Encoding: gzip`, setting `Vary: Accept-Encoding`.

- **Non-Blocking Password Verification & Concurrent Auth (`src/utils/password.ts`, `src/modules/auth/auth.service.ts`)**
  - `verifyPassword()` uses async `promisify(crypto.pbkdf2)` instead of blocking `pbkdf2Sync`, while maintaining compatibility with `bcrypt`, `pbkdf2$...`, and `server4` legacy base64 temporary password hashes.
  - `authService` escapes `$regex` inputs, parallelizes `authenticateAny()` role lookups, `checkMustChangePassword()` checks, and `updateInitialPassword()` Neon + MongoDB updates via `Promise.all`.

---

## 2. Caching Configuration

- **Public Shop Discovery (`GET /api/applications/shops`)**
  - In-memory TTL cache in `src/modules/applications/application.service.ts`: `60` seconds TTL (`SHOPS_CACHE_TTL_MS = 60_000`), bounded to `10` entries (`SHOPS_CACHE_MAX_ENTRIES = 10`), keyed by normalized role (`all`, `delivery-agent`, `service-executor`), and populated only on non-empty upstream responses.
  - Upstream fetches to `ADMIN_API_URL/shops` and `SELLER_BACKEND_URL/api/internal/shops?page=1&limit=200` enforce a `4000` ms `AbortSignal.timeout`.
  - Response header (`src/modules/applications/application.controller.ts`): `Cache-Control: public, max-age=60, stale-while-revalidate=30`.

- **Private & Authenticated Endpoints**
  - `noStoreCacheMiddleware` (`src/app.ts`) sets `Cache-Control: no-store, no-cache, must-revalidate, private` and `Pragma: no-cache` on `/api/auth`, `/api/delivery`, `/api/executor`, and `/api/internal/workforce`.
  - `GET /api/applications/status` explicitly sets `Cache-Control: no-store, no-cache, must-revalidate, private` so onboarding status and `temporaryPassword` (exposed only when `mustChangePassword === true`) are never cached.

---

## 3. Build & Runtime Optimization Details

- **TypeScript Build (`tsconfig.json`, `package.json`)**: `npm run build` compiles `src/**/*.ts` to `dist/` using `tsc -p tsconfig.json` (`strict: true`, target `ES2020`, CommonJS). Production entrypoint is `node dist/server.js` (and `api/index.ts` exports `app` for serverless deployment).
- **JSON Payload Limit (`src/app.ts`)**: `express.json({ limit: '256kb' })` accommodates multi-document onboarding `uploads[]` and completion proof URLs without allowing oversized payloads.
- **CORS (`src/app.ts`)**: Allows configured `CORS_ORIGINS`, local dev hosts, `*.openedtrade.com`, `*.openedtrade.in`, `*.vercel.app`, and originless server-to-server requests; rejects unrecognized origins in `NODE_ENV=production` cleanly (`callback(null, false)`).
- **Structured Logging & Redaction (`src/config/logger.ts`)**: `pino` runs at `warn` in `production`, `info` in `development`, and `silent` in `test`, redacting `authorization`, `password`, `passwordHash`, `temporaryPassword`, `token`, `secret`, `x-internal-service-key`, and `x-admin-secret`.
- **Graceful Shutdown (`src/server.ts`)**: `SIGINT` and `SIGTERM` trigger `shutdown()`, which closes the HTTP server, drains `pool.end()`, disconnects `mongoose`, and arms an `.unref()` `10s` force-exit timer to prevent hung keep-alive sockets from blocking container termination.

---

## 4. Environment Requirements

All environment variables are validated at startup in `src/config/env.ts` (never commit `.env` or echo variable values in logs or docs):

- **Application**: `APP_NAME`, `NODE_ENV`, `PORT`, `BASE_URL`
- **Databases (MongoDB & Neon PostgreSQL)**: `WORKFORCE_MONGO_DATABASE_URL`, `DELIVERY_MONGO_DATABASE_URL`, `DELIVERY_MONGO_DATABASE_NAME`, `DELIVERY_MONGO_CLUSTER_NAME`, `DELIVERY_NEON_DATABASE_URL` *(required)*, `DELIVERY_POSTGRES_DATABASE_NAME`
- **PostgreSQL Pool & Timeout Tuning (optional)**: `PG_POOL_MAX`, `PG_IDLE_TIMEOUT_MS`, `PG_CONNECTION_TIMEOUT_MS`, `PG_STATEMENT_TIMEOUT_MS`, `PG_QUERY_TIMEOUT_MS`, `PG_IDLE_IN_TX_TIMEOUT_MS`, `PG_DNS_CACHE_TTL_MS`
- **Auth & Cookies**: `JWT_SECRET` *(required)*, `JWT_REFRESH_SECRET`, `JWT_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN`, `COOKIE_SECRET`
- **Internal S2S & Admin**: `INTERNAL_SERVICE_KEY`, `SELLER_INTERNAL_API_KEY`, `BUYER_INTERNAL_API_KEY`, `DELIVERY_INTERNAL_API_KEY`, `ADMIN_INTERNAL_API_KEY`, `ADMIN_API_URL`, `ADMIN_SECRET_KEY`
- **CORS & Service URLs**: `CORS_ORIGINS`, `SELLER_FRONTEND_URL`, `BUYER_FRONTEND_URL`, `DELIVERY_FRONTEND_URL`, `ADMIN_FRONTEND_URL`, `SELLER_BACKEND_URL`, `BUYER_BACKEND_URL`, `DELIVERY_BACKEND_URL`, `ADMIN_BACKEND_URL`, `DELIVERY_VERCEL_FRONTEND_URL`, `DELIVERY_VERCEL_BACKEND_URL`, `DELIVERY_AGENT_DOMAIN_COM`, `DELIVERY_AGENT_DOMAIN_IN`, `SERVICE_EXECUTER_DOMAIN_COM`, `SERVICE_EXECUTER_DOMAIN_IN`
- **External Integrations (optional)**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM`, `REDIS_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_UPLOAD_PRESET`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_API_BASE_URL`, `CLOUDINARY_DELIVERY_BASE_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SOCIAL_INSTAGRAM_URL`, `SOCIAL_FACEBOOK_URL`, `SOCIAL_LINKEDIN_URL`, `SOCIAL_TWITTER_URL`, `SOCIAL_YOUTUBE_URL`

---

## 5. Performance Testing & Verification Instructions

1. **Typecheck & Build**:
   ```bash
   cd server3
   npm run build
   ```
2. **Start Production Build Locally**:
   ```bash
   npm start
   ```
3. **Probe Health, Auth Boundaries, Caching Headers & Compression**:
   ```bash
   curl -i http://localhost:5003/health
   curl -i http://localhost:5003/api/health
   curl -i http://localhost:5003/api/auth/me
   curl -i http://localhost:5003/api/applications/shops
   curl -i -H "Accept-Encoding: gzip" http://localhost:5003/api/delivery/orders
   ```
   - `/api/auth/me` without a bearer token should return `401` with `Cache-Control: no-store, no-cache, must-revalidate, private`.
   - `/api/applications/shops` should return `200` with `Cache-Control: public, max-age=60, stale-while-revalidate=30`.
   - JSON responses exceeding `1024` bytes with `Accept-Encoding: gzip` should include `Content-Encoding: gzip` and `Vary: Accept-Encoding`.

---

## 6. Important Operational Considerations

- **Cross-Database Schema Drift (`DELIVERY_NEON_DATABASE_URL` vs `BUYER_NEON_DATABASE_URL`)**:
  - `server3` shares `delivery_agents` and `service_operators` on `DELIVERY_NEON_DATABASE_URL` with `server4` (credentials & worker status SSOT).
  - However, `server3`'s `delivery.service.ts` and `serviceExecutor.service.ts` query `orders`, `order_items`, `buyer_users`, and `bookings` on `DELIVERY_NEON_DATABASE_URL` using legacy column names (`total_amount`, `delivery_status`, `assigned_delivery_agent_id`, `address`, `payment_type`, `full_name`, `assigned_executor_id`, `service_address`), whereas `server2` writes buyer orders and bookings to `BUYER_NEON_DATABASE_URL` using canonical columns (`order_total_amount`, `order_shipping_status`, `delivery_id`, `order_shipping_address`, `order_payment_method`, `buyer_full_name`).
  - Until cross-service schema/database unification is implemented, read-only endpoints in `server3` intentionally use `safeReadQuery()` / `safeReadOne()` so missing tables or column mismatches log the exact PostgreSQL error code (`42P01`, `42703`, etc.) and return empty lists/zero stats instead of crashing the portal, while mutations (`updateOrderStatus`, `saveProof`, `saveLocation`, `updateBookingStatus`) fail loudly.
- **Internal Admin Modules**: `src/modules/admin/delivery/` and `src/modules/admin/service-executor/` are currently unmounted in `src/app.ts`; do not mount them without adding dedicated admin authentication middleware and initializing `setMongoDb()`.
