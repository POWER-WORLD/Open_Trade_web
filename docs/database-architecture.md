# Global Database Architecture Blueprint & Data Governance

This document describes the production-grade data architecture of the **openedtrade** platform. The architecture is designed to handle millions of users, products, orders, bookings, and chats while maintaining security, data integrity, and domain decoupling.

---

## 1. High-Level Data Flow & Architecture

The openedtrade platform follows a strict **Database-per-Service (Domain Ownership)** pattern. Each business domain operates its own set of databases (relational for transactional integrity and document-oriented for flexible/high-volume catalog data). Direct cross-database joins or queries are strictly prohibited.

```
                                      USERS
                                        │
      ┌─────────────────────────────────┼─────────────────────────────────┐
      │                                 │                                 │
   Sellers                           Buyers                        Workforce Users
      │                                 │                                 │
      ▼                                 ▼                                 ▼
┌───────────────┐               ┌───────────────┐               ┌──────────────────┐
│Seller Frontend│               │Buyer Frontend │               │Delivery Frontend │
│   (seller1)   │               │   (buyer2)    │               │    (deliver3)    │
└───────┬───────┘               └───────┬───────┘               └────────┬─────────┘
        │                               │                                │
        ▼                               ▼                                ▼
┌───────────────┐    REST/Event  ┌───────────────┐   REST/Event  ┌──────────────────┐
│Seller Backend │ ◄────────────► │ Buyer Backend │ ◄───────────► │ Delivery Backend │
│   (server1)   │                │   (server2)   │               │    (server3)     │
└───────┬───────┘                └───────┬───────┘               └────────┬─────────┘
        │                               │                                │
        ▼                               ▼                                ▼
┌───────────────┐               ┌───────────────┐               ┌──────────────────┐
│  Seller DB    │               │   Buyer DB    │               │   Workforce DB   │
│  (SQL + Mongo)│               │ (SQL + Mongo) │               │  (SQL + Mongo)   │
└───────────────┘               └───────────────┘               └──────────────────┘
```

### Domain Decoupling Rule
If any backend service requires data belonging to another domain, it **MUST NOT** query that domain's database directly. Instead, it must communicate through:
1. **REST APIs / DTO Layer:** Synchronous, request-response communication with the server owning the target database.
2. **Event-Driven Synchronization Pipeline:** Asynchronous replication of read-only cached schemas (e.g. buyer backend caching active products synced from the seller backend).

---

## 2. Dedicated Database Mappings

To enable horizontal scaling and isolate workloads, the ecosystem is split into four dedicated clusters for MongoDB and three distinct PostgreSQL databases.

### MongoDB Clusters

| Cluster Name | Database Name | Primary Backend | Data Domain |
|:---|:---|:---|:---|
| `openedtrade-seller-cluster` | `opentrade_seller_db` | `server1` (Seller Backend) | Product/Service Catalogs, Inventory, Seller Profiles |
| `openedtrade-buyer-cluster` | `opentrade_buyer_db` | `server2` (Buyer Backend) | Carts, Chats (Messages/Conversations), Buyer Profiles |
| `openedtrade-workforce-cluster` | `opentrade_workforce_db` | `server3` (Workforce Backend) | Assignments, Active tracking, Work Sessions, Settlements |
| `openedtrade-admin-cluster` | `opentrade_admin_db` | `server4` (Admin Server) | Central Audit logs, Security logs, System configurations |

### PostgreSQL Databases

| Database URL Variable | Database Name | Primary Backend | Operational Tables |
|:---|:---|:---|:---|
| `SELLER_NEON_DATABASE_URL` | `opentrade_seller_pg` | `server1` (Seller Backend) | Seller users, Auth, Wallets, Transactions |
| `BUYER_NEON_DATABASE_URL` | `opentrade_buyer_pg` | `server2` (Buyer Backend) | Buyer users, Auth, Payment Methods, Orders, Bookings |
| `DELIVERY_NEON_DATABASE_URL` | `opentrade_workforce_pg` | `server3` (Workforce Backend) | Employees, Roles, Agent Wallets, Transactions |

