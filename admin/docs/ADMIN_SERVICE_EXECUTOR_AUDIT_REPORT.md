# Admin Delivery and Service Executor Audit Report

Date: 2026-05-13

## Scope

This audit covered the implemented admin delivery and service executor UI surfaces, the shared UI primitives they depend on, and the `server3` application and admin proxy routes that should power the new workflows.

## Executive Summary

The implementation is structurally complete and the workspace check returned no compile errors for the currently touched files. The main risk is not syntax, but integration: most of the new admin pages are calling API paths that the admin app does not actually expose, so the pages will fail at runtime unless the proxy layer is extended or the pages are repointed to the real backend URLs.

## Findings

### High

1. The new delivery and service admin pages fetch endpoints that do not exist in the admin proxy.

The admin app currently exposes only [admin/src/app/api/admin/[resource]/route.ts](../src/app/api/admin/[resource]/route.ts) and [admin/src/app/api/admin/users/route.ts](../src/app/api/admin/users/route.ts). The generic proxy only allows `buyers`, `sellers`, `shops`, `providers`, `products`, and `services`, but the new pages call paths such as `/api/admin/delivery/...` and `/api/admin/service/...`.

Affected files include [admin/src/app/delivery/pending-applications/page.tsx](../src/app/delivery/pending-applications/page.tsx), [admin/src/app/delivery/pending-applications/[applicationId]/page.tsx](../src/app/delivery/pending-applications/[applicationId]/page.tsx), [admin/src/app/service/pending-applications/page.tsx](../src/app/service/pending-applications/page.tsx), and the related active/analytics/assignment/suspended pages.

Impact: the UI will compile, but the data loads and mutation actions will 404 at runtime.

2. The service application detail page references `useToast()` without importing it.

In [admin/src/app/service/pending-applications/[applicationId]/page.tsx](../src/app/service/pending-applications/[applicationId]/page.tsx), `const toast = useToast();` is present but `useToast` is not imported. The file also does not use the `toast` variable directly.

Impact: this is a hard runtime/compile risk once that file is exercised, even if the current workspace check did not surface it.

3. The shared delivery analytics card has a class parsing bug.

In [admin/src/components/delivery/DeliveryAnalyticsCard.tsx](../src/components/delivery/DeliveryAnalyticsCard.tsx), the `colorStyles` string is split into only four variables even though it contains more than four Tailwind tokens. That produces malformed class assignment and incorrect styling.

Impact: the component can render with broken classes and inconsistent colors if it is used.

### Medium

4. The service executor backend admin service is still a scaffold, not a wired implementation.

[server3/src/modules/admin/service-executor/service-executor.service.ts](../../server3/src/modules/admin/service-executor/service-executor.service.ts) still throws in `getDb()`, uses base64 placeholder password handling, and is not wired into a real MongoDB connection. Even if the routes were mounted, the service would fail until the database integration is completed.

Impact: the backend admin API for service executors is not production-ready.

5. The new admin-facing service routes do not line up with the mounted backend routes.

`server3` mounts application and operational routes at `/api/applications`, `/api/delivery`, and `/api/executor` in [server3/src/app.ts](../../server3/src/app.ts). The admin UI pages, however, are calling `/api/admin/service-applications`, `/api/admin/service/executors`, and related admin paths that are not wired anywhere in the backend or proxy layer.

Impact: the mirrored service management UI is isolated from the backend until a routing strategy is added.

6. Several pages still rely on static or placeholder data for key operational views.

Examples include the delivery and service analytics dashboards, the active service/delivery pages, and the assignments pages. These pages are visually complete, but their content is mostly static or mock-driven.

Impact: the dashboard looks finished, but operational data fidelity is limited.

### Low

7. A few shared UI primitives are functional but not fully polished for reuse.

`ApprovalModal`, `ConfirmDialog`, `LightboxViewer`, and `SortableTable` are all workable, but some pages still mix these with browser `alert()` calls and local state resets. That makes the UX less consistent than it could be.

Impact: not a blocker, but it leaves uneven interaction patterns across the admin experience.

## Verified

- The currently checked touched files did not report compile errors from the workspace error scanner.
- The admin sidebar includes both the delivery and service executor sections.
- The shared UI primitives were added cleanly and are reusable across the mirrored screens.

## Recommendation Priority

1. Add or repoint backend routes so the admin pages can actually load data and submit actions.
2. Fix the missing `useToast` import in the service application detail page.
3. Repair `DeliveryAnalyticsCard` class composition or replace it with a simpler class map.
4. Wire `server3/src/modules/admin/service-executor/service-executor.service.ts` to a real database connection and replace the placeholder password logic.
5. Replace remaining static dashboards with real backend data once the route layer exists.

## Bottom Line

The implementation is directionally correct and the UI scaffolding is in place, but the current admin delivery/service workflows are not end-to-end functional yet because the frontend is pointing at API routes that do not exist in the admin app or backend mount structure.# Admin Delivery and Service Executor Audit Report

