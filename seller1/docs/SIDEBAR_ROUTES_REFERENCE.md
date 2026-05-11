# Sidebar Routes & Labels Reference

This document maps how sidebar items are built and shown in the seller app, including module **value (`id`)**, **label**, and **routes**.

## 1) Sidebar data flow (how it shows in UI)

1. `SellerLayout.jsx` passes `currentUser` + `location.pathname` to `DynamicSidebar`.
2. `DynamicSidebar.jsx` calls `useSidebarModules(sellerProfile)`.
3. `useSidebarModules.js`:
   - Gets modules from `getModulesBySpaceType(space_type)`.
  - Does **not** apply account/subscription/feature gating (temporarily bypassed).
  - Keeps goods + service modules separate for `hybrid_seller` (no combined `sales_management` module).
   - Groups modules by section order.
4. `SidebarSection.jsx` renders section blocks.
5. `SidebarMenu.jsx` renders module link + expandable submenus.

## 2) Source files related to sidebar

- `src/config/sidebarConfig.js`
- `src/config/modules/coreModules.js`
- `src/config/modules/goodsModules.js`
- `src/config/modules/serviceModules.js`
- `src/config/modules/hybridModules.js` (helper export; not used directly in `sidebarConfig.js`)
- `src/hooks/useSidebarModules.js`
- `src/hooks/useFeaturePermissions.js` *(currently not used by sidebar visibility)*
- `src/config/permissions/accountStatusPermissions.js` *(currently bypassed for sidebar visibility)*
- `src/config/permissions/subscriptionTierPermissions.js` *(currently bypassed for sidebar visibility)*
- `src/config/permissions/featureToggles.js` *(currently bypassed for sidebar visibility)*
- `src/components/layout/DynamicSidebar.jsx`
- `src/components/layout/SidebarSection.jsx`
- `src/components/layout/SidebarMenu.jsx`
- `src/components/layout/SellerLayout.jsx`
- `src/App.jsx` (actual route registration)

## 3) Space type → module sources

- `goods` → `CORE_MODULES + GOODS_MODULES`
- `services` → `CORE_MODULES + SERVICE_MODULES`
- `hybrid_seller` → `CORE_MODULES + GOODS_MODULES + SERVICE_MODULES`

Section order used for all three: 
`Dashboard → Sales Management → Catalog → Operations → Marketing → Performance → Financial → Communication → Reputation → Account`

## 4) Sidebar modules (value/id, label, route, section)

## 4.1 Core modules (all seller types)

| id (value) | label | main route | section |
|---|---|---|---|
| `dashboard` | Dashboard | `/seller/dashboard` | Dashboard |
| `financial` | Financial Management | `/seller/payments` | Financial |
| `analytics` | Analytics & Reports | `/seller/analytics` | Performance |
| `communication` | Communication | `/seller/messages` | Communication |
| `reviews` | Reviews & Ratings | `/seller/reviews` | Reputation |
| `review` | Account review | `/seller/account-review` | Account |
| `account` | Account Management | `/seller/settings` | Account |

### Core submenus

- `dashboard`:
  - Overview → `/seller/dashboard`
  - Quick Stats → `/seller/dashboard/stats`
- `financial`:
  - Earnings → `/seller/payments`
  - Transactions → `/seller/payments/transactions`
  - Payout Requests → `/seller/payments/payouts`
  - Payment Settings → `/seller/payments/settings`
- `analytics`:
  - Revenue Analytics → `/seller/analytics`
  - Performance Metrics → `/seller/analytics/performance`
  - Reports → `/seller/reports`
- `communication`:
  - Messages → `/seller/messages`
  - Notifications → `/seller/notifications`
  - Customer Inquiries → `/seller/inquiries`
- `reviews`:
  - All Reviews → `/seller/reviews`
  - Rating Breakdown → `/seller/reviews/ratings`
  - Response Management → `/seller/reviews/responses`
- `account`:
  - Profile Information → `/seller/settings/Profileinfo`
  - space/shop Information → `/seller/settings/SpaceShopinfo`
  - Business Details → `/seller/settings/business`
  - Bank Details → `/seller/settings/bank`
  - Security → `/seller/settings/security`

## 4.2 Goods modules (`goods` + `hybrid_seller`)

| id (value) | label | main route | section |
|---|---|---|---|
| `orders` | Orders | `/seller/orders` | Sales Management |
| `products` | Product Management | `/seller/products` | Catalog |
| `inventory` | Inventory Management | `/seller/inventory` | Operations |
| `shipping` | Shipping & Delivery | `/seller/shipping` | Operations |
| `promotions` | Discounts & Promotions | `/seller/promotions` | Marketing |
| `product_performance` | Product Performance | `/seller/analytics/products` | Performance |

### Goods submenus

- `orders`:
  - All Orders → `/seller/orders`
  - Pending → `/seller/orders?status=pending`
  - Completed → `/seller/orders?status=completed`
  - Cancelled → `/seller/orders?status=cancelled`
  - Returns → `/seller/orders/returns`
