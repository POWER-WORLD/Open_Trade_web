# OpenedTrade Buyer Backend (`server2`)

Buyer-facing Express + TypeScript microservice for authentication, marketplace catalog browsing, cart/watchlist, checkout, orders, service bookings, reviews, and real-time messaging/notifications.

---

## Architecture Overview

- **Runtime**: Node.js 22+, Express 5, TypeScript (strict mode).
- **Databases**:
  - **Neon PostgreSQL** (via `pg.Pool` + `@prisma/adapter-pg` + `@prisma/client`): owns `buyer_users`, `buyer_address`, `buyer_cart`, `orders`, `order_items`, `order_events`, `bookings`, `otps`, `cms_pages`.
  - **MongoDB Atlas** (via `mongoose`): owns `buyer_profiles`, `buyer_sessions`, `buyer_activity_logs`, `buyer_security_logs`, `otp_verifications`, `reviews`, `review_votes`, `review_reports`, `conversations`, `buyer_messages`, `notifications`, `customer_inquiries`, and reads/writes shared catalog & fulfillment collections (`shops`, `products`, `services`, `price_inventory_management`, `price_policies_management`, `seller_notifications`, `shipments`).
- **Real-Time**: Socket.IO (`/socket.io`), with optional Redis adapter (`REDIS_URL`).

---

## Performance Optimizations

### 1. Catalog Caching, Single-Flight Coalescing & O(N) Assembly
- `src/config/cache.ts` provides a unified `CacheService` supporting optional `REDIS_URL` (`ioredis`) with a bounded in-memory LRU fallback (`MAX_MEMORY_ENTRIES = 500`) and single-flight promise coalescing (`getOrSet`) to prevent cache stampedes.
- `src/modules/marketplace/marketplace.service.ts` caches the assembled catalog, categories, and platform metrics (`CATALOG_CACHE_TTL_MS`, default `60000` ms), invalidated on real-time sync events (`POST /api/marketplace/sync/event`) and manual rebuilds (`POST /api/marketplace/sync/rebuild`).
- `src/modules/marketplace/marketplace.helpers.ts` (`buildCatalogLookupMaps`) pre-indexes shops, inventories, policies, and counts into `Map`s so catalog building runs in **O(N)** rather than nested O(N × M).
- `fetchSellerUsersMap` accepts targeted seller IDs (`ANY($1::text[])`) and caches missing-table state cleanly when `seller_users` is not hosted in `BUYER_NEON_DATABASE_URL`.

### 2. Public Catalog Pagination & Compact Payloads
- `GET /api/shops`, `GET /api/products`, `GET /api/services`, and `GET /api/providers` support optional query parameters:
  - `page`, `limit` (capped at `100`)
  - `q` / `search`, `categories`, `subcategories`, `shop` / `shop_id`, `provider` / `provider_id`, `sort` (`newest`, `price_asc`, `price_desc`, `rating`, `popular`)
  - `compact=1` (strips heavy detail blocks & extra gallery images for listing cards)
- Structured/paginated requests return `{ success: true, message, data: { items, total, page, limit, totalPages }, error: null }` without duplicating response arrays. Omitting structured params preserves the legacy array-keyed shape.

### 3. Compression, HTTP Caching & Middleware
- `src/app.ts` enables `compression({ threshold: 1024 })`, weak `ETag`s, and `Cache-Control: public, max-age=30, stale-while-revalidate=120` on public catalog/CMS/review `GET` endpoints (with `private, no-store` on authenticated/buyer/auth/internal/messages routes).
- Lazy database reconnect middleware coalesces concurrent reconnect attempts via single-flight promises in `src/config/db.ts`.

### 4. Database Pooling, Timeouts & Composite Indexes
- **PostgreSQL (`prisma/schema.prisma`, `src/config/db.ts`)**:
  - Pool configured with `max: 10`, `statement_timeout: 15000`, `query_timeout: 15000`, and periodic IPv4 DNS refresh.
  - Composite indexes added: `idx_orders_buyer_created`, `idx_orders_seller_created`, `idx_orders_shop_id`, `idx_order_items_product_id`, `idx_bookings_buyer_created`, `idx_bookings_provider_created`.
  - `ensureOrderSchemaInitialized()` runs once at server startup (`src/server.ts`) rather than on every reconnect.
  - `npm start` and `Dockerfile` run `node dist/server.js` directly without blocking container restarts on `npx prisma db push`; apply schema updates explicitly during deploy/CI via `npm run prisma:push` or Prisma migrations.
- **MongoDB (`src/config/db.ts`, `src/modules/messages/messages.model.ts`, `src/models/review.model.ts`)**:
  - `autoIndex` disabled in `production` (`env.nodeEnv !== 'production'`), with `maxPoolSize: 20`, `minPoolSize: 2`, `serverSelectionTimeoutMS: 5000`, `socketTimeoutMS: 20000`.
  - Compound indexes added on `conversations` (`{ participants: 1, message_created_at: -1 }`) and `buyer_messages` (`{ message_sender_id: 1, createdAt: -1 }`, `{ message_receiver_id: 1, createdAt: -1 }`).
  - Duplicate `Review` Mongoose schema reconciled with `ReviewsRatings`.

### 5. Query Batching & Reliability Fixes
- **Cart, Wishlist & Checkout (`src/modules/buyer/buyer.service.ts`)**: Replaced N+1 single-product/service fetches with batched `marketplaceService.getProductsByIds` and `getServicesByIds` (`$in` queries).
- **Inventory Deduction (`src/modules/orders/inventoryDeductor.ts`)**: Parallelized atomic decrements with rollback on partial failure and fail-closed error handling on seller HTTP fallback (`AbortSignal.timeout(3000)`).
- **Orders & Bookings (`buyer.service.ts`, `internal.controller.ts`)**: Added `page`/`limit` SQL pagination (`take`/`skip`), attached batched `shop_summary` metadata on buyer orders, and pushed `/api/internal/orders` & `/api/internal/bookings` stats/filters to SQL while preserving all dual-DTO canonical + legacy response keys.
- **Reviews & Messaging (`review.service.ts`, `messages.service.ts`, `messages.socket.ts`)**: Replaced full-catalog `getShops()`/`getProviders()` calls with single indexed `getShopSellerAliases` lookups, converted `getEntityRatingStats` to Mongo `$group` aggregation, removed write-on-read mutations in `messages.service.ts`, added `AbortSignal.timeout(2500)` on seller message sync, and scoped Socket.IO presence broadcasts (plus optional `@socket.io/redis-adapter`).
- **Security & Auth (`marketplace.routes.ts`, `auth.routes.ts`, `auth.repository.ts`, `auth.service.ts`)**: Protected `/api/marketplace/sync/rebuild` and `/api/marketplace/admin/items` with `requireInternalKey` + rate limiting, added rate limiters on `/signup` and `/refresh-token`, and prioritized exact indexed lowercase email lookups.

---

## Development & Verification Commands

```bash
# Install dependencies
npm install

# Validate & generate Prisma client
npx prisma validate
npm run prisma:generate

# Push schema changes explicitly before release/deploy
npm run prisma:push

# Typecheck, lint, and run unit tests
npm run typecheck
npm run lint
npm test

# Build & run
npm run build
npm start
```
