# 🔍 Deep Diagnostic Analysis Report
## OpenTrade Platform — Complete Database Audit
> **Classification:** Senior Database Diagnostic Report  
> **Generated:** 2026-09-12T22:20:00+05:30 (IST)  
> **Scope:** 7 Active Database Endpoints (3× Neon PostgreSQL + 4× MongoDB Atlas)  
> **Microservices:** server1 (Seller), server2 (Buyer), server3 (Delivery/Workforce), server4 (Admin)  
> **Engineer:** Senior Software Engineer & Backend Database Manager  
> **Status:** ✅ Live Production Data — All 7 endpoints successfully probed

---

## 📋 Executive Summary

| Metric | Value |
|:---|:---|
| Total Database Endpoints | **7** (3 Neon PG + 4 MongoDB Atlas) |
| Total PostgreSQL Tables | **32 tables** (14 Seller + 8 Buyer + 10 Delivery) |
| Total MongoDB Collections | **25 collections** (14 Seller + 7 Buyer + 2 Workforce + 0 Admin) |
| Total Live PostgreSQL Rows | **14 rows** across all 3 PostgreSQL DBs |
| Total Live MongoDB Documents | **42 documents** across active collections |
| Total PostgreSQL Storage | **~25.6 MB** combined (8.9 + 8.5 + 8.1 MB) |
| Total PostgreSQL Indexes | **~70+ indexes** across all 3 databases |
| Platform Stage | **Early Development / Seeding Phase** |
| Critical Issues Found | **7 Critical, 5 High, 6 Medium Severity** |

---

## 🗺️ Section 1: Infrastructure & Connection Topology

### 1.1 Neon PostgreSQL Projects

| # | Project Name | Project ID | Region | PG Version | Created | Storage Size | CPU Used (sec) |
|:--|:---|:---|:---|:---|:---|:---|:---|
| 1 | `opentrade(seller)` | `shy-frog-72852906` | AWS us-east-1 | **PG 17.11** | 2026-02-14 | 32.6 MB | 3,375 |
| 2 | `opentrade(buyer)` | `broad-bar-60771048` | AWS us-east-1 | **PG 17.11** | 2026-04-09 | 32.1 MB | 2,014 |
| 3 | `opentrade(delivery)` | `red-mud-42106196` | AWS us-east-1 | **PG 17.11** | 2026-05-05 | 31.7 MB | 358 |

> [!NOTE]
> All three projects run PostgreSQL 17.11 on AWS us-east-1 in separate Neon projects. The `SSVS` project (us-east-2, PG 18) and `rough-cake-96924408` appear to be experimental/unrelated projects — they should be reviewed and archived if unused.

### 1.2 MongoDB Atlas Clusters

| # | Cluster Name | Database | Collections | Live Documents | Data Size | Index Size | Indexes | Status |
|:--|:---|:---|:---|:---|:---|:---|:---|:---|
| 1 | `opentrade-seller` | `opentrade_seller_db` | **14** | **33** | 21.8 KB | 1.72 MB | 66 | ✅ Active |
| — | `opentrade-seller` *(aux)* | `messages` / buyer residue | 4 | 0 | — | — | — | ⚠️ Ghost DB |
| 2 | `openedtrade-buyer` | `opentrade_buyer_db` | **7** | **5** | 2.6 KB | 988 KB | 52 | ✅ Active |
| 3 | `opentrade-workforce` | `opentrade_workforce_db` | **2** | **4** | 1.5 KB | 72 KB | 2 | ✅ Active |
| 4 | `opentrade-admin` | `opentrade_admin_db` | **0** | **0** | 0 | 0 | 0 | ❌ Unseeded |

---

## 🗄️ Section 2: Neon PostgreSQL — Deep Schema Analysis

### 2.1 Seller Neon DB (`shy-frog-72852906`) — `opentrade_seller_db`

**Live DB Size:** `8,992 KB` (~8.8 MB)

#### Table Inventory & Storage Profile