- `products`:
  - All Products → `/seller/products`
  - Add Product → `/seller/products/add`
- `inventory`:
  - Stock Levels → `/seller/inventory`
  - Low Stock Alerts → `/seller/inventory/alerts`
  - Warehouse Management → `/seller/warehouse` *(feature: `warehouse_management`)*
  - SKU Management → `/seller/inventory/sku`
- `shipping`:
  - Shipping Settings → `/seller/shipping`
  - Delivery Partners → `/seller/shipping/partners`
  - Tracking → `/seller/shipping/tracking`
  - Return Management → `/seller/shipping/returns`
- `promotions`:
  - Create Coupons → `/seller/promotions/coupons`
  - Flash Sales → `/seller/promotions/flash-sales`
  - Campaigns → `/seller/promotions/campaigns`
  - Offer Management → `/seller/promotions`
- `product_performance`:
  - Best Selling Products → `/seller/analytics/products/bestsellers`
  - Inventory Movement → `/seller/analytics/products/movement`
  - Abandoned Cart → `/seller/analytics/products/cart`

## 4.3 Service modules (`services` + `hybrid_seller`)

| id (value) | label | main route | section |
|---|---|---|---|
| `bookings` | Bookings | `/seller/bookings` | Sales Management |
| `services` | Service Management | `/seller/services` | Catalog |
| `availability` | Availability & Schedule | `/seller/calendar` | Operations |
| `portfolio` | Portfolio & Credentials | `/seller/portfolio` | Marketing |
| `service_performance` | Service Performance | `/seller/analytics/services` | Performance |
| `customers` | Customers | `/seller/customers` | Sales Management |

### Service submenus

- `bookings`:
  - Upcoming Bookings → `/seller/bookings?status=upcoming`
  - Completed Jobs → `/seller/bookings?status=completed`
  - Cancelled Bookings → `/seller/bookings?status=cancelled`
  - Reschedule Requests → `/seller/bookings/reschedule`
- `services`:
  - All Services → `/seller/services`
  - add Services → `/seller/services/add`
- `availability`:
  - Set Availability → `/seller/calendar`
  - Working Hours → `/seller/calendar/hours`
  - Holiday Mode → `/seller/calendar/holidays`
  - Calendar View → `/seller/calendar/view`
- `portfolio`:
  - Work Samples → `/seller/portfolio/samples`
  - Certifications → `/seller/portfolio/certifications`
  - Experience Details → `/seller/portfolio/experience`
- `service_performance`:
  - Job Completion Rate → `/seller/analytics/services/completion`
  - Client Retention → `/seller/analytics/services/retention`
  - Booking Analytics → `/seller/analytics/services`

## 4.4 Hybrid module behavior (current)

For `hybrid_seller`, sidebar now includes:

- all `CORE_MODULES`
- all `GOODS_MODULES`
- all `SERVICE_MODULES`

There is no merge into `sales_management`; `orders`, `bookings`, and `customers` appear as separate menus in **Sales Management**.

## 5) Visibility/filtering rules (current)

Sidebar visibility is currently controlled only by `space_type`:

- `goods` → `core + goods`
- `services` → `core + service`
- `hybrid_seller` → `core + goods + service`

Account status, subscription tier, and feature-toggle filters are temporarily bypassed in `useSidebarModules.js`.

## 6) Notes about old vs current sidebar

- Current layout uses `DynamicSidebar.jsx`.
- `Sidebar.jsx` exists but is not used by `SellerLayout.jsx`.
- `hybridModules.js` exists but sidebar assembly uses `getModulesBySpaceType()` in `sidebarConfig.js`.

## 7) Route coverage notes (sidebar config vs App routes)

Many sidebar routes are query variants (e.g. `/seller/orders?status=pending`) and correctly map to base routes in `App.jsx`.

Some submenu routes are configured in sidebar but do not have explicit `App.jsx` routes (will hit fallback unless implemented), for example:

- `/seller/dashboard/stats`
- `/seller/payments/transactions`
- `/seller/payments/payouts`
- `/seller/payments/settings`
- `/seller/analytics/performance`
- `/seller/reviews/ratings`
- `/seller/reviews/responses`
- `/seller/orders/returns`
- `/seller/inventory/alerts`
- `/seller/inventory/sku`
- `/seller/shipping/partners`
- `/seller/shipping/tracking`
- `/seller/shipping/returns`
- `/seller/promotions/coupons`
- `/seller/promotions/flash-sales`
- `/seller/promotions/campaigns`
- `/seller/analytics/products/bestsellers`
- `/seller/analytics/products/movement`
- `/seller/analytics/products/cart`
- `/seller/bookings/reschedule`
- `/seller/calendar/hours`
- `/seller/calendar/holidays`
- `/seller/calendar/view`
- `/seller/portfolio/samples`
- `/seller/portfolio/certifications`
- `/seller/portfolio/experience`
- `/seller/analytics/services/completion`
- `/seller/analytics/services/retention`

---

If you change module ids, labels, routes, or submenu definitions in `src/config/modules/*`, update this file as the source-of-truth document for sidebar navigation.
