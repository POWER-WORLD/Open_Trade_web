# OpenedTrade Seller Frontend (`seller1`)

Seller dashboard frontend built with Next.js App Router (`[[...slug]]`) hosting a React Router SPA (`src/App.tsx`).

## Build & Development

- **Development**: `npm run dev`
- **Production build**: `npm run build` (or `npx next build --webpack` on Windows if symlink/junction permissions restrict Turbopack)
- **Type check**: `npx tsc --noEmit`

## Design System & Shell Architecture

### Semantic Tokens & Typography
- `tailwind.config.js` and `src/index.css` define HSL semantic CSS variables:
  - Surfaces & text: `--background`, `--foreground`, `--surface`, `--surface-muted`, `--card`, `--card-foreground`, `--popover`, `--popover-foreground`
  - Brand & feedback: `--primary`, `--secondary`, `--muted`, `--accent`, `--destructive`, `--success`, `--warning`, `--info`, `--border`, `--input`, `--ring`
- `src/app/layout.tsx` and `tailwind.config.js` configure the `font-sans` typography stack (`DM Sans`, `Inter`, `system-ui`, `-apple-system`, `sans-serif`) with `bg-background text-foreground` so builds succeed offline without network font fetches.
- `src/index.css` sets global `:focus-visible` ring styles and `prefers-reduced-motion` handling.

### App Shell & Navigation
- `src/components/layout/SellerLayout.tsx`: Provides a skip-to-content link (`#main-content`), automatic mobile drawer closure on route changes, and responsive sidebar offset.
- `src/components/layout/Navbar.tsx`: Quick-navigation search across active seller modules (`useSidebarModules`), live unread notification count via `getNotifications`, and an accessible account menu with outside-click/Escape dismissal.
- `src/components/layout/DynamicSidebar.tsx`, `SidebarSection.tsx`, `SidebarMenu.tsx`: Space-type-driven navigation (`goods`, `services`, `hybrid_seller`) from `src/config/sidebarConfig.ts` and `src/config/modules/*`, with exact active-route highlighting, collapsed icon actions, semantic `<nav>`/`<button>` controls, and Escape-to-close mobile drawer behavior.

### Shared Primitives (`src/components/common/` & `src/components/ui/`)
- **Feedback & States**: `EmptyState`, `ErrorState` (with retry handler), `LoadingSpinner` (`role="status"`), `SkeletonLoader` / `SkeletonCard`.
- **Modals**: `BaseModal` (accessible `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, Escape key, focus restoration, scrollable body) and `ConfirmationModal` (`variant="default" | "destructive"`).
- **Data & Filters**: `PageHeader`, `MetricCard`, `FilterBar`, `DataTable` (with `EmptyState` fallback and accessible sorting/pagination), `Badge`, `StatusBadge`, `RatingStars`.
- **Forms**: `FormInput`, `FormSelect`, `RichTextEditor`, `OTPInput`, `FileUploadField`, `ProductImagesField`, and unified `DynamicEntityCategoriesForm` (backing `DynamicCategoriesForm` and `DynamicServiceCategoriesForm`).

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
