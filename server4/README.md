# OpenedTrade Admin Backend (`server4/`)

Express 5 + TypeScript backend microservice running on port `5004`. Designed for **local / self-hosted** operation alongside `admin/` (`:3004`) — not deployed to Vercel.

For full platform architecture and performance engineering details, see:
- [docs/ADMIN_PERFORMANCE.md](file:///d:/Working/work3/docs/ADMIN_PERFORMANCE.md)
- [docs/ADMIN_PLATFORM_DOCUMENTATION.md](file:///d:/Working/work3/docs/ADMIN_PLATFORM_DOCUMENTATION.md)

## Architecture & Performance Highlights

- **Express 5 Middleware & Lifecycle (`src/server.ts`):**
  - Zero-dependency `node:zlib` `gzip`/`deflate` compression (`src/middleware/compression.ts`, `1024` byte threshold, `Vary: Accept-Encoding`).
  - Security & parsing: `helmet()`, `cors(corsConfig)`, `express.json({ limit: '1mb' })`, `adminAuth` (`x-admin-secret`), plus mounted `notFoundHandler` and `errorHandler` (`src/middleware/error.ts`).
  - Concurrent DB startup (`Promise.allSettled`), `require.main === module` guard, and graceful `SIGTERM`/`SIGINT` shutdown (`shutdownServer()`).
- **Databases & Pooling:**
  - **MongoDB (`src/database/mongodb.ts`):** Primary (`opentrade_admin_db`), Workforce (`opentrade_workforce_db`), and Seller (`opentrade_seller_db`) connections configured with `maxPoolSize: 20`, `minPoolSize: 2`, `serverSelectionTimeoutMS: 5000`, `socketTimeoutMS: 20000`. Disconnected secondary DB getters (`getWorkforceDb()`, `getSellerDb()`) return `null` instead of falling back to `opentrade_admin_db`.
  - **Neon PostgreSQL (`src/database/prisma.ts`, `prisma/schema.prisma`):** Single `PrismaClient` connected to `DELIVERY_NEON_DATABASE_URL` (`delivery_agents`, `service_operators`), shared with `server3`.
- **Caching & Invalidation (`src/utils/cache.ts`):**
  - `adminSummaryCache` (`BoundedTtlCache`, `maxEntries: 128`, `20_000` ms TTL) caches aggregate summaries for `GET /admin/stats`, `GET /admin/delivery/analytics`, and `GET /admin/service/analytics`.
  - Write routes in `src/routes/adminRoutes.ts` and `src/routes/workforceRoutes.ts` call `invalidateAdminSummaryCaches()`. Per-user, order, booking, and review endpoints are not cached in `adminSummaryCache`.
- **Resilient Clients, Pagination & Aggregations:**
  - `src/services/serviceClients.ts` enforces `AbortSignal.timeout(env.INTERNAL_SERVICE_TIMEOUT_MS)` (default `8000` ms), `encodeURIComponent` on CMS keys, `target_type` / `review_status` alignment for `server2`, and `getOrdersWithMeta` / `getBookingsWithMeta`.
  - `src/utils/query.ts` provides `parsePagination`, `buildPaginationMeta`, `paginateArray`, `escapeRegex`, and `matchesSearchTerms` for `?page=&limit=&search=&status=&role=&sellerType=&targetType=`.
  - `workforceRoutes.ts` uses MongoDB `aggregate()` pipelines for `/delivery/analytics`, `/service/analytics`, and `/delivery/cod/status`, atomic `workforce_counters` sequences (`nextSequenceId`), field projections, `Promise.all` parallelization, and async `crypto.pbkdf2` password hashing (`src/utils/password.ts`).

## Environment Variables (`server4/.env`)

See [server4/.env.example](file:///d:/Working/work3/server4/.env.example) for template keys (names only — never commit `.env` or secret values):

- **Required:** `ADMIN_MONGO_DATABASE_URL`, `ADMIN_SECRET_KEY`
- **Databases:** `ADMIN_MONGO_DATABASE_NAME`, `WORKFORCE_MONGO_DATABASE_URL`, `WORKFORCE_MONGO_DATABASE_NAME`, `SELLER_MONGO_DATABASE_URL`, `SELLER_MONGO_DATABASE_NAME`, `DELIVERY_NEON_DATABASE_URL` (shared with `server3`)
- **Services & Timeouts:** `INTERNAL_SERVICE_TIMEOUT_MS` (`8000`), `SELLER_BACKEND_URL`, `BUYER_BACKEND_URL`, `DELIVERY_BACKEND_URL`, `ADMIN_BACKEND_URL`, `SELLER_INTERNAL_API_KEY`, `BUYER_INTERNAL_API_KEY`, `DELIVERY_INTERNAL_API_KEY`, `ADMIN_INTERNAL_API_KEY`, `ALLOWED_ORIGINS`, `PORT` (`5004`)

## Scripts & Verification

Run from `server4/`:

```powershell
npm run prisma:generate  # Generate Prisma client from prisma/schema.prisma
npx tsc --noEmit         # TypeScript check
npm run build            # Compile src/ -> dist/
npm test                 # Run node --test tests/*.test.mjs (offline unit + Express app tests)
npm run dev              # Start dev server with nodemon + ts-node
npm run start            # Run compiled dist/server.js
```

> Note: `package.json` includes `"seed:admin"`, though `scripts/seed-admin-db.ts` is not present in this repository.