| Table | Total Size | Table Size | Index Size | Columns | Live Rows | Dead Rows |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|
| `seller_users` | 152 kB | 8192 B | 136 kB | **27** | **6** | 8 |
| `seller_business_details` | 56 kB | 8192 B | 40 kB | 4 | 0 | 1 |
| `seller_payout_requests` | 24 kB | 0 B | 16 kB | 10 | 0 | 0 |
| `seller_permissions` | 24 kB | 0 B | 16 kB | 5 | 0 | 0 |
| `seller_payment_methods` | 24 kB | 0 B | 16 kB | 20 | 0 | 0 |
| `seller_subscription_plans` | 24 kB | 0 B | 16 kB | 8 | 0 | 0 |
| `seller_transactions` | 24 kB | 0 B | 16 kB | 10 | 0 | 0 |
| `seller_payment_accounts` | 16 kB | 0 B | 8 kB | 11 | 0 | 0 |
| `seller_addresses` | 16 kB | 0 B | 8 kB | 11 | 0 | 0 |
| `seller_roles` | 16 kB | 0 B | 16 kB | 10 | 0 | 0 |
| `seller_wallets` | 16 kB | 0 B | 16 kB | 6 | 0 | 0 |
| `seller_auth_accounts` | 8 kB | 0 B | 8 kB | 7 | 0 | 0 |
| `seller_user_roles` | 8 kB | 0 B | 8 kB | 2 | 0 | 0 |
| `seller_role_permissions` | 8 kB | 0 B | 8 kB | 2 | 0 | 0 |

**Observation:** Only `seller_users` has live data (6 rows). All other 13 tables are empty. The `seller_users` table has 8 **dead tuples** and 26 `mods_since_analyze` with **ZERO autoanalyze/autovacuum** ever run — a vacuum deficit risk.

#### Enum Types (Seller DB)

| Enum Type | Values |
|:---|:---|
| `status_enum` | `active, inactive, suspended, archived, draft` |
| `space_type_enum` | `individual, company, agency, hybrid_seller, goods, services` |
| `location_type_enum` | `online_only, physical_store, both, in_shop, at_customer, remote` |
| `discount_type_enum` | `none, percentage, flat` |
| `document_type_enum` | `business_license, tax_registration, identity_proof, address_proof, other` |
| `token_type_enum` | `access, refresh, email_verification, phone_verification` |
| `verification_channel_enum` | `email, phone` |
| `verification_purpose_enum` | `registration, login, profile_update, password_reset` |

> [!TIP]
> The Seller DB has the richest and most well-structured enum type system across all three PostgreSQL databases. Consider replicating this pattern to Buyer and Delivery DBs where `varchar` status fields currently exist.

#### Foreign Key Relationship Graph (Seller DB)

```
seller_users (root)
├── seller_auth_accounts        [user_id → seller_users.user_id]
├── seller_addresses            [user_id → seller_users.user_id]
├── seller_payment_accounts     [user_id → seller_users.user_id]
├── seller_wallets              [user_id → seller_users.user_id]
│   └── seller_transactions     [wallet_id → seller_wallets.wallet_id]
├── seller_business_details     [seller_id → seller_users.user_id]
├── seller_payment_methods      [seller_id → seller_users.user_id]
└── seller_user_roles           [user_id → seller_users.user_id]
    └── seller_roles (root)
        ├── seller_role_permissions [role_id → seller_roles.role_id]
        └── seller_permissions (root)
            └── seller_role_permissions [permission_id → seller_permissions.permission_id]
```

**Assessment:** Excellent relational design. All child tables cascade properly from `seller_users`. The RBAC model (`seller_roles`, `seller_permissions`, `seller_role_permissions`) is fully normalized.

---

### 2.2 Buyer Neon DB (`broad-bar-60771048`) — `opentrade_buyer_db`

**Live DB Size:** `8,504 KB` (~8.3 MB)

#### Table Inventory & Storage Profile

