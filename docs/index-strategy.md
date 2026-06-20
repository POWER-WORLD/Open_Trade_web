# Database Index Strategy

This document defines the indexing strategy for the openedtrade database servers (PostgreSQL and MongoDB) to ensure optimal query performance.

---

## 1. Naming Guidelines
* **PostgreSQL:**
  * Indexes: `idx_<table_name>_<field1>_<field2>`
  * Unique Constraints: `uq_<table_name>_<field1>`
* **MongoDB:**
  * Standard format matching execution scripts.

---

## 2. PostgreSQL Index Strategy

The following SQL commands should be executed to set up indexes across the three databases:

### Database: `opentrade_seller_pg`

```sql
-- 1. Unique Lookup Indexes
CREATE UNIQUE INDEX IF NOT EXISTS uq_seller_users_email ON seller_users (email);
CREATE UNIQUE INDEX IF NOT EXISTS uq_seller_users_phone ON seller_users (phone);
CREATE UNIQUE INDEX IF NOT EXISTS uq_seller_users_seller_id ON seller_users (seller_id) WHERE seller_id IS NOT NULL;

-- 2. Foreign Key and Lookup Indexes
CREATE INDEX IF NOT EXISTS idx_seller_addresses_user_id ON seller_addresses (user_id);
CREATE INDEX IF NOT EXISTS idx_seller_payment_accounts_user_id ON seller_payment_accounts (user_id);
CREATE INDEX IF NOT EXISTS idx_seller_wallets_user_id ON seller_wallets (user_id);
CREATE INDEX IF NOT EXISTS idx_seller_transactions_wallet_id ON seller_transactions (wallet_id);

-- 3. Compound and Status Filter Indexes
CREATE INDEX IF NOT EXISTS idx_seller_users_status_created ON seller_users (status, created_at);
CREATE INDEX IF NOT EXISTS idx_seller_transactions_type_status ON seller_transactions (transaction_type, status);
```

### Database: `opentrade_buyer_pg`

```sql
-- 1. Unique Lookup Indexes
CREATE UNIQUE INDEX IF NOT EXISTS uq_buyer_users_email ON buyer_users (email);
CREATE UNIQUE INDEX IF NOT EXISTS uq_buyer_users_phone ON buyer_users (phone);
CREATE UNIQUE INDEX IF NOT EXISTS uq_buyer_users_buyer_id ON buyer_users (buyer_id);

-- 2. Foreign Key Indexes
CREATE INDEX IF NOT EXISTS idx_buyer_payment_methods_buyer_id ON buyer_payment_methods (buyer_id);
CREATE INDEX IF NOT EXISTS idx_buyer_wallets_buyer_id ON buyer_wallets (buyer_id);
CREATE INDEX IF NOT EXISTS idx_buyer_transactions_wallet_id ON buyer_transactions (wallet_id);

-- 3. Order Processing Indexes (Highly Queried Paths)
CREATE INDEX IF NOT EXISTS idx_orders_buyer_id ON orders (buyer_id);
CREATE INDEX IF NOT EXISTS idx_orders_seller_id ON orders (seller_id);
CREATE INDEX IF NOT EXISTS idx_orders_shop_id ON orders (shop_id);
CREATE INDEX IF NOT EXISTS idx_orders_assigned_agent ON orders (assigned_delivery_agent_id) WHERE assigned_delivery_agent_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items (order_id);

-- 4. Booking Processing Indexes
CREATE INDEX IF NOT EXISTS idx_bookings_buyer_id ON bookings (buyer_id);
CREATE INDEX IF NOT EXISTS idx_bookings_provider_id ON bookings (provider_id);
CREATE INDEX IF NOT EXISTS idx_bookings_assigned_operator ON bookings (assigned_operator_id) WHERE assigned_operator_id IS NOT NULL;

-- 5. Compound Operational Indexes
CREATE INDEX IF NOT EXISTS idx_orders_seller_status ON orders (seller_id, status);
CREATE INDEX IF NOT EXISTS idx_orders_buyer_created ON orders (buyer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_buyer_created ON bookings (buyer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders (order_id, payment_status);
```

### Database: `opentrade_workforce_pg`

```sql
-- 1. Unique Lookup Indexes
CREATE UNIQUE INDEX IF NOT EXISTS uq_employee_accounts_email ON employee_accounts (email);
CREATE UNIQUE INDEX IF NOT EXISTS uq_employee_accounts_phone ON employee_accounts (phone);
CREATE UNIQUE INDEX IF NOT EXISTS uq_delivery_agents_agent_id ON delivery_agents (agent_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_service_operators_operator_id ON service_operators (operator_id);

-- 2. Foreign Key Indexes
CREATE INDEX IF NOT EXISTS idx_employee_wallets_employee_id ON employee_wallets (employee_id);
CREATE INDEX IF NOT EXISTS idx_employee_transactions_wallet_id ON employee_transactions (wallet_id);
CREATE INDEX IF NOT EXISTS idx_delivery_agents_status ON delivery_agents (status);
CREATE INDEX IF NOT EXISTS idx_service_operators_status ON service_operators (status);
```

