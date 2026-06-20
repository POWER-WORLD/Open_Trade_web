# MongoDB Collection Map

This document lists all MongoDB collections, their domain owners, read/write access permissions, and governance configurations across all clusters.

---

## 1. Naming and Rules Overview
* All collections use **snake_case plural** formatting.
* Only the **Primary Owning Service** has direct write access (`W`) to its respective collections.
* Inter-system communications must route via API/DTO layers or event synchronization.
* Every collection containing transactional data must include governance fields (`is_deleted`, `deleted_at`, `deleted_by`).

---

## 2. Cluster: openedtrade-seller-cluster (Database: `opentrade_seller_db`)
Managed and accessed by `server1` (Seller Backend).

| Collection Name | Owner | Write | Read | Key Relationships | Governance / Archival |
|:---|:---|:---|:---|:---|:---|
| `seller_accounts` | `server1` | Yes | `server1`, `server4` | References SQL `seller_users` (UUID) | Soft-delete enabled |
| `seller_profiles` | `server1` | Yes | `server1`, `server4` | References `seller_accounts` | Soft-delete enabled |
| `seller_businesses` | `server1` | Yes | `server1`, `server4` | References `seller_accounts` | Soft-delete enabled |
| `market_spaces` | `server1` | Yes | `server1`, `server2` | Global marketplace taxonomy | System-configured |
| `shops` | `server1` | Yes | `server1`, `server2`, `server4` | `shop_id` is parent of `products` | Soft-delete enabled |
| `service_providers` | `server1` | Yes | `server1`, `server2`, `server4` | `provider_id` parent of `services` | Soft-delete enabled |
| `products` | `server1` | Yes | `server1`, `server2`, `server4` | `shop_id` references `shops` | Soft-delete enabled |
| `services` | `server1` | Yes | `server1`, `server2`, `server4` | `provider_id` references `service_providers` | Soft-delete enabled |
| `product_categories` | `server1` | Yes | `server1`, `server2` | Hierarchy links | Static cached |
| `service_categories` | `server1` | Yes | `server1`, `server2` | Hierarchy links | Static cached |
| `orders` | `server1` | Yes | `server1`, `server4` | Copied from Buyer DB via Sync Pipeline | Archived after 365 days |
| `order_items` | `server1` | Yes | `server1`, `server4` | References `orders` | Archived after 365 days |
| `bookings` | `server1` | Yes | `server1`, `server4` | Copied from Buyer DB via Sync Pipeline | Archived after 365 days |
| `booking_items` | `server1` | Yes | `server1`, `server4` | References `bookings` | Archived after 365 days |
| `coupons` | `server1` | Yes | `server1`, `server2` | References `shops` or `service_providers` | Active status control |
| `offers` | `server1` | Yes | `server1`, `server2` | References `products` or `services` | Active status control |
| `inventory` | `server1` | Yes | `server1` | References `product_variants` | Transactional updates |
| `product_variants` | `server1` | Yes | `server1`, `server2` | References `products` | Soft-delete enabled |
| `product_images` | `server1` | Yes | `server1`, `server2` | References `products` or `product_variants` | CDN assets |
| `service_packages` | `server1` | Yes | `server1`, `server2` | References `services` | Soft-delete enabled |
| `service_addons` | `server1` | Yes | `server1`, `server2` | References `services` | Soft-delete enabled |
| `reviews_summary` | `server1` | Yes | `server1`, `server2` | References `products` or `services` | Aggregated cache |
| `seller_notifications` | `server1` | Yes | `server1` | References `seller_accounts` | TTL: 90 Days |
| `seller_activity_logs` | `server1` | Yes | `server1`, `server4` | References `seller_accounts` | Archived after 180 days |
| `seller_sessions` | `server1` | Yes | `server1` | References `seller_accounts` | TTL matching token expiry |
| `seller_security_logs` | `server1` | Yes | `server1`, `server4` | References `seller_accounts` | Archived after 180 days |

---

## 3. Cluster: openedtrade-buyer-cluster (Database: `opentrade_buyer_db`)
Managed and accessed by `server2` (Buyer Backend).