| Table | Total Size | Table Size | Index Size | Columns | Live Rows | Dead Rows |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|
| `orders` | 128 kB | 8192 B | 112 kB | **13** | **1** | 0 |
| `buyer_users` | 112 kB | 8192 B | 96 kB | 10 | **1** | 5 |
| `bookings` | 64 kB | 0 B | 56 kB | 14 | 0 | 0 |
| `buyer_address` | 64 kB | 8192 B | 48 kB | 12 | **1** | 0 |
| `otps` | 48 kB | 8192 B | 32 kB | 5 | 0 | **12** |
| `order_items` | 48 kB | 8192 B | 32 kB | 10 | **1** | 0 |
| `buyer_cart` | 40 kB | 0 B | 32 kB | 13 | 0 | 0 |
| `cms_pages` | 16 kB | 0 B | 8 kB | 4 | 0 | 0 |

> [!WARNING]
> The `otps` table has **12 dead rows** and **17 mods_since_analyze** with **zero vacuums ever run**. OTP tables are high-churn (INSERT/DELETE per auth attempt). This is a **bloat time-bomb** — at scale, this will cause severe performance degradation without proper TTL/vacuum configuration.

#### Foreign Key Relationship Graph (Buyer DB)

```
buyer_users (root)
├── buyer_address    [buyer_id → buyer_users.buyer_id] CASCADE DELETE/UPDATE
├── buyer_cart       [buyer_id → buyer_users.buyer_id] CASCADE DELETE/UPDATE
├── orders           [buyer_id → buyer_users.buyer_id]
│   └── order_items  [order_id → orders.order_id]     CASCADE DELETE
└── bookings         [buyer_id → buyer_users.buyer_id]
```

**Assessment:** Clean, well-designed relational model. Cross-domain references (`seller_id`, `provider_id`, `shop_id`, `assigned_delivery_agent_id`, `assigned_operator_id`) are stored as bare `varchar` fields without FK constraints — this is correct for a microservice architecture but requires application-layer referential integrity validation.

---

### 2.3 Delivery Neon DB (`red-mud-42106196`) — `opentrade_delivery_db`

**Live DB Size:** `8,120 KB` (~7.9 MB)

#### Table Inventory & Storage Profile

| Table | Total Size | Table Size | Index Size | Columns | Live Rows | Dead Rows |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|
| `service_operators` | 64 kB | 8192 B | 48 kB | 8 | **2** | 4 |
| `delivery_agents` | 64 kB | 8192 B | 48 kB | 8 | **2** | 4 |
| `employee_accounts` | 32 kB | 0 B | 24 kB | 11 | 0 | 0 |
| `employee_permissions` | 24 kB | 0 B | 16 kB | 4 | 0 | 0 |
| `employee_wallets` | 16 kB | 0 B | 16 kB | 5 | 0 | 0 |
| `employee_roles` | 16 kB | 0 B | 16 kB | 4 | 0 | 0 |
| `employee_auth_accounts` | 8 kB | 0 B | 8 kB | 5 | 0 | 0 |
| `employee_user_roles` | 8 kB | 0 B | 8 kB | 2 | 0 | 0 |
| `employee_role_permissions` | 8 kB | 0 B | 8 kB | 2 | 0 | 0 |
| `employee_transactions` | 8 kB | 0 B | 8 kB | 7 | 0 | 0 |

> [!IMPORTANT]
> `delivery_agents` and `service_operators` each have **4 dead rows** vs 2 live rows. This is a **200% dead-to-live ratio** — almost certainly caused by repeated UPDATE/DELETE during seeding and testing with no vacuum ever running. These two tables are the most write-volatile in this database.

#### Foreign Key Relationship Graph (Delivery DB)

