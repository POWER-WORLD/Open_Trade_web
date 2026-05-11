# Sidebar Analysis & Flow (Seller App)

Generated on: 2026-02-27
Workspace: `seller/`

---

## 1) Sidebar flow (runtime)

```mermaid
flowchart TD
  A[App.jsx routes] --> B[SellerLayout.jsx]
  B --> C[Navbar.jsx menu toggle]
  B --> D[DynamicSidebar.jsx]
  D --> E[useSidebarModules.js]
  E --> F[sidebarConfig.js]
  F --> G[coreModules.js]
  F --> H[goodsModules.js]
  F --> I[serviceModules.js]
  D --> J[SidebarSection.jsx]
  J --> K[SidebarMenu.jsx]
  K --> L[react-router Link navigation]
```

### Flow notes
- `App.jsx` wraps seller pages with `SellerLayout`, so sidebar appears on protected seller routes.
- `SellerLayout` sends `currentUser` as `sellerProfile` and current `location.pathname` to `DynamicSidebar`.
- `DynamicSidebar` asks `useSidebarModules(sellerProfile)` for sections/modules, then renders section + menu UI.
- `useSidebarModules` uses `space_type` from seller profile and builds sectioned module lists.
- `SidebarMenu` renders links and expandable submenus.

---

## 2) Sidebar-related files: why created, use, and usage status

## A. Core active sidebar pipeline

| File | Why created | Main use | Used anywhere? | Used by / imported in |
|---|---|---|---|---|
| `src/components/layout/SellerLayout.jsx` | Main seller shell layout | Hosts navbar + sidebar + page content | **Yes (active)** | Imported in `src/App.jsx` for protected seller routes |
| `src/components/layout/DynamicSidebar.jsx` | Current dynamic sidebar component | Renders sidebar UI from profile-driven modules | **Yes (active)** | Imported in `src/components/layout/SellerLayout.jsx` |
| `src/hooks/useSidebarModules.js` | Sidebar module composition hook | Builds section-wise modules from seller `space_type` | **Yes (active)** | Imported in `src/components/layout/DynamicSidebar.jsx` |
| `src/config/sidebarConfig.js` | Sidebar rules/config | Space type normalization, module source selection, section order | **Yes (active)** | Imported in `src/hooks/useSidebarModules.js`; also in `src/contexts/SellerContext.jsx` |
| `src/config/modules/coreModules.js` | Common modules for all seller types | Defines core menu items + routes + submenus | **Yes (active, indirect)** | Imported by `src/config/sidebarConfig.js` |
| `src/config/modules/goodsModules.js` | Goods-specific module definitions | Product/order/inventory/shipping/promotions modules | **Yes (active, indirect)** | Imported by `src/config/sidebarConfig.js` |
| `src/config/modules/serviceModules.js` | Service-specific module definitions | bookings/services/availability/portfolio modules | **Yes (active, indirect)** | Imported by `src/config/sidebarConfig.js` |
| `src/components/layout/SidebarSection.jsx` | Section block renderer | Group heading collapse/expand + list of module entries | **Yes (active)** | Imported in `src/components/layout/DynamicSidebar.jsx` |
| `src/components/layout/SidebarMenu.jsx` | Individual menu + submenu item renderer | Link rendering, active state, submenu expand/collapse | **Yes (active)** | Imported in `src/components/layout/SidebarSection.jsx` |

## B. Sidebar-adjacent / supporting files

| File | Why created | Main use | Used anywhere? | Used by / imported in |
|---|---|---|---|---|
| `src/components/layout/Navbar.jsx` | Header with mobile menu button | Triggers sidebar open/close on mobile via `onMenuClick` | **Yes (active support)** | Imported in `src/components/layout/SellerLayout.jsx` |
| `src/contexts/SellerContext.jsx` | Seller-type/context normalization | Uses `normalizeSpaceType` from sidebar config for flags | **Yes (active support)** | `SellerProvider` used in `src/components/layout/SellerLayout.jsx` |
| `src/App.jsx` | Route registry | Mounts `SellerLayout` on seller routes, enabling sidebar presence | **Yes (active support)** | Entry route file |

## C. Existing but not used in current sidebar runtime

| File | Why created | Main use | Used anywhere? | Current status |
|---|---|---|---|---|
| `src/components/layout/Sidebar.jsx` | Older/static sidebar implementation | Hardcoded menu by seller type/category | **No** | Not imported by current layout (`DynamicSidebar` replaced it) |
| `src/config/modules/hybridModules.js` | Helper to combine goods + service modules | Exports `HYBRID_MODULES` array | **No** | Not imported; current hybrid logic is in `sidebarConfig.js` |
| `SIDEBAR_ROUTES_REFERENCE.md` | Sidebar documentation/reference | Human-readable route/label mapping | **No runtime use** | Documentation only |

## D. Permission-related files (sidebar gating prepared but not active in current flow)

| File | Why created | Main use | Used anywhere? | Current status |
|---|---|---|---|---|
| `src/hooks/useFeaturePermissions.js` | Feature/access gate helper | Checks account status + tier + toggles per feature | **No (currently)** | Not imported in sidebar runtime |
| `src/config/permissions/accountStatusPermissions.js` | Account-status permission map | Restriction rules by account status | **Indirect only via unused hook** | Not in active sidebar flow |
| `src/config/permissions/subscriptionTierPermissions.js` | Subscription-tier permission map | Feature/module limits by tier | **Indirect only via unused hook** | Not in active sidebar flow |
| `src/config/permissions/featureToggles.js` | Feature toggle registry | Global feature metadata and min tier | **Indirect only via unused hook** | Not in active sidebar flow |

---

## 3) How module selection works

`useSidebarModules(sellerProfile)` does:
1. Read `space_type` from profile.
2. Normalize via `normalizeSpaceType(...)` from `sidebarConfig.js`.
3. Get modules:
   - goods: `CORE_MODULES + GOODS_MODULES`
   - services: `CORE_MODULES + SERVICE_MODULES`
   - hybrid_seller: `CORE_MODULES + GOODS_MODULES + SERVICE_MODULES`
4. Deduplicate by module `id`.
5. Group modules by section order from `getSectionOrderBySpaceType(...)`.

Result is rendered by `DynamicSidebar -> SidebarSection -> SidebarMenu`.

---

## 4) Practical usage summary

- **Current active sidebar:** `DynamicSidebar` pipeline (hook + config + module files).
- **Legacy sidebar:** `Sidebar.jsx` (kept in repo, not mounted).
- **Prepared but inactive gating layer:** `useFeaturePermissions` + `config/permissions/*`.
- **Best source of truth for editable menu items:** `src/config/modules/*.js`.

---

## 5) Quick "if you change X, what happens" guide

- Edit module labels/routes/icons: update `src/config/modules/coreModules.js`, `goodsModules.js`, `serviceModules.js`.
- Change which modules show by seller type: update `src/config/sidebarConfig.js`.
- Change section grouping/order: update section arrays in `src/config/sidebarConfig.js`.
- Change sidebar UI behavior: update `DynamicSidebar.jsx`, `SidebarSection.jsx`, `SidebarMenu.jsx`.
- Re-enable role/tier gating later: wire `useFeaturePermissions` into `useSidebarModules.js`.
