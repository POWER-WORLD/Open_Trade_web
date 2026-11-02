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
- [`src/services/api.ts`](file:///d:/Working/work3/buyer2/src/services/api.ts): Canonical typed client (`buyerApi`, `authApi`) with automated JWT refresh token rotation, request deduplication, and cache invalidation.
- [`src/services/apiClient.ts`](file:///d:/Working/work3/buyer2/src/services/apiClient.ts): Standardized authenticated caller for messaging, reviews, and inquiries.
- [`src/services/socketClient.ts`](file:///d:/Working/work3/buyer2/src/services/socketClient.ts): Resilient WebSocket client for real-time messaging, order notifications, and status alerts.
- [`src/lib/marketplaceApi.ts`](file:///d:/Working/work3/buyer2/src/lib/marketplaceApi.ts): ISR/SSR catalog fetching with automatic 5xx propagation to Next.js error boundaries.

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

## 5. Caching & Invalidation Strategy

- **Static Catalog Data** (`/products`, `/shops`, `/services`, `/providers`): Next.js Incremental Static Regeneration (ISR) with `revalidate: 60` and on-demand cache tags.
- **Dynamic User Data** (`/cart`, `/orders`, `/addresses`, `/profile`): `no-store` with client-side deduplication and immediate cache invalidation on write mutations.
- **Backend Catalog Cache**: 15-minute in-memory catalog cache with granular single-item lookups directly querying indexed MongoDB collections (`product_id`, `product_slug`, `shop_slug`).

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
- **Frontend Code Quality**: `npm run lint` -> 0 errors.
- **Frontend Build**: `npm run build` -> 28/28 static & dynamic routes compiled successfully.
- **Backend Type Safety**: `npm run typecheck` in `server2` -> 0 errors.
- **Backend Tests**: `npm test` in `server2` -> 11/11 order state machine and lifecycle tests passed.