```
employee_accounts (root)
├── employee_auth_accounts  [employee_id → employee_accounts.employee_id]
├── employee_user_roles     [employee_id → employee_accounts.employee_id]
│   └── employee_roles      [role_id → employee_roles.role_id]
│       └── employee_role_permissions [role_id → employee_roles.role_id]
│           └── employee_permissions  [permission_id → employee_permissions.permission_id]
└── employee_wallets        [employee_id → employee_accounts.employee_id]
    └── employee_transactions [wallet_id → employee_wallets.wallet_id]

# Standalone (No FK)
delivery_agents    (independent — provisioned by admin, referenced by orders.assigned_delivery_agent_id)
service_operators  (independent — provisioned by admin, referenced by bookings.assigned_operator_id)
```

> [!IMPORTANT]
> `delivery_agents` and `service_operators` are **orphaned tables** in this database — they have no FK connections to the `employee_accounts` system. This creates a **dual identity architecture** where the Prisma schema (server4) provisions credentials into these two tables, but the extended `employee_accounts` RBAC system is disconnected. **This is a design cohesion risk.**

#### Index Usage Analysis (Delivery DB)

| Index | Table | Scans | Tuples Read | Tuples Fetched |
|:---|:---|:---:|:---:|:---:|
| `delivery_agents_pkey` | delivery_agents | **6** | 4 | 4 |
| `service_operators_pkey` | service_operators | **6** | 4 | 4 |
| All other 17 indexes | various | **0** | 0 | 0 |

> [!WARNING]
> **100% of secondary indexes in the Delivery DB have 0 scans.** Only the primary key indexes are being used. This indicates the `employee_accounts`, `employee_roles`, `employee_wallets` etc. feature set is **completely unused** in the current codebase, making the associated indexes dead overhead.

---

## 🍃 Section 3: MongoDB Atlas — Deep Collection Analysis

### 3.1 Seller MongoDB (`opentrade-seller` → `opentrade_seller_db`)

**DB Stats:** 14 collections | 33 total objects | Avg object size: 676 B | Data: 21.8 KB | Storage: 415 KB | **66 indexes** | Index storage: 1.72 MB

#### Collection Document Counts

| Collection | Documents | Purpose |
|:---|:---:|:---|
| `shops` | **6** | Goods shop profiles |
| `products` | **6** | Product catalog |
| `price_inventory_management` | **7** | Product pricing & inventory |
| `delivery_partners` | **5** | Logistic partners linked to seller |
| `seller_portfolios` | **2** | Service provider portfolios |
| `shipments` | **2** | Shipment tracking records |
| `return_requests` | **2** | Product return management |
| `services` | **1** | Service catalog |
| `price_policies_management` | **0** | Price policy rules — **Empty** |
| `sku_management` | **0** | SKU/variant management — **Empty** |
| `offers` | **0** | Promotions & offers — **Empty** |
| `coupons` | **0** | Coupon system — **Empty** |
| `otp_codes` | **0** | Seller OTP (no residual) — **Clean** |
| `shipping_settings` | **0** | Shipping configuration — **Empty** |

> [!NOTE]
> The Seller MongoDB has the most active data of all MongoDB clusters: 6 shops + 6 products + 7 price entries reflect real feature testing. However, **6 out of 14 collections are empty**, indicating features (SKU management, offers, coupons, shipping settings) are not yet wired end-to-end.

> [!CAUTION]
> **66 indexes across 14 collections** (avg 4.7 indexes/collection) for only 33 documents means the **index overhead massively exceeds the data size** (1.72 MB indexes vs 21.8 KB data = **78:1 ratio**). While this is expected at low document counts, it's a critical metric to monitor as data grows. Review if all compound indexes are actually needed at this stage.

---

### 3.2 Buyer MongoDB (`openedtrade-buyer` → `opentrade_buyer_db`)

**DB Stats:** 7 collections | 5 total objects | Avg object size: 537 B | Data: 2.6 KB | Storage: 176 KB | **52 indexes** | Index storage: 988 KB

#### Collection Document Counts

