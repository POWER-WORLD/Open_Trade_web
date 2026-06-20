# Database Naming Conventions & Governance Rules

This document establishes the enterprise naming standards for all database objects in the openedtrade ecosystem, ensuring consistency across clusters, tables, collections, columns, constraints, and operational fields.

---

## 1. Global Naming Philosophy
* **Consistency:** All database components must follow a standard pattern. Avoid arbitrary abbreviations or numbers (e.g. `collection1`, `table1`, `data`, `newData`).
* **Snake Case Plural:** Collection names and table names must use `snake_case_plural`.
* **Snake Case Singular:** Columns, fields, and parameters must use `snake_case_singular`.
* **UUID-Based IDs:** Primary key identifiers must be string-based UUIDs or prefix-based string identifiers to allow decentralized ID generation.

---

## 2. Infrastructure Names

### MongoDB Clusters & Databases
* **Cluster Names:** `openedtrade-<domain>-cluster` (kebab-case)
  * Example: `openedtrade-seller-cluster`
* **Database Names:** `opentrade_<domain>_db` (snake_case)
  * Example: `opentrade_seller_db`

### PostgreSQL Databases
* **Database Names:** `opentrade_<domain>_pg` (snake_case)
  * Example: `opentrade_seller_pg`

---

## 3. Relational Database Objects (PostgreSQL)

### Table Names
* Standard: `snake_case_plural`
* Examples: `seller_users`, `buyer_transactions`, `employee_accounts`

### Column Names
* Standard: `snake_case_singular`
* Examples: `password_hash`, `email_verified_at`, `is_deleted`

### Key and Constraint Indexes
Constraint naming rules must be strictly followed to prevent collisions:
* **Primary Key Constraint:** `pk_<table_name>`
  * Example: `pk_seller_users`
* **Foreign Key Constraint:** `fk_<table_name>_<referenced_table>`
  * Example: `fk_seller_addresses_seller_users`
* **Unique Key Constraint:** `uq_<table_name>_<column_name>`
  * Example: `uq_seller_users_email`
* **Standard Index:** `idx_<table_name>_<column_names>`
  * Example: `idx_orders_buyer_id`
* **Compound Index:** `idx_<table_name>_<col1>_<col2>`
  * Example: `idx_orders_seller_status`

---

## 4. Document-Based Database Objects (MongoDB)

### Collection Names
* Standard: `snake_case_plural`
* Examples: `shops`, `products`, `conversations`, `wishlist_products`

### Document Key Fields
* Standard: `snake_case_singular`
* Examples: `product_id`, `shop_logo_url`, `holiday_mode`

---

## 5. Enterprise-Grade Entity Business ID Prefixes

All business primary keys must be formatted with a 3-character domain prefix followed by a random alphanumeric UUID string:

| Prefix | Domain Entity | Example Format |
|:---|:---|:---|
| `usr_` | Users / Accounts | `usr_f81d4fae7dec` |
| `shp_` | Shops / Stores | `shp_c9a6a6fa34b2` |
| `prv_` | Service Providers | `prv_e2b9c74d8123` |
| `prd_` | Products | `prd_b123acde6789` |
| `srv_` | Services | `srv_d789bcde1234` |
| `vrt_` | Product Variants | `vrt_a456bcde0987` |
| `ord_` | Orders | `ord_e9102cba3456` |
| `bok_` | Bookings | `bok_f6789abcde01` |
| `asg_` | Assignments | `asg_c5678defgh12` |
| `emp_` | Workforce Employees | `emp_f2345abcde67` |
| `agt_` | Delivery Agents | `agt_d3456bcdef78` |
| `exe_` | Service Executors | `exe_e4567cdefg89` |
| `con_` | Conversations | `con_a1234bcdef09` |
| `msg_` | Messages | `msg_b2345cdefg10` |
| `rev_` | Reviews | `rev_c3456defgh11` |

---

## 6. Audit & Archival Objects

### Archival Tables & Collections
Any table or collection that undergoes partition pruning or data tiering must be prefixed with `archived_` followed by its operational name.
* Examples: `archived_orders`, `archived_bookings`, `archived_notifications`

### Audit Logging Collections
Governance-related operational audit tracking collections must use the `audit_` prefix.
* Examples: `audit_login_logs`, `audit_password_changes`, `audit_status_changes`, `audit_role_changes`

---

## 7. Metadata and State Tracking Fields

To ensure system-wide auditing and tracing capability, every table or collection must implement the following unified fields:

### Auditing & Lifecycle Fields
* `created_at` (TIMESTAMPTZ / Date): Timestamp of record creation.
* `updated_at` (TIMESTAMPTZ / Date): Timestamp of last record update.
* `created_by` (VARCHAR): Identifier of creating actor (User ID or process).
* `updated_by` (VARCHAR): Identifier of updating actor.

### Soft Delete Tracking Fields
* `is_deleted` (BOOLEAN): Defaults to `FALSE`. Indicates logical deletion status.
* `deleted_at` (TIMESTAMPTZ / Date): Timestamp when logical deletion was requested.
* `deleted_by` (VARCHAR): Actor identifier who executed logical deletion.

### State & Lifecycle Fields
* `status` (VARCHAR/Enum): System-recognized status (e.g. `pending`, `active`, `suspended`, `cancelled`).
* `is_active` (BOOLEAN): Quick visibility toggle.
* `is_verified` (BOOLEAN): Quick governance verification toggle.

### Lifecycle Events (Timestamp Fields)
* `published_at` (TIMESTAMPTZ): When catalog item was made public.
* `approved_at` (TIMESTAMPTZ): Verification approval timestamp.
* `completed_at` (TIMESTAMPTZ): Order/service execution complete timestamp.
* `cancelled_at` (TIMESTAMPTZ): Cancellation timestamp.
