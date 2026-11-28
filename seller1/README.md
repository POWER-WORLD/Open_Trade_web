# OpenedTrade Seller Frontend (`seller1`)

Seller dashboard frontend built with Next.js App Router (`[[...slug]]`) hosting a React Router SPA (`src/App.tsx`).

## Build & Development

- **Development**: `npm run dev`
- **Production build (Windows & Webpack compatibility)**: `npx next build --webpack`
  > Note: Default Turbopack (`npm run build`) fails on Windows when creating symlinks/junctions for certain packages (`os error 80`). Use `npx next build --webpack`.
- **Type check**: `npx tsc --noEmit`

## Performance & Architecture Notes

### Routing & Code Splitting
- All SPA views live in `src/views/**` rather than `src/pages/**`, eliminating the legacy Pages+App Router hybrid build.
- `src/App.tsx` lazy-loads route views via `React.lazy` wrapped in `<Suspense fallback={<PageLoader />}>`.
- Heavy export libraries in `src/views/reports/ReportsPage.tsx` (`papaparse`, `xlsx`, `jspdf`) are dynamically imported on demand inside `handleDownload`, and CSV blob URLs are revoked via `URL.revokeObjectURL`.

### API Client Caching, Deduplication & Cancellation
- `src/services/apiClient.ts` provides:
  - In-flight `GET` deduplication (`inFlightGetRequests`) with ref-counted `AbortController` propagation.
  - Short-TTL (10s) bounded in-memory `GET` response cache (max 200 entries), automatically excluding `/api/auth*` and `/api/financial*`.
  - Automatic cache clearing on non-`GET` mutations (`POST`, `PUT`, `PATCH`, `DELETE`) and explicit `clearApiCache()` invocation on logout in `src/contexts/AuthContext.tsx`.
- `AuthContext.tsx` hydrates immediately from valid cached `localStorage` state, fetches `/api/profile/me` and `/api/shop/me` in parallel (`Promise.all`), and memoizes action callbacks and context value.

### Media & Rendering Optimizations
- `buildCloudinaryUrl` in `src/services/cloudinary.ts` injects `f_auto,q_auto` and optional resize/crop transformations into existing `res.cloudinary.com` image URLs when not already transformed.
- Seller views and UI components use `loading="lazy"`, `decoding="async"`, and explicit image dimensions where layout allows.
- `CustomersPage.tsx` renders either mobile cards or desktop table via `matchMedia` and paginates results; `DataTable.tsx` slices client-side when `data.length > pagination.limit`.