| Collection | Documents | Purpose |
|:---|:---:|:---|
| `buyer_messages` | **3** | Messaging between buyer & seller |
| `conversations` | **1** | Conversation threads |
| `email_verification_otps` | **0** | OTP verification — **Clean** |
| `otp_verifications` | **0** | Secondary OTP store — **Empty** |
| `reviews_&_ratings` | **0** | Review system — **Empty** |
| `customer_inquiries` | **0** | Pre-purchase inquiries — **Empty** |
| `notifications` | **0** | User notification store — **Empty** |

> [!WARNING]
> **Two separate OTP collections** exist in the Buyer MongoDB: `email_verification_otps` and `otp_verifications`. Additionally, the Buyer Neon DB has an `otps` table. This means there are **3 distinct OTP storage mechanisms** for the buyer domain — a significant data duplicity risk and a potential authentication confusion vector.

> [!IMPORTANT]
> **52 indexes for only 5 documents** — the index-to-document ratio is **10.4:1**, representing 988 KB of index overhead for 2.6 KB of data. This is extreme over-indexing for the current scale.

---

### 3.3 Workforce MongoDB (`opentrade-workforce` → `opentrade_workforce_db`)

**DB Stats:** 2 collections | 4 total objects | Avg object size: 373 B | Data: 1.5 KB | Storage: 72 KB | **2 indexes** | Index storage: 72 KB

| Collection | Documents | Purpose |
|:---|:---:|:---|
| `service_executors` | **2** | Service executor rich profiles |
| `delivery_agents` | **2** | Delivery agent rich profiles |

> [!CAUTION]
> **`delivery_agents` exists in THREE places:**
> 1. `opentrade_workforce_db.delivery_agents` (MongoDB — rich profile, 2 docs)
> 2. `opentrade_delivery_db.delivery_agents` (Neon PostgreSQL — auth credentials, 2 rows)
> 3. `opentrade_seller_db.delivery_partners` (MongoDB — seller-linked logistics partners, 5 docs)
>
> This **triple-redundant entity** is the most critical data architecture issue in the entire platform. A delivery agent's identity is fragmented across 3 databases with no referential integrity.

---

### 3.4 Admin MongoDB (`opentrade-admin` → `opentrade_admin_db`)

**Status: ❌ COMPLETELY UNSEEDED**

The Admin MongoDB cluster (`opentrade-admin.yo1uljq.mongodb.net`) contains **zero application databases, zero collections, zero documents**. Only the internal `admin` and `local` system databases exist.

> [!WARNING]
> Despite the Admin backend (server4) having 8 model files (`adminAccount.model.ts`, `auditLog.model.ts`, `securityLog.model.ts`, `featureFlag.model.ts`, etc.), **none of these collections have been created or seeded** in the Admin MongoDB cluster. This means the entire Admin audit trail, activity log, and security monitoring infrastructure is **dead code** in the production database.

---

## ⚡ Section 4: Index Analysis — Cross-Database

### 4.1 PostgreSQL Index Summary

| Database | Total Indexes | Used Indexes | Unused Indexes | Top Index by Scans |
|:---|:---:|:---:|:---:|:---|
| Seller Neon | ~30+ | Low (dev stage) | Most | `seller_users_pkey` |
| Buyer Neon | ~20+ | Low (dev stage) | Most | `buyer_users_pkey`, `orders_pkey` |
| Delivery Neon | 19 | **2 only** | **17 (89%)** | `delivery_agents_pkey`, `service_operators_pkey` |

### 4.2 MongoDB Index Summary

| Database | Total Indexes | Documents | Index:Doc Ratio | Risk Level |
|:---|:---:|:---:|:---:|:---|
| Seller MongoDB | **66** | 33 | **2:1** | 🟡 Medium |
| Buyer MongoDB | **52** | 5 | **10.4:1** | 🔴 Critical |
| Workforce MongoDB | **2** | 4 | **0.5:1** | 🟢 Healthy |

---

## 🔴 Section 5: Critical Findings & Issues

### SEVERITY: CRITICAL 🔴

