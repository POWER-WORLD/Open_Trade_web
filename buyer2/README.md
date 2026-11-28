# OpenTrade Buyer Platform (`buyer2`)

Production-ready, highly optimized Next.js 16 storefront and TypeScript client for the OpenTrade marketplace ecosystem.

---

## 1. Architecture Overview

OpenTrade uses a **Shared Authoritative Database Architecture**:

```text
                       OPENTRADE SHARED DATABASES
                       /                        \
           Neon PostgreSQL                     MongoDB Atlas
           (neondb)                            (opentrade_seller_db)
           - buyer_users                       - shops
           - buyer_address                     - products
           - buyer_cart                        - services
           - orders                            - price_inventory_management
           - order_items                       - reviews
           - order_events                      - conversations & messages
           - bookings                          - inquiries
           - otps                              - notifications
                 ▲                                   ▲
                 │                                   │
                 └──────────────┬────────────────────┘
                                │ (Direct authoritative access)
                                │
                        Buyer2 Backend (`server2`)
                                ▲ (Port 5002)
                                │
                    Clean Typed API Layer (`src/services/`)
                                │
                        Buyer2 Frontend (`buyer2`)
                                  (Port 3002)
```

- **Zero Duplicate Catalog Data**: Buyer2 directly reads authoritative catalog data from the shared database. It does not duplicate products or shops, and does not depend on Seller1 HTTP bridges.
- **Strict Data Ownership**: Buyers strictly read/modify their own carts, wishlists, orders, inquiries, reviews, and addresses.

---

## 2. API Architecture