| Collection Name | Owner | Write | Read | Key Relationships | Governance / Archival |
|:---|:---|:---|:---|:---|:---|
| `buyer_accounts` | `server2` | Yes | `server2`, `server4` | References SQL `buyer_users` (UUID) | Soft-delete enabled |
| `buyer_profiles` | `server2` | Yes | `server2`, `server4` | References `buyer_accounts` | Soft-delete enabled |
| `buyer_addresses` | `server2` | Yes | `server2` | References `buyer_accounts` | Soft-delete enabled |
| `carts` | `server2` | Yes | `server2` | References `buyer_accounts` | Temporary checkout store |
| `wishlist_products` | `server2` | Yes | `server2` | References `buyer_accounts`, `products` | Soft-delete enabled |
| `wishlist_services` | `server2` | Yes | `server2` | References `buyer_accounts`, `services` | Soft-delete enabled |
| `messages` | `server2` | Yes | `server2` | References `conversations` | Chat payload |
| `conversations` | `server2` | Yes | `server2` | Connects buyer and seller/executor | Active connection thread |
| `notifications` | `server2` | Yes | `server2` | References `buyer_accounts` | TTL: 90 Days |
| `buyer_activity_logs` | `server2` | Yes | `server2`, `server4` | References `buyer_accounts` | Archived after 180 days |
| `buyer_sessions` | `server2` | Yes | `server2` | References `buyer_accounts` | TTL matching session expiry |
| `buyer_security_logs` | `server2` | Yes | `server2`, `server4` | References `buyer_accounts` | Archived after 180 days |
| `reviews` | `server2` | Yes | `server2`, `server1`, `server4`| References `buyer_accounts`, target entity | Soft-delete enabled |
| `ratings` | `server2` | Yes | `server2`, `server1`, `server4`| References `reviews` | Analytical cache |
| `review_images` | `server2` | Yes | `server2` | References `reviews` | CDN attachments |

---

## 4. Cluster: openedtrade-workforce-cluster (Database: `opentrade_workforce_db`)
Managed and accessed by `server3` (Workforce/Delivery Backend).

| Collection Name | Owner | Write | Read | Key Relationships | Governance / Archival |
|:---|:---|:---|:---|:---|:---|
| `delivery_agents` | `server3` | Yes | `server3`, `server4` | References SQL `employee_accounts` | Soft-delete enabled |
| `delivery_agent_profiles`| `server3` | Yes | `server3`, `server4` | References `delivery_agents` | Soft-delete enabled |
| `service_executors` | `server3` | Yes | `server3`, `server4` | References SQL `employee_accounts` | Soft-delete enabled |
| `service_executor_profiles`| `server3`| Yes | `server3`, `server4` | References `service_executors` | Soft-delete enabled |
| `delivery_assignments` | `server3` | Yes | `server3`, `server4` | References decoupled `order_id` | Archived after 1 year |
| `service_assignments` | `server3` | Yes | `server3`, `server4` | References decoupled `booking_id` | Archived after 1 year |
| `active_deliveries` | `server3` | Yes | `server3`, `server2` | References `delivery_assignments` | Telemetry active tracking |
| `active_services` | `server3` | Yes | `server3`, `server2` | References `service_assignments` | Telemetry active tracking |
| `work_sessions` | `server3` | Yes | `server3`, `server4` | References `service_executors` | Operational tracking |
| `delivery_activity_logs` | `server3` | Yes | `server3`, `server4` | References `delivery_agents` | Archived after 180 days |
| `executor_activity_logs` | `server3` | Yes | `server3`, `server4` | References `service_executors` | Archived after 180 days |
| `earnings` | `server3` | Yes | `server3`, `server4` | References employee records | Payout history |
| `cod_records` | `server3` | Yes | `server3`, `server4` | References `delivery_assignments` | Cash management |
| `settlements` | `server3` | Yes | `server3`, `server4` | References `cod_records` | Payout history |

---

## 5. Cluster: openedtrade-admin-cluster (Database: `opentrade_admin_db`)
Managed and accessed by `server4` (Admin Server).

| Collection Name | Owner | Write | Read | Key Relationships | Governance / Archival |
|:---|:---|:---|:---|:---|:---|
| `admin_accounts` | `server4` | Yes | `server4` | Admin console operators | Soft-delete enabled |
| `admin_activity_logs` | `server4` | Yes | `server4` | References `admin_accounts` | Retention: 1 Year |
| `admin_notifications` | `server4` | Yes | `server4` | Central management alerts | TTL: 90 Days |
| `system_logs` | `server4` | Yes | `server4` | Central system records | TTL: 30 Days |
| `audit_logs` | `server4` | Yes | `server4` | Operational audit track | Retention: 3 Years |
| `security_logs` | `server4` | Yes | `server4` | Authentication details | Retention: 3 Years |
| `feature_flags` | `server4` | Yes | All Backends | System-wide toggles | Runtime checked |

---

## 6. Archival Collections (openedtrade-archival-cluster)
* **`archived_orders`:** Operational data from `orders` and `order_items` older than 1 year.
* **`archived_bookings`:** Operational data from `bookings` and `booking_items` older than 1 year.
* **`archived_notifications`:** Historical alerts exceeding 90 days.
* **`archived_activity_logs`:** Historical platform interactions exceeding 180 days.

---

## 7. Governance and Audit Collections
* **`audit_login_logs`:** Tracks authentication activity.
* **`audit_password_changes`:** Tracks credential updates.
* **`audit_status_changes`:** Records changes to entity statuses (e.g. pending -> delivered).
* **`audit_role_changes`:** Tracks authorization adjustments.