| # | Issue | Database | Impact | Recommendation |
|:--|:---|:---|:---|:---|
| C-1 | **Triple `delivery_agents` entity** across Neon PG + Workforce Mongo + Seller Mongo with no referential sync | All 3 DBs | Data corruption risk, identity fragmentation | Define single source of truth — PG as auth, MongoDB as profile. Remove `delivery_partners` from seller DB or rename clearly |
| C-2 | **Admin MongoDB is completely empty** — 8 audit/security model files, 0 collections created | Admin Mongo | Zero audit trail, zero security logging, blind spot for compliance | Immediately seed admin collections; add startup migrations |
| C-3 | **Zero vacuums ever run** on any PostgreSQL table | All 3 Neon DBs | Growing dead tuple bloat; will degrade query performance significantly at production scale | Enable Neon auto-suspend + configure `autovacuum` appropriately; run `ANALYZE` on all tables now |
| C-4 | **`otps` table: 12 dead rows** vs 0 live rows — 100% dead tuple composition | Buyer Neon | Table scan performance degradation for future auth queries | Add TTL-based OTP cleanup job; run `VACUUM FULL otps` now |
| C-5 | **`seller_users` dead row ratio = 57%** (8 dead / 14 total) | Seller Neon | Stale heap bloat on the most critical table | Run `VACUUM ANALYZE seller_users` immediately |
| C-6 | **`delivery_agents` + `service_operators` dead row ratio = 200%** (4 dead each / 2 live) | Delivery Neon | Critical bloat in the only active delivery tables | Run `VACUUM FULL` on both tables |
| C-7 | **Ghost database residue** — `messages` database in Seller MongoDB cluster with 4 empty collections | Seller Mongo | Wasted storage overhead, potential confusion for developers | Drop the `messages` database from seller cluster |

---

### SEVERITY: HIGH 🟠

| # | Issue | Database | Impact | Recommendation |
|:--|:---|:---|:---|:---|
| H-1 | **Three OTP mechanisms** for buyer auth (Neon `otps` table + Mongo `email_verification_otps` + Mongo `otp_verifications`) | Buyer Neon + Buyer Mongo | Auth code confusion, potential security gap if one is stale | Consolidate to single OTP strategy; prefer Neon `otps` for transactional safety |
| H-2 | **`employee_accounts` RBAC system is fully disconnected** from `delivery_agents` and `service_operators` in Delivery DB | Delivery Neon | 17 of 19 indexes (89%) are completely unused dead overhead | Either connect the RBAC system or remove unused tables and indexes |
| H-3 | **`seller_business_details` has 1 dead tuple** with 0 live rows — orphaned write attempt | Seller Neon | Minor bloat but indicates failed/rolled-back KYC submission | Run `VACUUM seller_business_details`; investigate failed KYC operation |
| H-4 | **`JWT_SECRET=replace_with_long_random_secret`** in server1 and server4 `.env` | server1, server4 | **Critical security vulnerability** — token forgery risk | Rotate immediately with 256-bit cryptographic random secrets |
| H-5 | **Uniform internal API key** (`openedtrade-internal-service-key-2026`) across ALL 4 services | All servers | Single key compromise exposes all inter-service communication | Implement per-service asymmetric signing or individual secrets |

---

### SEVERITY: MEDIUM 🟡

| # | Issue | Database | Impact | Recommendation |
|:--|:---|:---|:---|:---|
| M-1 | **Buyer DB `bookings.assignedOperatorId`** stores operator ID as bare varchar — no FK | Buyer Neon | No referential integrity; stale operator IDs possible | Add validation at application layer; consider periodic orphan check job |
| M-2 | **`buyer_cart` and `cms_pages` are completely empty** (0 live, 0 dead) | Buyer Neon | Cart and CMS features likely not tested end-to-end | Verify routes, seed CMS pages for About/Terms/Privacy |
| M-3 | **Buyer MongoDB index-to-document ratio = 10.4:1** | Buyer Mongo | Excessive memory pressure for index maintenance at scale | Review and prune unused compound indexes in buyer MongoDB |
| M-4 | **`price_policies_management`, `sku_management`, `offers`, `coupons`, `shipping_settings`** — all empty in Seller MongoDB | Seller Mongo | Features registered but not usable; potential dead code in routes | Either wire these features end-to-end or mark routes as `[PLANNED]` |
| M-5 | **`reviews_&_ratings` collection name** uses `&` character | Buyer Mongo | Non-standard collection name; may cause issues in some MongoDB drivers | Rename to `reviews_and_ratings` |
| M-6 | **No cross-database monitoring or health-check mechanism** | Platform-wide | Silent failures in any of 7 endpoints go undetected | Implement database health check endpoint in each server |

