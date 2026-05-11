# Sidebar Files: Used vs Unused

Generated on: 2026-02-27
Scope: seller app sidebar implementation and sidebar-related config/docs.

---

## Used sidebar files

### Core runtime sidebar files (actively used)

- `src/components/layout/DynamicSidebar.jsx`
  - Used in: `src/components/layout/SellerLayout.jsx`
  - Purpose: Main sidebar container (mobile overlay, collapse/expand, logout, section rendering).

- `src/components/layout/SidebarSection.jsx`
  - Used in: `src/components/layout/DynamicSidebar.jsx`
  - Purpose: Renders each sidebar section and section-level expand/collapse behavior.

- `src/components/layout/SidebarMenu.jsx`
  - Used in: `src/components/layout/SidebarSection.jsx`
  - Purpose: Renders module item links and submenu toggle/links.

- `src/hooks/useSidebarModules.js`
  - Used in: `src/components/layout/DynamicSidebar.jsx`
  - Purpose: Builds sidebar sections/modules based on seller profile (`space_type`).

- `src/config/sidebarConfig.js`
  - Used in: `src/hooks/useSidebarModules.js`
  - Also used in: `src/contexts/SellerContext.jsx` (space type normalization helpers)
  - Purpose: Sidebar module source selection + section ordering + space type normalization.

### Sidebar module sources (indirectly used by runtime)

- `src/config/modules/coreModules.js`
  - Used in: `src/config/sidebarConfig.js`
  - Purpose: Core menu modules for all seller types.

- `src/config/modules/goodsModules.js`
  - Used in: `src/config/sidebarConfig.js`
  - Purpose: Goods-specific sidebar modules.

- `src/config/modules/serviceModules.js`
  - Used in: `src/config/sidebarConfig.js`
  - Purpose: Service-specific sidebar modules.

### Sidebar host/layout (enables sidebar rendering)

- `src/components/layout/SellerLayout.jsx`
  - Used in: `src/App.jsx` seller protected routes
  - Purpose: Mount point for `DynamicSidebar` and page content layout.

---

## Unused sidebar files

### Unused sidebar component

- `src/components/layout/Sidebar.jsx`
  - Usage check: No imports/usages found in `src/**/*`.
  - Status: Legacy sidebar implementation, not mounted in current route/layout flow.

### Unused sidebar helper module

- `src/config/modules/hybridModules.js`
  - Usage check: `HYBRID_MODULES` export exists but no imports/usages found.
  - Status: Not used; hybrid composition currently handled in `src/config/sidebarConfig.js`.

### Sidebar documentation files (not runtime code)

- `SIDEBAR_ROUTES_REFERENCE.md`
  - Status: Documentation only (no runtime import).

- `SIDEBAR_ANALYSIS_AND_FLOW.md`
  - Status: Documentation only (analysis report).

---

## Quick conclusion

- Current active sidebar system = `DynamicSidebar.jsx` + `SidebarSection.jsx` + `SidebarMenu.jsx` + `useSidebarModules.js` + `sidebarConfig.js` (+ module source files).
- `Sidebar.jsx` is currently unused in runtime.
