# OpenedTrade Workforce Portal (`deliver3`)

Frontend web application for OpenedTrade **Delivery Agents** (`/delivery/*`) and **Service Executors** (`/executor/*`), built with **Next.js 16 (App Router)**, **React 19**, **Tailwind CSS v4**, and **Zustand**.

---

## 1. Performance Architecture

- **Role-Isolated Layouts & Code Splitting**:
  - Authenticated layouts (`src/app/(delivery-agent)/delivery/layout.tsx` and `src/app/(service-executor)/executor/layout.tsx`) mount role-specific shells (`DeliveryShell` and `ExecutorShell`) rather than a monolithic dual-store shell. Delivery routes do not import `serviceExecutionStore` or service-execution mock data, and service-executor routes do not import `deliveryStore` or delivery mock data.
  - `AppShell`, `NotificationRail`, and `TaskStatusIndicator` are pure presentational shell components receiving memoized (`useMemo`) counts and notification items via props.
  - `RegisterPageContent` and `PublicEntryPage` lazy-load `DeliveryAgentApplicationForm` and `ServiceExecutorApplicationForm` via `next/dynamic`, and `PublicEntryPage` conditionally mounts only the active tab (`login`, `register`, or `track`) so hidden tabs do not trigger background network requests.
- **State Subscription Discipline**:
  - Pages and layout shells subscribe to Zustand stores via atomic selectors and `useShallow` (`zustand/react/shallow`), preventing unrelated slice updates (e.g., `notifications`, `earnings`, `performance`) from re-rendering active views.
  - List state (`orders` / `bookings`) is separated from history/settlement state (`historyOrders` / `historyBookings`) so visiting `/delivery/history`, `/delivery/cod`, or `/executor/history` never overwrites active list filters or pagination.
- **Request Safety, Debouncing & Cancellation**:
  - `src/services/http.ts` (`apiRequest`) enforces a `15,000 ms` default request timeout via `AbortController`, composes caller `AbortSignal` instances, and throws typed `ApiError` instances containing HTTP status and validation details.
  - `src/app/(delivery-agent)/delivery/orders/page.tsx` debounces `filters.search` by `300 ms` and aborts superseded in-flight requests (`AbortController`) inside `useDeliveryStore.fetchOrders`.
  - `src/services/delivery.ts` and `src/services/serviceExecution.ts` propagate real HTTP/network errors (`401`, `403`, `4xx`, `5xx`) on reads and mutations instead of swallowing failures into mock responses. Mock fallbacks are strictly gated behind `NEXT_PUBLIC_ENABLE_MOCK_FALLBACK=true` and are never triggered on authenticated `ApiError` responses.
- **Parallel Media Uploads & Route Boundaries**:
  - `ServiceCompletionUploader` uploads before/after proof images concurrently using `Promise.allSettled` with `AbortSignal` and `60,000 ms` upload timeouts in `src/services/cloudinary.ts`.
  - Route-level `loading.tsx` skeletons and `error.tsx` recovery boundaries are configured for both `(delivery-agent)/delivery` and `(service-executor)/executor`.
  - `src/app/layout.tsx` and `src/styles/globals.css` load `Sora` (`--font-sora`) and `Manrope` (`--font-manrope`) via `next/font/google` (`display: "swap"`) mapped to `--font-display` and `--font-body` in `@theme`.

---

## 2. Caching & Session Isolation

- **Strict Private Data Protection**:
  - `apiRequest` in `src/services/http.ts` defaults `cache: "no-store"` whenever an `Authorization` header is present, ensuring private agent/executor endpoints (`/auth/me`, `/delivery/*`, `/executor/*`) are never publicly cached.
  - `trackApplicationStatus` (`/applications/status`) also forces `cache: "no-store"`.
- **In-Memory Client Caching & Deduplication (User-Scoped)**:
  - `useDeliveryStore` and `useServiceExecutionStore` track per-slice freshness timestamps (`SLICE_TTL_MS = 30_000` ms) and in-flight promises to deduplicate concurrent fetches across layouts/pages.
  - Mutations (`updateStatus`, `uploadProof`, `updateBookingStatus`, `uploadCompletionProof`) invalidate affected slice timestamps (`dashboard`, `orders`/`bookings`, `history`, `earnings`, `performance`), and manual **Refresh** actions bypass the TTL via `{ force: true }`.
  - `fetchEligibleShops` (`src/services/applications.ts`) caches public active merchant/shop listings in memory per role for `60_000` ms with in-flight promise deduplication.