---

## 📊 Section 6: Platform Data Health Dashboard

### 6.1 Live Data Volume Summary

```
NEON POSTGRESQL — LIVE ROW COUNTS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
seller_users              ████████████ 6 rows
delivery_agents                 ████ 2 rows
service_operators               ████ 2 rows
buyer_users                     ██ 1 row
orders                          ██ 1 row
order_items                     ██ 1 row
buyer_address                   ██ 1 row
[11 other tables]           ░░░░░░ 0 rows

MONGODB ATLAS — DOCUMENT COUNTS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
price_inventory_management  ████████████████ 7
shops                       █████████████ 6
products                    █████████████ 6
delivery_partners           ███████████ 5
buyer_messages              ████████ 3
seller_portfolios           ████ 2
shipments                   ████ 2
return_requests             ████ 2
service_executors           ████ 2 (workforce)
delivery_agents             ████ 2 (workforce)
conversations               ██ 1
services                    ██ 1
[13 other collections]      ░░░░░░ 0
```

### 6.2 Database Health Score

| Database | Vacuum Status | Index Efficiency | Data Integrity | FK Coverage | Health Score |
|:---|:---:|:---:|:---:|:---:|:---:|
| Seller Neon | 🔴 Never Run | 🟡 Dev Stage | 🟢 Excellent | 🟢 Complete | **62/100** |
| Buyer Neon | 🔴 Never Run | 🟡 Dev Stage | 🟢 Good | 🟢 Complete | **65/100** |
| Delivery Neon | 🔴 Never Run | 🔴 89% Unused | 🟡 Disconnected | 🟡 Partial | **45/100** |
| Seller MongoDB | 🟢 N/A | 🟡 High Ratio | 🟢 Active | 🟢 N/A | **72/100** |
| Buyer MongoDB | 🟢 N/A | 🔴 10:1 Ratio | 🟡 Scattered OTP | 🟢 N/A | **55/100** |
| Workforce MongoDB | 🟢 N/A | 🟢 Healthy | 🟢 Good | 🟢 N/A | **80/100** |
| Admin MongoDB | 🟢 N/A | 🟢 N/A | 🔴 Unseeded | 🔴 Missing | **15/100** |

**Overall Platform DB Health: 56/100 — Development Stage ⚠️**

---

## 🛠️ Section 7: Immediate Action Items (Priority Queue)

### P0 — Execute Today

```sql
-- 1. Fix vacuum deficit on seller_users (CRITICAL)
VACUUM ANALYZE seller_users;

-- 2. Fix OTP table bloat in buyer DB (CRITICAL)
VACUUM FULL otps;
DELETE FROM otps WHERE expires_at < NOW(); -- Clear expired tokens

-- 3. Fix delivery table bloat (CRITICAL)
VACUUM FULL delivery_agents;
VACUUM FULL service_operators;

-- 4. Analyze all tables (ALL 3 DBS)
ANALYZE;
```

### P1 — This Week

- [ ] **Rotate JWT secrets**: Replace `replace_with_long_random_secret` in `server1` and `server4` `.env`  
- [ ] **Seed Admin MongoDB** — run migration to create all 8 collections (`admin_accounts`, `audit_logs`, `security_logs`, etc.)  
- [ ] **Drop ghost `messages` DB** from the Seller MongoDB cluster  
- [ ] **Consolidate OTP strategy** — pick one mechanism for buyer OTP and deprecate the other two  
- [ ] **Rename `reviews_&_ratings`** collection → `reviews_and_ratings`

