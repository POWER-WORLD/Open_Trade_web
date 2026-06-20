# Dedicated MongoDB Clusters Layout & Schema Specification

This document details the MongoDB deployment structure, cluster separation, database names, and precise schema designs for all collections in the openedtrade ecosystem.

---

## 1. Cluster Mappings

All MongoDB instances are organized into dedicated, logically isolated clusters. Each cluster has a specific owner service and contains databases designated for that domain.

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                MONGODB CLUSTERS                                 │
├────────────────────────┬────────────────────────┬───────────────────────────────┤
│ Cluster Name           │ Database Name          │ Owning Backend Service        │
├────────────────────────┼────────────────────────┼───────────────────────────────┤
│ openedtrade-seller       │ opentrade_seller_db    │ server1 (Seller Backend)      │
│ openedtrade-buyer        │ opentrade_buyer_db     │ server2 (Buyer Backend)       │
│ openedtrade-workforce    │ opentrade_workforce_db │ server3 (Delivery Backend)    │
│ openedtrade-admin        │ opentrade_admin_db     │ server4 (Admin Backend)       │
└────────────────────────┴────────────────────────┴───────────────────────────────┘
```

---

## 2. Cluster 1: openedtrade-seller-cluster (Database: `opentrade_seller_db`)
This cluster stores catalog, shop, product, service, and inventory configurations managed by Sellers.

### `shops`
* **Purpose:** Stores details about stores selling products.
* **Fields:**
  * `_id` (ObjectId): Primary key.
  * `shop_id` (String): Business identifier (Format: `shp_xxxxx`). Unique.
  * `seller_id` (String): Seller reference (Format: `usr_xxxxx`).
  * `space_name` (String): Display name of shop.
  * `space_type` (String): Enum: `individual`, `company`, `agency`, `hybrid_seller`.
  * `categories` (Array[String]): List of category codes.
  * `subcategories` (Array[String]): List of subcategory codes.
  * `shop_logo_url` (String): URL of the logo.
  * `cover_banner_image_url` (String): URL of the banner.
  * `shop_description` (String): Description text.
  * `established_year` (Number): Year established.
  * `business_email` (String): Contact email.
  * `business_phone` (String): Contact phone.
  * `location_type` (String): Enum: `online_only`, `physical_store`, `both`.
  * `holiday_mode` (Boolean): Flag to toggle holiday mode. Defaults to `false`.
  * `status` (String): Enum: `active`, `inactive`, `suspended`, `archived`, `draft`.
  * `is_deleted` (Boolean) / `deleted_at` (Date) / `deleted_by` (String)
  * `created_at` (Date) / `updated_at` (Date) / `created_by` (String) / `updated_by` (String)

### `service_providers`
* **Purpose:** Stores profiles of businesses/contractors offering services.
* **Fields:** Same status and base fields as `shops`, with addition of:
  * `provider_id` (String): Format `prv_xxxxx`. Unique.
  * `service_capacity` (Number): Max concurrent sessions.
  * `operating_hours` (Object): Weekly timing map.

### `products`
* **Purpose:** Metadata and attributes of catalog products.
* **Fields:**
  * `_id` (ObjectId)
  * `product_id` (String): Unique identifier (Format: `prd_xxxxx`).
  * `shop_id` (String): References `shops.shop_id`.
  * `product_name` (String): Name.
  * `description` (String): Markdown description.
  * `status` (String): Enum: `active`, `inactive`, `suspended`.
  * `attributes` (Object): Dynamic product traits (size, weight, materials).
  * `is_deleted` / `deleted_at` / `deleted_by` (Soft delete fields)
  * `created_at` / `updated_at` / `created_by` / `updated_by`

### `product_variants`
* **Purpose:** Individual product SKUs (e.g. Red Small, Blue Medium).
* **Fields:**
  * `variant_id` (String): Format `vrt_xxxxx`.
  * `product_id` (String): References `products.product_id`.
  * `sku_code` (String): Stock keeping unit. Unique.
  * `barcode` (String)
  * `attributes` (Object): Specific variant values (color: "Red", size: "S").

### `inventory`
* **Purpose:** Tracking stock levels per variant or product.
* **Fields:**
  * `inventory_id` (String): Format `inv_xxxxx`.
  * `shop_id` (String): References `shops.shop_id`.
  * `product_id` (String) / `variant_id` (String)
  * `available_stock` (Number): Quantity.
  * `reserved_stock` (Number): Pending order items.
  * `reorder_level` (Number): Threshold for low stock warning.

### `services`
* **Purpose:** Metadata and attributes of service definitions.
* **Fields:**
  * `service_id` (String): Format `srv_xxxxx`.
  * `provider_id` (String): References `service_providers.provider_id`.
  * `service_name` (String)
  * `description` (String)
  * `base_price` (Decimal128)
  * `duration_minutes` (Number)
  * `status` (String): Enum: `active`, `inactive`, `suspended`.
  * `is_deleted` / `deleted_at` / `deleted_by`
  * `created_at` / `updated_at` / `created_by` / `updated_by`

### `service_packages`
* **Purpose:** Combines multiple services or sessions into a package deal.
* **Fields:**
  * `package_id` (String): Format `pkg_xxxxx`.
  * `service_id` (String): References `services.service_id`.
  * `package_name` (String)
  * `discount_percentage` (Number)

### Other Seller collections (identical structure conventions applied):
* `seller_accounts`, `seller_profiles`, `seller_businesses`, `market_spaces`, `product_categories`, `service_categories`, `orders`, `order_items`, `bookings`, `booking_items`, `coupons`, `offers`, `product_images`, `service_addons`, `reviews_summary`, `seller_notifications`, `seller_activity_logs`, `seller_sessions`, `seller_security_logs`

---

## 3. Cluster 2: openedtrade-buyer-cluster (Database: `opentrade_buyer_db`)
This cluster stores buyer profiles, addresses, carts, reviews, and real-time chat details managed by Buyers.

### `buyer_profiles`
* **Purpose:** Rich user profile data for consumers.
* **Fields:**
  * `_id` (ObjectId)
  * `buyer_id` (String): Format `byr_xxxxx`. Unique.
  * `avatar_url` (String)
  * `preferences` (Object): User configuration (theme, language, alerts).
  * `loyalty_tier` (String): Enum: `bronze`, `silver`, `gold`, `platinum`.

### `carts`
* **Purpose:** Active shopping carts prior to checkout.
* **Fields:**
  * `_id` (ObjectId)
  * `buyer_id` (String): Unique key.
  * `items` (Array[Object]):
    * `item_id` (String): References `product_variants.variant_id` or `services.service_id`.
    * `item_type` (String): Enum: `product`, `service`.
    * `quantity` (Number)
  * `updated_at` (Date)

### `conversations`
* **Purpose:** Chat threads between buyers and sellers/executors.
* **Fields:**
  * `conversation_id` (String): Format `con_xxxxx`. Unique.
  * `participants` (Array[Object]):
    * `actor_id` (String): ID of participant.
    * `actor_role` (String): Enum: `buyer`, `seller`, `executor`, `admin`.
  * `last_message_at` (Date)
  * `created_at` (Date)

### `messages`
* **Purpose:** Chat messages within threads.
* **Fields:**
  * `message_id` (String): Format `msg_xxxxx`.
  * `conversation_id` (String): References `conversations.conversation_id`.
  * `sender_id` (String)
  * `message_body` (String)
  * `attachments` (Array[String]): URLs to uploaded files.
  * `is_read` (Boolean): Seen flag.
  * `created_at` (Date)

### `reviews`
* **Purpose:** Reviews left by buyers on products, services, or delivery.
* **Fields:**
  * `review_id` (String): Format `rev_xxxxx`.
  * `order_id` (String) / `booking_id` (String)
  * `buyer_id` (String): Reviewer.
  * `target_id` (String): Product, Service, or Operator ID.
  * `rating` (Number): 1 to 5 stars.
  * `comment` (String)
  * `images` (Array[String]): Image attachments.
  * `is_deleted` / `deleted_at` / `deleted_by`

### Other Buyer collections:
* `buyer_accounts`, `buyer_addresses`, `wishlist_products`, `wishlist_services`, `notifications`, `buyer_activity_logs`, `buyer_sessions`, `buyer_security_logs`, `ratings`, `review_images`

---

## 4. Cluster 3: openedtrade-workforce-cluster (Database: `opentrade_workforce_db`)
This cluster manages courier assignments, operator sessions, tracking telemetry, and service worker payouts.

### `delivery_assignments`
* **Purpose:** Assignments linking orders to couriers.
* **Fields:**
  * `assignment_id` (String): Format `asg_xxxxx`.
  * `order_id` (String): References `orders.order_id` in Buyer PG DB.
  * `agent_id` (String): References `delivery_agents.agent_id`.
  * `status` (String): Enum: `assigned`, `accepted`, `picked_up`, `delivered`, `failed`.
  * `distance_km` (Number)
  * `eta` (Date)
  * `timeline` (Array[Object]): Timestamps of status changes.

### `active_deliveries`
* **Purpose:** Real-time telemetry tracking active agents on delivery routes.
* **Fields:**
  * `delivery_id` (String): Format `act_xxxxx`.
  * `agent_id` (String): Courier.
  * `current_latitude` (Decimal128)
  * `current_longitude` (Decimal128)
  * `last_ping_at` (Date)

### Other Workforce collections:
* `delivery_agents`, `delivery_agent_profiles`, `service_executors`, `service_executor_profiles`, `service_assignments`, `active_services`, `work_sessions`, `delivery_activity_logs`, `executor_activity_logs`, `earnings`, `cod_records`, `settlements`

---

## 5. Cluster 4: openedtrade-admin-cluster (Database: `opentrade_admin_db`)
Central operations logging, security configuration, and feature flag states.

### `feature_flags`
* **Purpose:** Dynamic feature toggling without service redeployment.
* **Fields:**
  * `flag_id` (String): Name of key. Unique.
  * `description` (String)
  * `is_enabled` (Boolean)
  * `rules` (Object): Target segments or percentage rollouts.

### Other Admin collections (Audit & Security):
* `admin_accounts`, `admin_activity_logs`, `admin_notifications`, `system_logs`, `audit_logs`, `security_logs`

---

## 6. Archival Collections (Cold Storage Models)
Collections prefixed with `archived_` replicate the exact schemas of their parent transaction tables, but live in decoupled cold MongoDB Atlas collections or parquet S3 tables.
* **`archived_orders`:** Closed or cancelled orders moved after 1 year.
* **`archived_bookings`:** Closed or cancelled service bookings moved after 1 year.
* **`archived_notifications`:** Historical push alerts.
* **`archived_activity_logs`:** Session actions.

---

## 7. Audit Collections
* **`audit_login_logs`:**
  * `actor_id` (String), `role` (String), `ip_address` (String), `user_agent` (String), `status` (success/failure), `attempted_at` (Date)
* **`audit_password_changes`:**
  * `user_id` (String), `changed_at` (Date), `ip_address` (String), `changed_by` (String)
* **`audit_status_changes`:**
  * `entity_type` (String), `entity_id` (String), `old_status` (String), `new_status` (String), `changed_at` (Date), `changed_by` (String)
* **`audit_role_changes`:**
  * `user_id` (String), `assigned_role` (String), `revoked_role` (String), `changed_at` (Date), `changed_by` (String)
