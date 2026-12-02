# OpenedTrade Admin Frontend (`admin/`)

Next.js 16 (App Router) administration console ("King Panel") running on port `3004`. Designed for **local / self-hosted** operation alongside `server4/` (`:5004`) — not deployed to Vercel.

For full platform architecture and performance engineering details, see:
- [docs/ADMIN_PERFORMANCE.md](file:///d:/Working/work3/docs/ADMIN_PERFORMANCE.md)
- [docs/ADMIN_PLATFORM_DOCUMENTATION.md](file:///d:/Working/work3/docs/ADMIN_PLATFORM_DOCUMENTATION.md)

## Architecture & Performance Highlights

- **BFF Gateway (`src/app/api/admin/[...path]/route.ts`):** Proxies `/api/admin/*` requests to `NEXT_PUBLIC_ADMIN_API_URL` with `x-admin-secret` (`ADMIN_SECRET_KEY`), `cache: 'no-store'`, and a `12_000` ms upstream timeout (`AbortSignal.timeout(12_000)` composed with `request.signal`), returning `504` on timeout and `499` on abort.
- **Client Request Layer (`src/lib/adminClient.ts`):**
  - `adminFetchJson`: In-flight `GET` deduplication, bounded `20_000` ms (`20s`) TTL cache (`MAX_CACHE_ENTRIES = 200`), per-caller `AbortController` + `12_000` ms timeout handling (`AdminApiError`), and automatic cache clearing on `POST`, `PATCH`, `PUT`, and `DELETE`.
  - `buildAdminQueryUrl`: Deterministic query parameter serialization for server-side filtering and pagination.
  - `extractPaginatedList`: Normalizes paginated payloads (`{ items, total, page, limit, totalPages, counts?, summary? }`) and legacy array responses.
- **Bundle & Rendering Optimizations:**
  - `src/app/page.tsx` dynamically imports `src/components/dashboard/DashboardCharts.tsx` (`recharts`) with `next/dynamic(..., { ssr: false })` and `DashboardChartsSkeleton`.
  - `src/hooks/useDebouncedValue.ts` (`300` ms) + `src/components/ui/PaginationBar.tsx` power server-paginated tables (`?page=&limit=&search=&status=&role=&sellerType=&targetType=`).
  - `src/services/cloudinary.ts` (`buildCloudinaryUrl`) injects `w_72,h_72,c_fill,f_auto,q_auto` transforms for catalog/marketplace thumbnails rendered via `next/image` (`width={36} height={36} loading="lazy" decoding="async" unoptimized`).
  - `src/app/(entities)/users/[id]/page.tsx` is modularized under `src/components/users/` with lazy `JSON.stringify` in `UserRawJsonTab.tsx`.
  - `src/app/(entities)/cms/page.tsx` loads pages once on mount, parses `payload.pages ?? payload.users ?? []`, uses `lucide-react` icons, and parallelizes `handleSeedAll` via `Promise.all`.
- **Privacy & Indexing:** `src/app/layout.tsx` (`noindex, nofollow, noarchive, nocache, nosnippet`) and `src/app/robots.ts` disallow crawling; BFF fetch calls use `cache: 'no-store'`.

## Environment Variables (`admin/.env.local`)

Only variable names are listed; never commit `.env.local` or secret values.

- `NEXT_PUBLIC_ADMIN_API_URL` — `server4` `/admin` base URL (e.g., `http://localhost:5004/admin`)
- `ADMIN_SECRET_KEY` — Shared secret sent by the BFF proxy as `x-admin-secret`
- `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` — Cloudinary cloud name
- `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` — Unsigned upload preset
- `NEXT_PUBLIC_CLOUDINARY_UNSIGNED_PRESET` — Fallback unsigned upload preset

## Scripts & Verification

Run from `admin/`:

```powershell
npm run dev       # Start Next.js dev server on port 3004
npx tsc --noEmit  # TypeScript check
npm run lint      # ESLint check
node --experimental-strip-types --test tests/adminClient.test.mjs tests/cloudinary.test.mjs
npm run build     # Production build
npm run start     # Start production server on port 3004
```