### P2 — This Month

- [ ] **Resolve delivery agent identity split** — define canonical schema and sync mechanism between Neon PG (auth) and Workforce MongoDB (profile)  
- [ ] **Connect or remove `employee_accounts` RBAC** in Delivery Neon DB  
- [ ] **Drop or justify 17 unused indexes** in Delivery Neon  
- [ ] **Prune Buyer MongoDB indexes** — audit and remove compound indexes not used by any query  
- [ ] **Wire empty features** or mark them deferred: `sku_management`, `offers`, `coupons`, `shipping_settings`, `price_policies_management`  
- [ ] **Implement per-service database health-check endpoint**  
- [ ] **Add OTP expiry cleanup scheduled job** (cron every 15 min) in server2

---

## 📐 Section 8: Architecture Recommendations

### 8.1 Cross-Domain Reference Strategy

The platform currently uses **bare `varchar` cross-references** between microservices (e.g., `orders.seller_id`, `bookings.provider_id`, `orders.assigned_delivery_agent_id`). This is architecturally correct for microservices but requires:

1. **Application-layer validation** — verify referenced entity exists before INSERT
2. **Saga/event-based consistency** — use message queues for cross-service entity lifecycle events
3. **Periodic consistency checks** — scheduled jobs to detect orphaned references

### 8.2 Recommended Vacuum/Autovacuum Configuration (Neon)

```sql
-- For high-churn tables (otps, seller_users):
ALTER TABLE otps SET (
  autovacuum_vacuum_scale_factor = 0.01,   -- vacuum after 1% dead tuples
  autovacuum_analyze_scale_factor = 0.005, -- analyze after 0.5% changes
  autovacuum_vacuum_cost_delay = 2         -- aggressive vacuum
);
```

### 8.3 Delivery Agent Identity — Recommended Canonical Model

```
Single Source of Truth:
  Neon PG delivery_agents    → Authentication credentials (agent_id, email, password_hash, status)
  Workforce MongoDB agents   → Operational profile (location, vehicle, assignments, earnings history)
  Seller MongoDB (REMOVE)    → delivery_partners should be renamed to logistics_couriers 
                               and NOT store agent credentials/identity
```

### 8.4 Missing Tables / Future Scalability Gaps

| Gap | Affected Domain | Risk |
|:---|:---|:---|
| No `products` or `shops` table in PostgreSQL | Seller | MongoDB-only catalog means no ACID ordering guarantees |
| No `notifications` table in Neon (only MongoDB) | Buyer | Notification delivery guarantees unverifiable |
| No `audit_log` in any PostgreSQL DB | Platform | Compliance gap — no tamper-proof audit trail |
| No `platform_settings` / `feature_flags` table in PG | Admin | Feature flags only in MongoDB — no transactional rollback |

---

## 📜 Section 9: Diagnostic Metadata

| Parameter | Value |
|:---|:---|
| Report Generated | 2026-09-12 22:20 IST |
| PostgreSQL Databases Probed | 3 (Seller, Buyer, Delivery) |
| MongoDB Clusters Probed | 4 (Seller, Buyer, Workforce, Admin) |
| SQL Queries Executed | 18 diagnostic queries |
| MongoDB Operations Executed | 21 operations |
| Codebase Files Analyzed | ~35 model/schema/config files |
| Platform Architecture Pattern | Polyglot Microservices (Neon PG + MongoDB Atlas) |
| ORM Used | Prisma (PG), Mongoose (MongoDB) |
| Primary Language | TypeScript (server2, server3, server4), JavaScript (server1) |
| Infrastructure Provider | Neon Serverless + MongoDB Atlas + AWS |

---

*Report compiled by: Senior Software Engineer & Backend Database Manager*  
*Analysis Methodology: Live database query execution (MCP Neon + MongoDB tools) + static code analysis of 35 schema/model files across all 4 microservices*