All network communication is centralized through:
- [`src/services/api.ts`](file:///d:/Working/work3/buyer2/src/services/api.ts): Canonical typed client (`buyerApi`, `authApi`) with automated JWT refresh token rotation, request deduplication, `AbortSignal` cancellation forwarding, and cache invalidation.
- [`src/services/apiClient.ts`](file:///d:/Working/work3/buyer2/src/services/apiClient.ts): Standardized authenticated caller for messaging, reviews, and inquiries.
- [`src/services/socketClient.ts`](file:///d:/Working/work3/buyer2/src/services/socketClient.ts): Resilient WebSocket client for real-time messaging, order notifications, and status alerts.
- [`src/lib/marketplaceApi.ts`](file:///d:/Working/work3/buyer2/src/lib/marketplaceApi.ts): ISR/SSR catalog fetching supporting paginated & compact projections (`?page=&limit=&q=&category=&shop=&provider=&sort=&compact=1`), legacy/paginated envelope unpacking, and automatic 5xx propagation to Next.js error boundaries.

---

## 3. Authentication & Authorization Flow

1. **Registration / Login**:
   - `POST /auth/signup/send-otp` -> 6-digit OTP stored in Neon PostgreSQL `otps` table.
   - `POST /auth/signup` -> Validates OTP, creates `buyer_users` record, hashes password with bcrypt, returns access JWT (15m expiry) and refresh token (7d expiry).
   - `POST /auth/login` -> Authenticates email/phone and password, returns tokens and `buyer_id`.
2. **Session Persistence**:
   - Access token stored in memory/localStorage.
   - Transparent silent refresh on 401 via `POST /auth/refresh-token`.
3. **Authorization**:
   - Every protected route verifies JWT and enforces `req.user.buyer_id` at the database query level (IDOR protection).

---

## 4. Order & Checkout Flow

```text
Buyer2 UI -> Cart -> Checkout -> POST /buyer/orders
                                         ↓
                        Buyer2 Backend (server2)
                                         ↓
                    1. Atomic Idempotency Check
                    2. Inventory Verification (MongoDB)
                    3. PostgreSQL Transaction:
                       - Insert into `orders`
                       - Insert into `order_items`
                       - Insert into `order_events` (status: 'pending')
                    4. Inventory Deduction (MongoDB $inc)
                    5. Notification dispatched via WebSocket
                                         ↓
                        Shared Authoritative DB
                                         ↓
          Seller1 (Merchant sees order) & Deliver3 (Pickup & Transit)
                                         ↓
             Buyer2 Real-time Order Tracking & Invoice Modal
```

---

## 5. Caching, Rendering & Asset Optimizations

- **Scoped Catalog Pagination & Compact Projections**: Route pages (`/shops`, `/products`, `/services`, `/providers`, `/deals`, `/featured`, `/new`, `/dashboard`, `/product/[id]`, `/shop/[slug]`, `/service/[id]`, `/provider/[slug]`, and `sitemap.ts`) query bounded compact slices (`compact=1`) and platform metrics instead of full 4-collection SSR fan-outs, with direct single-item endpoints (`getProductById`, `getShopBySlug`, `getServiceById`, `getProviderBySlug`) using Next.js ISR (`revalidate: 60`) and cache tags.
- **Category Metrics API Caching**: [`src/app/api/categories/route.ts`](file:///d:/Working/work3/buyer2/src/app/api/categories/route.ts) queries backend `/categories` directly (with bounded compact fallback) and emits `Cache-Control: public, s-maxage=60, stale-while-revalidate=300`.
- **Zero-Dependency Tree-Shakeable SVG Icons**: Global FontAwesome CSS & `.woff2` font payloads were replaced by [`src/components/ui/AppIcon.tsx`](file:///d:/Working/work3/buyer2/src/components/ui/AppIcon.tsx) inline SVGs across all storefront and account views.
- **Cloudinary & Next.js Image Optimization**: [`src/services/cloudinary.ts`](file:///d:/Working/work3/buyer2/src/services/cloudinary.ts) automatically injects `f_auto,q_auto` transformations onto `res.cloudinary.com` delivery URLs, and [`src/components/ui/EcomImage.tsx`](file:///d:/Working/work3/buyer2/src/components/ui/EcomImage.tsx) / `shouldUnoptimizeImage` keep local and Cloudinary images Next-optimized while bypassing optimization only for SVGs, `data:`/`blob:` URIs, and unconfigured third-party hosts.
- **Decoupled Context & Lean Rendering**: [`src/store/marketplaceCategoryContext.tsx`](file:///d:/Working/work3/buyer2/src/store/marketplaceCategoryContext.tsx) isolates catalog data/counts into `MarketplaceCatalogContext`; `TrendingShell` renders bounded non-duplicated slides with visibility-paused rotation; `TrackOrderModal` and `ServiceBookingModal` are code-split via `next/dynamic`; and client workflows paginate lists (`20`/page) with parallelized fetches and `AbortSignal` cleanup.
- **Dynamic User Data** (`/cart`, `/orders`, `/addresses`, `/profile`): `no-store` with client-side deduplication and immediate cache invalidation on write mutations.

---

## 6. Global Naming Standardization

All database fields, API payloads, and internal models strictly use canonical `snake_case`:
- `buyer_id`, `seller_id`, `product_id`, `shop_id`, `order_id`, `order_item_id`, `delivery_id`, `address_id`.

---

## 7. Error Handling & Boundaries

- **Frontend Error Boundaries**: [`src/app/error.tsx`](file:///d:/Working/work3/buyer2/src/app/error.tsx) catches SSR and client rendering errors with clear explanations and retry actions.
- **API Error Normalization**: Safe user-facing error messages without exposing database internals or SQL queries.

---

## 8. Verification & Testing

- **Frontend Type Safety**: `npx tsc --noEmit` -> 0 errors.
- **Frontend Code Quality**: `npm run lint` -> 0 errors, 0 warnings.
- **Frontend Build**: `npm run build` -> 31/31 static & dynamic routes compiled cleanly in `3.0s` (static generation `704.3ms`; CSS reduced `-30.6%` to `165,508 B`; `.woff2` font files reduced `-100%` to `0 B`).
- **Route Cache & API Headers**: `/api/categories` serves `Cache-Control: public, s-maxage=60, stale-while-revalidate=300`; catalog routes serve ISR `s-maxage=60`.