---

## 3. MongoDB Index Strategy

The following JavaScript commands should be executed to initialize indexes across the MongoDB clusters:

### Cluster 1: `openedtrade-seller-cluster` (Database: `opentrade_seller_db`)

```javascript
// Shops Indexes
db.shops.createIndex({ "shop_id": 1 }, { unique: true });
db.shops.createIndex({ "seller_id": 1 });
db.shops.createIndex({ "status": 1 });

// Service Providers Indexes
db.service_providers.createIndex({ "provider_id": 1 }, { unique: true });
db.service_providers.createIndex({ "seller_id": 1 });

// Product Catalog Indexes
db.products.createIndex({ "product_id": 1 }, { unique: true });
db.products.createIndex({ "shop_id": 1, "created_at": -1 });
db.products.createIndex({ "shop_id": 1, "status": 1, "created_at": -1 });

// Variant Catalog Indexes
db.product_variants.createIndex({ "variant_id": 1 }, { unique: true });
db.product_variants.createIndex({ "product_id": 1 });
db.product_variants.createIndex({ "sku_code": 1 }, { unique: true });

// Inventory Indexes
db.inventory.createIndex({ "shop_id": 1, "product_id": 1 });
db.inventory.createIndex({ "variant_id": 1 });

// Service Catalog Indexes
db.services.createIndex({ "service_id": 1 }, { unique: true });
db.services.createIndex({ "provider_id": 1, "created_at": -1 });
db.services.createIndex({ "categories": 1 });

// TTL and Session Indexes
db.seller_sessions.createIndex({ "expire_at": 1 }, { expireAfterSeconds: 0 });
db.seller_notifications.createIndex({ "created_at": 1 }, { expireAfterSeconds: 7776000 }); // 90 days TTL
```

### Cluster 2: `openedtrade-buyer-cluster` (Database: `opentrade_buyer_db`)

```javascript
// Profiles and Carts Indexes
db.buyer_profiles.createIndex({ "buyer_id": 1 }, { unique: true });
db.carts.createIndex({ "buyer_id": 1 }, { unique: true });

// Wishlists Indexes
db.wishlist_products.createIndex({ "buyer_id": 1, "product_id": 1 }, { unique: true });
db.wishlist_services.createIndex({ "buyer_id": 1, "service_id": 1 }, { unique: true });

// Reviews Compound Indexes
db.reviews.createIndex({ "target_id": 1, "rating": -1, "created_at": -1 });
db.reviews.createIndex({ "buyer_id": 1 });

// Chat System Indexes
db.conversations.createIndex({ "participants.actor_id": 1 });
db.conversations.createIndex({ "last_message_at": -1 });
db.messages.createIndex({ "conversation_id": 1, "created_at": 1 });

// TTL Indexes
db.buyer_sessions.createIndex({ "expire_at": 1 }, { expireAfterSeconds: 0 });
db.notifications.createIndex({ "created_at": 1 }, { expireAfterSeconds: 7776000 }); // 90 days TTL
```

### Cluster 3: `openedtrade-workforce-cluster` (Database: `opentrade_workforce_db`)

```javascript
// Assignments Indexes
db.delivery_assignments.createIndex({ "assignment_id": 1 }, { unique: true });
db.delivery_assignments.createIndex({ "agent_id": 1, "status": 1 });
db.delivery_assignments.createIndex({ "order_id": 1 }, { unique: true });

db.service_assignments.createIndex({ "assignment_id": 1 }, { unique: true });
db.service_assignments.createIndex({ "executor_id": 1, "status": 1 });
db.service_assignments.createIndex({ "booking_id": 1 }, { unique: true });

// Live Telemetry Index (2D Sphere for Geospatial Queries)
db.active_deliveries.createIndex({ "coordinates": "2dsphere" });
db.active_deliveries.createIndex({ "agent_id": 1 });
```

### Cluster 4: `openedtrade-admin-cluster` (Database: `opentrade_admin_db`)

```javascript
// System and Security Log Indexes
db.security_logs.createIndex({ "created_at": 1 }, { expireAfterSeconds: 94608000 }); // 3 Years TTL
db.audit_logs.createIndex({ "entity_id": 1, "entity_type": 1 });
db.feature_flags.createIndex({ "flag_id": 1 }, { unique: true });
```