Date: 2026-05-13

## Scope

This audit covered the implemented admin delivery and service executor UI surfaces, the shared UI primitives they depend on, and the `server3` application and admin proxy routes that should power the new workflows.

## Executive Summary

The implementation is structurally complete and the workspace check returned no compile errors for the currently touched files. The main risk is not syntax, but integration: most of the new admin pages are calling API paths that the admin app does not actually expose, so the pages will fail at runtime unless the proxy layer is extended or the pages are repointed to the real backend URLs.

## Findings

### High

1. The new delivery and service admin pages fetch endpoints that do not exist in the admin proxy.

The admin app currently exposes only [admin/src/app/api/admin/[resource]/route.ts](../src/app/api/admin/[resource]/route.ts) and [admin/src/app/api/admin/users/route.ts](../src/app/api/admin/users/route.ts). The generic proxy only allows `buyers`, `sellers`, `shops`, `providers`, `products`, and `services`, but the new pages call paths such as `/api/admin/delivery/...` and `/api/admin/service/...`.

Affected files include [admin/src/app/delivery/pending-applications/page.tsx](../src/app/delivery/pending-applications/page.tsx), [admin/src/app/delivery/pending-applications/[applicationId]/page.tsx](../src/app/delivery/pending-applications/[applicationId]/page.tsx), [admin/src/app/service/pending-applications/page.tsx](../src/app/service/pending-applications/page.tsx), and the related active/analytics/assignment/suspended pages.

Impact: the UI will compile, but the data loads and mutation actions will 404 at runtime.

2. The service application detail page references `useToast()` without importing it.

In [admin/src/app/service/pending-applications/[applicationId]/page.tsx](../src/app/service/pending-applications/[applicationId]/page.tsx), `const toast = useToast();` is present but `useToast` is not imported. The file also does not use the `toast` variable directly.

Impact: this is a hard runtime/compile risk once that file is exercised, even if the current workspace check did not surface it.

3. The shared delivery analytics card has a class parsing bug.

In [admin/src/components/delivery/DeliveryAnalyticsCard.tsx](../src/components/delivery/DeliveryAnalyticsCard.tsx), the `colorStyles` string is split into only four variables even though it contains more than four Tailwind tokens. That produces malformed class assignment and incorrect styling.

Impact: the component can render with broken classes and inconsistent colors if it is used.

### Medium

4. The service executor backend admin service is still a scaffold, not a wired implementation.

[server3/src/modules/admin/service-executor/service-executor.service.ts](../../server3/src/modules/admin/service-executor/service-executor.service.ts) still throws in `getDb()`, uses base64 placeholder password handling, and is not wired into a real MongoDB connection. Even if the routes were mounted, the service would fail until the database integration is completed.

Impact: the backend admin API for service executors is not production-ready.

5. The new admin-facing service routes do not line up with the mounted backend routes.

`server3` mounts application and operational routes at `/api/applications`, `/api/delivery`, and `/api/executor` in [server3/src/app.ts](../../server3/src/app.ts). The admin UI pages, however, are calling `/api/admin/service-applications`, `/api/admin/service/executors`, and related admin paths that are not wired anywhere in the backend or proxy layer.

Impact: the mirrored service management UI is isolated from the backend until a routing strategy is added.

6. Several pages still rely on static or placeholder data for key operational views.

Examples include the delivery and service analytics dashboards, the active service/delivery pages, and the assignments pages. These pages are visually complete, but their content is mostly static or mock-driven.

Impact: the dashboard looks finished, but operational data fidelity is limited.

### Low

7. A few shared UI primitives are functional but not fully polished for reuse.

`ApprovalModal`, `ConfirmDialog`, `LightboxViewer`, and `SortableTable` are all workable, but some pages still mix these with browser `alert()` calls and local state resets. That makes the UX less consistent than it could be.

Impact: not a blocker, but it leaves uneven interaction patterns across the admin experience.

## Verified

- The currently checked touched files did not report compile errors from the workspace error scanner.
- The admin sidebar includes both the delivery and service executor sections.
- The shared UI primitives were added cleanly and are reusable across the mirrored screens.

## Recommendation Priority

1. Add or repoint backend routes so the admin pages can actually load data and submit actions.
2. Fix the missing `useToast` import in the service application detail page.
3. Repair `DeliveryAnalyticsCard` class composition or replace it with a simpler class map.
4. Wire `server3/src/modules/admin/service-executor/service-executor.service.ts` to a real database connection and replace the placeholder password logic.
5. Replace remaining static dashboards with real backend data once the route layer exists.

## Bottom Line

The implementation is directionally correct and the UI scaffolding is in place, but the current admin delivery/service workflows are not end-to-end functional yet because the frontend is pointing at API routes that do not exist in the admin app or backend mount structure.