- **Session Hydration, Cookies & Logout Cleanup**:
  - `middleware.ts` checks `openatrade_session` and `openatrade_role` cookies to protect `/delivery/*` and `/executor/*` and routes subdomain hosts (`deliveryagent.*`, `serviceexecuter.*`) to the appropriate portal.
  - `src/lib/session.ts` encodes cookie values (`encodeURIComponent`), sets `SameSite=Lax`, and appends `; Secure` when running over `https:`.
  - `useAuthStore` (`src/store/authStore.ts`) hydrates profile state once per session token via deduplicated `GET /auth/me` (`hydrateSession`), clears session state immediately on `401`/`403`, and invokes `registerSessionResetter` callbacks on `logout()` so `useDeliveryStore` and `useServiceExecutionStore` are wiped when signing out.

---

## 3. Build & Runtime Optimization Details

- **`next.config.ts`**:
  - `compress: true` and `poweredByHeader: false`.
  - `images.formats: ["image/avif", "image/webp"]` with `res.cloudinary.com` `remotePatterns`.
  - `experimental.optimizePackageImports: ["lucide-react"]` for tree-shaken icon imports.
- **Next.js 16 Compatibility**:
  - Dynamic detail routes (`src/app/(delivery-agent)/delivery/order/[id]/page.tsx` and `src/app/(service-executor)/executor/booking/[id]/page.tsx`) use `useParams<{ id: string }>()` instead of synchronous `params` props, and render explicit error/not-found recovery states.
  - `(auth)/layout.tsx` resolves portal role from request headers (`x-portal-role`, `host`) on the server and passes it to `AuthHeader`, eliminating client-side effect hydration flicker.

---

## 4. Environment Requirements

Configure environment variables in `.env.local` (never commit secrets or real tokens):

| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `PORT` | No (default `3003`) | Local server port for `next dev` / `next start` |
| `NEXT_PUBLIC_SERVICE_EXECUTOR_API_BASE_URL` | **Yes** | Base URL for `server3` API (e.g. `http://localhost:5003/api`) |
| `NEXT_PUBLIC_BACKEND_API_URL` | Optional | Secondary backend reference URL |
| `NEXT_PUBLIC_PRODUCTION_BACKEND_URL` | Optional | Production `server3` API URL |
| `NEXT_PUBLIC_FRONTEND_URL` | Optional | Canonical frontend deployment URL |
| `NEXT_PUBLIC_APP_NAME` | Optional | Display application title |
| `NEXT_PUBLIC_BRAND_REGION` | Optional | Operational region label |
| `NEXT_PUBLIC_DELIVERY_AGENT_DOMAIN_COM` | Optional | `.com` domain for Delivery Agent portal switcher |
| `NEXT_PUBLIC_DELIVERY_AGENT_DOMAIN_IN` | Optional | `.in` domain for Delivery Agent portal switcher |
| `NEXT_PUBLIC_SERVICE_EXECUTER_DOMAIN_COM` | Optional | `.com` domain for Service Executor portal switcher |
| `NEXT_PUBLIC_SERVICE_EXECUTER_DOMAIN_IN` | Optional | `.in` domain for Service Executor portal switcher |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Yes (fallback set) | Cloudinary cloud name for proof/document uploads |
| `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | Yes (fallback set) | Unsigned Cloudinary upload preset |
| `NEXT_PUBLIC_CLOUDINARY_UNSIGNED_PRESET` | Optional | Legacy alias for upload preset |
| `NEXT_PUBLIC_CLOUDINARY_API_BASE_URL` | Optional | Cloudinary upload API base URL |
| `NEXT_PUBLIC_CLOUDINARY_DELIVERY_BASE_URL` | Optional | Cloudinary asset delivery base URL |
| `NEXT_PUBLIC_ENABLE_MOCK_FALLBACK` | No (default unset/`false`) | Set `"true"` only for offline UI demos without a running `server3` backend |
| `NEXT_PUBLIC_SOCIAL_INSTAGRAM`, `NEXT_PUBLIC_SOCIAL_FACEBOOK`, `NEXT_PUBLIC_SOCIAL_LINKEDIN`, `NEXT_PUBLIC_SOCIAL_TWITTER`, `NEXT_PUBLIC_SOCIAL_YOUTUBE` | Optional | Official brand social links |

---

## 5. Testing & Verification Instructions

Run all checks from `deliver3/`:

```bash
# 1. TypeScript static check
npx tsc --noEmit

# 2. ESLint check
npm run lint

# 3. Production build (requires outbound network access to fonts.googleapis.com for next/font/google)
npm run build

# 4. Run development or production server on port 3003
npm run dev
# or after build:
npm run start
```

> **Note**: In offline/sandboxed environments without access to `fonts.googleapis.com`, `next build` will fail while fetching `Sora` and `Manrope` via `next/font/google`; run `npm run build` in a networked environment or CI pipeline to produce `.next/` production bundles.