---

## 3. Scalability Strategy

The architecture accommodates platform growth in progressive tiers, ensuring sub-100ms response times at any scale:

### Phase 1: Small Scale (100 - 10,000 Users)
* **Hosting:** Shared instances on Neon (PostgreSQL) and MongoDB Atlas (M10 tier).
* **Caching:** In-memory application caching for static catalog data (categories, features).
* **Connections:** Connection pooling with standard client settings (PostgreSQL pool size: 10, MongoDB pool size: 10).

### Phase 2: Medium Scale (10,000 - 100,000 Users)
* **Read Replicas:** Create read replicas for `opentrade_buyer_pg` to distribute browse/search queries.
* **Redis Caching:** Introduce a Redis cluster to cache product details, cart states, and session data.
* **Connection Pooling:** Implement PgBouncer in front of PostgreSQL to handle high-frequency short-lived connections.

### Phase 3: Enterprise Scale (100,000 - 10,000,000+ Users)
* **Sharding & Partitioning:**
  * **PostgreSQL:** Native table partitioning by range (on `created_at`) for high-volume write tables like `orders`, `bookings`, and `buyer_transactions`.
  * **MongoDB:** Shard collections using hashed keys (`seller_id` or `buyer_id`) to balance loads across replica sets.
* **Event Broker Integration:** Transition the event pipeline to Apache Kafka or AWS Kinesis to process synchronization messages with strict guarantees.
* **Geographic Distribution:** Deploy localized read-replicas and geo-distributed MongoDB clusters to ensure compliance and low latency.

---

## 4. Soft Delete Architecture

No transactional or operational business data is permanently removed via `DELETE` statements. A standardized soft-delete pattern is implemented across all tables and collections:

### Schema Implementation Fields
* `is_deleted` (BOOLEAN): Defaults to `FALSE`. Indicates whether the record has been soft-deleted.
* `deleted_at` (TIMESTAMPTZ / Date): Stores the exact timestamp when the deletion occurred.
* `deleted_by` (VARCHAR): Stores the identifier (e.g., User ID or System Process Name) of the actor who deleted the record.

### Read Queries
All application repositories must append a filter clause:
```sql
SELECT * FROM orders WHERE is_deleted = FALSE;
```
For MongoDB:
```javascript
db.products.find({ is_deleted: false });
```

---

## 5. Data Archival Policy

To optimize transaction performance, tables containing history-heavy records must migrate older data out of the primary operational databases.

### Target Collections / Tables
* `orders` / `order_items`
* `bookings` / `booking_items`
* `buyer_activity_logs` / `seller_activity_logs`
* `notifications`

### Retention and Archival Thresholds

| Data Type | Active Store Duration | Archival Destination | Archival Process |
|:---|:---|:---|:---|
| **Orders & Bookings** | 1 Year | `archived_orders` / `archived_bookings` (Cold Storage) | Monthly batch job moves records older than 365 days. |
| **Notifications** | 90 Days | `archived_notifications` | Auto-deleted from active collections via MongoDB TTL indexes set to 90 days. |
| **Activity & Security Logs** | 180 Days | `archived_activity_logs` | Exported to compressed S3 JSON buckets; purged from primary DB. |

---

## 6. Audit & Governance Framework

All configuration updates, status changes, and authentication lifecycle changes are logged for security compliance.

### Dedicated Audit Logs
* **`audit_login_logs`:** Capture IP addresses, user agent details, geolocation, and success/failure status.
* **`audit_password_changes`:** Maintain a hash record of when passwords were changed and who initiated them.
* **`audit_status_changes`:** Track status changes on core entities (e.g., Seller verified, Product suspended, Delivery completed) detailing previous status, new status, and approval actor.
* **`audit_role_changes`:** Track any modifications to user roles and access control lists.
