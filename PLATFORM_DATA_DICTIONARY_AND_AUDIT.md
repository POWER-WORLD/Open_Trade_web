# OpenTrade Platform: Unified Database Architecture & Complete Datafields Audit

> **Document Classification:** Enterprise Database Architecture, Datafield Dictionary & Multi-Database Integrity Audit  
> **Prepared By:** Senior Database Architect & Senior Backend Engineer  
> **Generated Date:** 2026-09-12T16:00:08.417Z  
> **Scope:** 3 Neon PostgreSQL Databases, 4 MongoDB Clusters (7 Total Active Connection Endpoints), and 4 Backend Microservices (`server1`, `server2`, `server3`, `server4`)  

---

## 1. System Overview & Connection Topology

The OpenTrade platform is designed around four functional services:
1. **Seller Service (`server1`)**: Port 5001. Handles seller authentication, business KYC, banking/payouts, shop customization, product/service catalog, pricing, inventory, and fulfillment shipping.
2. **Buyer Service (`server2`)**: Port 5002. Handles customer authentication, addresses, cart state, order creation, service bookings, CMS, and customer messaging.
3. **Delivery / Workforce Service (`server3`)**: Port 5003. Handles delivery agent and service technician dispatch, shifts, live tracking, and task completion.
4. **Admin Service (`server4`)**: Port 5004. Platform governance, moderation, audit logging, and cross-domain inspection.

Across these services, persistence is split between **Serverless PostgreSQL (Neon)** for transactional accounts and ledger consistency, and **MongoDB Atlas** for rich catalog hierarchies, semi-structured documents, and messaging.

```
                               ┌─────────────────────────────┐
                               │       OPENTRADE SYSTEM      │
                               └──────────────┬──────────────┘
               ┌───────────────────────────────┼───────────────────────────────┐
               │                               │                               │
               ▼                               ▼                               ▼
     ┌──────────────────┐            ┌──────────────────┐            ┌──────────────────┐
     │  SELLER DOMAIN   │            │   BUYER DOMAIN   │            │ DELIVERY DOMAIN  │
     │   (Server 1)     │            │    (Server 2)    │            │   (Server 3)     │
     └─────────┬────────┘            └─────────┬────────┘            └─────────┬────────┘
          ┌────┴────┐                     ┌────┴────┐                     ┌────┴────┐
          ▼         ▼                     ▼         ▼                     ▼         ▼
      [Neon PG]  [Mongo]              [Neon PG]  [Mongo]              [Neon PG]  [Mongo]
       Seller     Seller                Buyer     Buyer               Delivery  Workforce
      Database   Database             Database   Database             Database   Database
          │         │                     │         │                     │         │
          └─────────┴─────────────────────┼─────────┴─────────────────────┴─────────┘
                                          ▼
                                ┌──────────────────┐
                                │   ADMIN DOMAIN   │
                                │    (Server 4)    │
                                │  [Admin Mongo]   │
                                └──────────────────┘
```

### 1.1 Complete Connection Inventory (7 Databases)

| # | Database Target | Engine | Host / Endpoint | Database Name | Active Collections / Tables | Live Document / Row Count | Connection Env Variable |
| :- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Seller Neon DB** | PostgreSQL 17 | `ep-lingering-dust-aigrke3a-pooler` (AWS us-east-1) | `neondb` | 14 Tables | 6 rows | `SELLER_NEON_DATABASE_URL` |
| **2** | **Buyer Neon DB** | PostgreSQL 17 | `ep-square-heart-anbd48kl-pooler` (AWS us-east-1) | `neondb` | 8 Tables | 3 rows | `BUYER_NEON_DATABASE_URL` |
| **3** | **Delivery Neon DB** | PostgreSQL 17 | `ep-snowy-glitter-amrjnlqe-pooler` (AWS us-east-1) | `neondb` | 10 Tables | 4 rows | `DELIVERY_NEON_DATABASE_URL` |
| **4** | **Seller MongoDB** | MongoDB Atlas | `opentrade-seller.8whrh0v.mongodb.net` | `opentrade_seller_db` | 14 Collections | 26 documents | `SELLER_MONGO_DATABASE_URL` |
| **—** | *(Seller Mongo Aux)* | MongoDB Atlas | `opentrade-seller.8whrh0v.mongodb.net` | `messages` *(Redundant)* | 4 Collections | 0 documents (Empty) | `SELLER_MONGO_DATABASE_URL` |
| **5** | **Buyer MongoDB** | MongoDB Atlas | `openedtrade-buyer.pskkbtl.mongodb.net` | `opentrade_buyer_db` | 7 Collections | 5 documents | `BUYER_MONGO_DATABASE_URL` / `COMMUNICATION_MONGO_DATABASE_URL` |
| **6** | **Workforce MongoDB**| MongoDB Atlas | `opentrade-workforce.bweghe1.mongodb.net` | `opentrade_workforce_db` | 2 Collections | 4 documents | `DELIVERY_MONGO_DATABASE_URL` / `WORKFORCE_MONGO_DATABASE_URL` |
| **7** | **Admin MongoDB** | MongoDB Atlas | `opentrade-admin.yo1uljq.mongodb.net` | `opentrade_admin_db` | 0 Collections (Unseeded) | 0 documents | `ADMIN_MONGO_DATABASE_URL` |

---

## 2. Exhaustive Datafield Dictionary (Live Extracted Schemas)

### PART 1: PostgreSQL Databases (Neon Serverless)

#### 2.1 Seller Neon Database (`shy-frog-72852906`)
*Transactional identity, authentication accounts, bank payout configurations, wallets, and ledger records for sellers.*


### Table: `seller_addresses` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `address_id` | `character varying(36)` | NO | — | **PRIMARY KEY** |
| `user_id` | `character varying(36)` | NO | — | FK -> `seller_users.user_id` |
| `country_code` | `character varying(2)` | NO | — | NOT NULL |
| `state_name` | `character varying(120)` | NO | — | NOT NULL |
| `city_name` | `character varying(120)` | NO | — | NOT NULL |
| `postal_code` | `character varying(20)` | NO | — | NOT NULL |
| `address_line_1` | `character varying(255)` | NO | — | NOT NULL |
| `address_line_2` | `character varying(255)` | YES | — | — |
| `is_primary` | `bool` | NO | `false` | NOT NULL |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL |
| `updated_at` | `timestamptz` | NO | `now()` | NOT NULL |



### Table: `seller_auth_accounts` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `auth_account_id` | `character varying(36)` | NO | — | **PRIMARY KEY** |
| `user_id` | `character varying(36)` | NO | — | FK -> `seller_users.user_id` |
| `provider_name` | `character varying(50)` | NO | — | NOT NULL |
| `provider_key` | `character varying(255)` | NO | — | NOT NULL |
| `status` | `status_enum` | NO | `'active'::status_enum` | NOT NULL |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL |
| `updated_at` | `timestamptz` | NO | `now()` | NOT NULL |



### Table: `seller_business_details` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `seller_id` | `character varying(36)` | NO | — | **PRIMARY KEY**, FK -> `seller_users.user_id` |
| `business_detail` | `jsonb` | NO | `'{}'::jsonb` | NOT NULL |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL |
| `updated_at` | `timestamptz` | NO | `now()` | NOT NULL |



### Table: `seller_payment_accounts` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `account_id` | `character varying(36)` | NO | — | **PRIMARY KEY** |
| `user_id` | `character varying(36)` | NO | — | FK -> `seller_users.user_id` |
| `account_holder_name` | `character varying(140)` | NO | — | NOT NULL |
| `bank_name` | `character varying(140)` | NO | — | NOT NULL |
| `account_number` | `character varying(64)` | NO | — | NOT NULL |
| `ifsc_code` | `character varying(20)` | YES | — | — |
| `paypal_id` | `character varying(180)` | YES | — | — |
| `upi_id` | `character varying(120)` | YES | — | — |
| `is_primary` | `bool` | NO | `false` | NOT NULL |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL |
| `updated_at` | `timestamptz` | NO | `now()` | NOT NULL |



### Table: `seller_payment_methods` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `seller_id` | `character varying(36)` | NO | — | **PRIMARY KEY**, FK -> `seller_users.user_id` |
| `bank1_account_holder_name` | `character varying(140)` | YES | — | — |
| `bank1_bank_name` | `character varying(140)` | YES | — | — |
| `bank1_account_number` | `character varying(64)` | YES | — | — |
| `bank1_ifsc_code` | `character varying(20)` | YES | — | — |
| `bank1_branch_name` | `character varying(140)` | YES | — | — |
| `bank1_account_type` | `character varying(40)` | YES | — | — |
| `bank2_account_holder_name` | `character varying(140)` | YES | — | — |
| `bank2_bank_name` | `character varying(140)` | YES | — | — |
| `bank2_account_number` | `character varying(64)` | YES | — | — |
| `bank2_ifsc_code` | `character varying(20)` | YES | — | — |
| `bank2_branch_name` | `character varying(140)` | YES | — | — |
| `bank2_account_type` | `character varying(40)` | YES | — | — |
| `upi_id_holder_name` | `character varying(140)` | YES | — | — |
| `upi_id` | `character varying(120)` | YES | — | — |
| `upi_qr_code_image` | `text` | YES | — | — |
| `paypal_account_holder_name` | `character varying(140)` | YES | — | — |
| `paypal_id` | `character varying(180)` | YES | — | — |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL |
| `updated_at` | `timestamptz` | NO | `now()` | NOT NULL |



### Table: `seller_payout_requests` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `payout_id` | `character varying(40)` | NO | — | **PRIMARY KEY** |
| `seller_id` | `character varying(32)` | NO | — | NOT NULL |
| `amount` | `numeric` | NO | — | NOT NULL |
| `status` | `character varying(20)` | NO | `'pending'::character varying` | NOT NULL |
| `payout_method` | `character varying(20)` | NO | — | NOT NULL |
| `payout_details` | `jsonb` | NO | `'{}'::jsonb` | NOT NULL |
| `admin_notes` | `text` | YES | — | — |
| `reference_number` | `character varying(100)` | YES | — | — |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL |
| `updated_at` | `timestamptz` | NO | `now()` | NOT NULL |



### Table: `seller_permissions` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `permission_id` | `character varying(36)` | NO | — | **PRIMARY KEY** |
| `name` | `character varying(120)` | NO | — | UNIQUE |
| `description` | `text` | YES | — | — |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL |
| `updated_at` | `timestamptz` | NO | `now()` | NOT NULL |



### Table: `seller_role_permissions` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `role_id` | `character varying(36)` | NO | — | **PRIMARY KEY**, **PRIMARY KEY**, FK -> `seller_roles.role_id` |
| `permission_id` | `character varying(36)` | NO | — | **PRIMARY KEY**, **PRIMARY KEY**, FK -> `seller_permissions.permission_id` |



### Table: `seller_roles` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `role_id` | `character varying(36)` | NO | — | **PRIMARY KEY** |
| `name` | `character varying(80)` | NO | — | UNIQUE |
| `status` | `status_enum` | NO | `'active'::status_enum` | NOT NULL |
| `is_deleted` | `bool` | NO | `false` | NOT NULL |
| `deleted_at` | `timestamptz` | YES | — | — |
| `deleted_by` | `character varying(80)` | YES | — | — |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL |
| `updated_at` | `timestamptz` | NO | `now()` | NOT NULL |
| `created_by` | `character varying(80)` | YES | — | — |
| `updated_by` | `character varying(80)` | YES | — | — |



### Table: `seller_subscription_plans` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `plan_id` | `character varying(36)` | NO | — | **PRIMARY KEY** |
| `plan_name` | `character varying(80)` | NO | — | UNIQUE |
| `price` | `numeric` | NO | `0` | NOT NULL |
| `validity_days` | `int4` | NO | `30` | NOT NULL |
| `features` | `jsonb` | NO | `'{}'::jsonb` | NOT NULL |
| `is_active` | `bool` | NO | `true` | NOT NULL |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL |
| `updated_at` | `timestamptz` | NO | `now()` | NOT NULL |



### Table: `seller_transactions` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `transaction_id` | `character varying(36)` | NO | — | **PRIMARY KEY** |
| `wallet_id` | `character varying(36)` | NO | — | FK -> `seller_wallets.wallet_id` |
| `amount` | `numeric` | NO | — | NOT NULL |
| `transaction_type` | `character varying(20)` | NO | — | NOT NULL |
| `status` | `character varying(20)` | NO | `'pending'::character varying` | NOT NULL |
| `reference_id` | `character varying(120)` | YES | — | — |
| `description` | `text` | YES | — | — |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL |
| `seller_id` | `character varying(32)` | YES | — | — |
| `type` | `character varying(30)` | YES | — | — |



### Table: `seller_user_roles` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `user_id` | `character varying(36)` | NO | — | **PRIMARY KEY**, **PRIMARY KEY**, FK -> `seller_users.user_id` |
| `role_id` | `character varying(36)` | NO | — | **PRIMARY KEY**, **PRIMARY KEY**, FK -> `seller_roles.role_id` |



### Table: `seller_users` (Rows: 6)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `user_id` | `character varying(36)` | NO | — | **PRIMARY KEY** |
| `seller_id` | `character varying(36)` | YES | — | UNIQUE |
| `full_name` | `character varying(120)` | NO | — | NOT NULL |
| `email` | `character varying(180)` | NO | — | UNIQUE |
| `phone` | `character varying(30)` | NO | — | UNIQUE |
| `password_hash` | `character varying(255)` | NO | — | NOT NULL |
| `status` | `status_enum` | NO | `'active'::status_enum` | NOT NULL |
| `email_verified` | `bool` | NO | `false` | NOT NULL |
| `phone_verified` | `bool` | NO | `false` | NOT NULL |
| `email_verified_at` | `timestamptz` | YES | — | — |
| `phone_verified_at` | `timestamptz` | YES | — | — |
| `last_login_at` | `timestamptz` | YES | — | — |
| `is_deleted` | `bool` | NO | `false` | NOT NULL |
| `deleted_at` | `timestamptz` | YES | — | — |
| `deleted_by` | `character varying(80)` | YES | — | — |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL |
| `updated_at` | `timestamptz` | NO | `now()` | NOT NULL |
| `created_by` | `character varying(80)` | YES | — | — |
| `updated_by` | `character varying(80)` | YES | — | — |
| `profile_photo_url` | `text` | YES | — | — |
| `date_of_birth` | `date` | YES | — | — |
| `gender` | `character varying(40)` | YES | — | — |
| `nationality` | `character varying(80)` | YES | — | — |
| `alternate_contact_number` | `character varying(30)` | YES | — | — |
| `short_bio` | `text` | YES | — | — |
| `social_media_links` | `jsonb` | NO | `'[]'::jsonb` | NOT NULL |
| `personal_address` | `jsonb` | NO | `'{}'::jsonb` | NOT NULL |



### Table: `seller_wallets` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `wallet_id` | `character varying(36)` | NO | — | **PRIMARY KEY** |
| `user_id` | `character varying(36)` | NO | — | UNIQUE, FK -> `seller_users.user_id` |
| `balance` | `numeric` | NO | `0` | NOT NULL |
| `currency` | `character varying(3)` | NO | `'INR'::character varying` | NOT NULL |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL |
| `updated_at` | `timestamptz` | NO | `now()` | NOT NULL |



---

#### 2.2 Buyer Neon Database (`broad-bar-60771048`)
*Transactional buyer accounts, shipping addresses, active carts, orders, order items, and bookings.*


### Table: `bookings` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `booking_id` | `text` | NO | — | **PRIMARY KEY** |
| `buyer_id` | `character varying(17)` | NO | — | FK -> `buyer_users.buyer_id` |
| `provider_id` | `character varying(32)` | NO | — | NOT NULL |
| `service_id` | `text` | NO | — | NOT NULL |
| `booking_date` | `date` | NO | — | NOT NULL |
| `time_slot` | `character varying(50)` | NO | — | NOT NULL |
| `price` | `numeric` | NO | — | NOT NULL |
| `status` | `character varying(50)` | NO | `'pending'::character varying` | NOT NULL |
| `payment_status` | `character varying(50)` | NO | `'pending'::character varying` | NOT NULL |
| `completion_status` | `character varying(30)` | NO | `'pending'::character varying` | NOT NULL |
| `notes` | `text` | YES | — | — |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL |
| `updated_at` | `timestamptz` | NO | — | NOT NULL |
| `assigned_operator_id` | `character varying(40)` | YES | — | — |



### Table: `buyer_address` (Rows: 1)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `int8` | NO | `nextval('buyer_address_id_seq'::regclass)` | **PRIMARY KEY** |
| `buyer_id` | `character varying(17)` | NO | — | FK -> `buyer_users.buyer_id` |
| `full_name` | `character varying(120)` | NO | — | NOT NULL |
| `phone` | `character varying(20)` | NO | — | NOT NULL |
| `address_line` | `character varying(255)` | NO | — | NOT NULL |
| `city` | `character varying(120)` | NO | — | NOT NULL |
| `state` | `character varying(120)` | NO | — | NOT NULL |
| `pincode` | `character varying(20)` | NO | — | NOT NULL |
| `country` | `character varying(80)` | NO | — | NOT NULL |
| `is_default` | `bool` | NO | `false` | NOT NULL |
| `created_at` | `timestamptz` | NO | `CURRENT_TIMESTAMP` | NOT NULL |
| `updated_at` | `timestamptz` | NO | — | NOT NULL |



### Table: `buyer_cart` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `int8` | NO | `nextval('buyer_cart_id_seq'::regclass)` | **PRIMARY KEY** |
| `buyer_id` | `character varying(17)` | NO | — | FK -> `buyer_users.buyer_id` |
| `item_id` | `character varying(120)` | NO | — | NOT NULL |
| `item_type` | `character varying(30)` | NO | — | NOT NULL |
| `product_or_service` | `character varying(20)` | YES | — | — |
| `quantity` | `int4` | NO | `1` | NOT NULL |
| `is_watchlist` | `bool` | NO | `false` | NOT NULL |
| `title` | `character varying(180)` | YES | — | — |
| `unit_price` | `numeric` | YES | — | — |
| `currency` | `character varying(3)` | YES | — | — |
| `thumbnail` | `character varying(1024)` | YES | — | — |
| `created_at` | `timestamptz` | NO | `CURRENT_TIMESTAMP` | NOT NULL |
| `updated_at` | `timestamptz` | NO | — | NOT NULL |



### Table: `buyer_users` (Rows: 1)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `user_id` | `character varying(16)` | NO | — | **PRIMARY KEY** |
| `buyer_id` | `character varying(17)` | NO | — | UNIQUE |
| `full_name` | `character varying(120)` | NO | — | NOT NULL |
| `email` | `character varying(255)` | NO | — | UNIQUE |
| `phone` | `character varying(20)` | NO | — | UNIQUE |
| `email_verified` | `bool` | NO | `false` | NOT NULL |
| `phone_verified` | `bool` | NO | `false` | NOT NULL |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL |
| `updated_at` | `timestamptz` | NO | — | NOT NULL |
| `password` | `character varying(255)` | NO | — | NOT NULL |



### Table: `cms_pages` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `key` | `character varying(50)` | NO | — | **PRIMARY KEY** |
| `title` | `character varying(120)` | NO | — | NOT NULL |
| `content` | `text` | NO | — | NOT NULL |
| `updated_at` | `timestamptz` | NO | — | NOT NULL |



### Table: `order_items` (Rows: 1)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `order_item_id` | `text` | NO | — | **PRIMARY KEY** |
| `order_id` | `text` | NO | — | FK -> `orders.order_id` |
| `product_id` | `text` | NO | — | NOT NULL |
| `quantity` | `int4` | NO | — | NOT NULL |
| `price` | `numeric` | NO | — | NOT NULL |
| `total_price` | `numeric` | NO | — | NOT NULL |
| `title` | `character varying(255)` | YES | — | — |
| `thumbnail` | `character varying(1024)` | YES | — | — |
| `currency` | `character varying(3)` | YES | — | — |
| `item_type` | `character varying(20)` | NO | `'product'::character varying` | NOT NULL |



### Table: `orders` (Rows: 1)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `order_id` | `text` | NO | — | **PRIMARY KEY** |
| `buyer_id` | `character varying(17)` | NO | — | FK -> `buyer_users.buyer_id` |
| `seller_id` | `character varying(32)` | NO | — | NOT NULL |
| `shop_id` | `text` | YES | — | — |
| `total_amount` | `numeric` | NO | — | NOT NULL |
| `status` | `character varying(50)` | NO | `'pending'::character varying` | NOT NULL |
| `payment_method` | `character varying(30)` | NO | `'card'::character varying` | NOT NULL |
| `payment_status` | `character varying(50)` | NO | `'pending'::character varying` | NOT NULL |
| `delivery_status` | `character varying(30)` | NO | `'pending'::character varying` | NOT NULL |
| `address` | `jsonb` | NO | — | NOT NULL |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL |
| `updated_at` | `timestamptz` | NO | — | NOT NULL |
| `assigned_delivery_agent_id` | `character varying(40)` | YES | — | — |



### Table: `otps` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `int4` | NO | `nextval('otps_id_seq'::regclass)` | **PRIMARY KEY** |
| `key` | `character varying(255)` | NO | — | NOT NULL |
| `otp` | `character varying(10)` | NO | — | NOT NULL |
| `expires_at` | `timestamptz` | NO | — | NOT NULL |
| `meta` | `jsonb` | YES | — | — |



---

#### 2.3 Delivery / Workforce Neon Database (`red-mud-42106196`)
*Workforce employees, delivery agents, service operators, permissions, roles, and employee wallets.*


### Table: `delivery_agents` (Rows: 2)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `character varying(36)` | NO | — | **PRIMARY KEY** |
| `agent_id` | `character varying(40)` | NO | — | UNIQUE |
| `name` | `character varying(120)` | NO | — | NOT NULL |
| `email` | `character varying(255)` | NO | — | UNIQUE |
| `phone` | `character varying(30)` | NO | — | NOT NULL |
| `status` | `character varying(20)` | NO | `'active'::character varying` | NOT NULL |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL |
| `password_hash` | `character varying(255)` | YES | — | — |



### Table: `employee_accounts` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `employee_id` | `character varying(36)` | NO | — | **PRIMARY KEY** |
| `full_name` | `character varying(120)` | NO | — | NOT NULL |
| `email` | `character varying(255)` | NO | — | UNIQUE |
| `phone` | `character varying(30)` | NO | — | UNIQUE |
| `password_hash` | `character varying(255)` | NO | — | NOT NULL |
| `employee_type` | `character varying(40)` | NO | — | NOT NULL |
| `status` | `status_enum` | NO | `'active'::status_enum` | NOT NULL |
| `is_deleted` | `bool` | NO | `false` | NOT NULL |
| `deleted_at` | `timestamptz` | YES | — | — |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL |
| `updated_at` | `timestamptz` | NO | `now()` | NOT NULL |



### Table: `employee_auth_accounts` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `auth_account_id` | `character varying(36)` | NO | — | **PRIMARY KEY** |
| `employee_id` | `character varying(36)` | NO | — | FK -> `employee_accounts.employee_id` |
| `provider_name` | `character varying(50)` | NO | — | NOT NULL |
| `provider_key` | `character varying(255)` | NO | — | NOT NULL |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL |



### Table: `employee_permissions` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `permission_id` | `character varying(36)` | NO | — | **PRIMARY KEY** |
| `name` | `character varying(120)` | NO | — | UNIQUE |
| `description` | `text` | YES | — | — |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL |



### Table: `employee_role_permissions` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `role_id` | `character varying(36)` | NO | — | **PRIMARY KEY**, **PRIMARY KEY**, FK -> `employee_roles.role_id` |
| `permission_id` | `character varying(36)` | NO | — | **PRIMARY KEY**, **PRIMARY KEY**, FK -> `employee_permissions.permission_id` |



### Table: `employee_roles` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `role_id` | `character varying(36)` | NO | — | **PRIMARY KEY** |
| `name` | `character varying(80)` | NO | — | UNIQUE |
| `status` | `status_enum` | NO | `'active'::status_enum` | NOT NULL |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL |



### Table: `employee_transactions` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `transaction_id` | `character varying(36)` | NO | — | **PRIMARY KEY** |
| `wallet_id` | `character varying(36)` | NO | — | FK -> `employee_wallets.wallet_id` |
| `amount` | `numeric` | NO | — | NOT NULL |
| `transaction_type` | `character varying(20)` | NO | — | NOT NULL |
| `status` | `character varying(20)` | NO | `'pending'::character varying` | NOT NULL |
| `reference_id` | `character varying(120)` | YES | — | — |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL |



### Table: `employee_user_roles` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `employee_id` | `character varying(36)` | NO | — | **PRIMARY KEY**, **PRIMARY KEY**, FK -> `employee_accounts.employee_id` |
| `role_id` | `character varying(36)` | NO | — | **PRIMARY KEY**, **PRIMARY KEY**, FK -> `employee_roles.role_id` |



### Table: `employee_wallets` (Rows: 0)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `wallet_id` | `character varying(36)` | NO | — | **PRIMARY KEY** |
| `employee_id` | `character varying(36)` | NO | — | UNIQUE, FK -> `employee_accounts.employee_id` |
| `balance` | `numeric` | NO | `0` | NOT NULL |
| `currency` | `character varying(3)` | NO | `'INR'::character varying` | NOT NULL |
| `updated_at` | `timestamptz` | NO | `now()` | NOT NULL |



### Table: `service_operators` (Rows: 2)
| Column Name | Data Type | Nullable | Default | Constraints & Keys |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `character varying(36)` | NO | — | **PRIMARY KEY** |
| `operator_id` | `character varying(40)` | NO | — | UNIQUE |
| `name` | `character varying(120)` | NO | — | NOT NULL |
| `email` | `character varying(255)` | NO | — | UNIQUE |
| `phone` | `character varying(30)` | NO | — | NOT NULL |
| `status` | `character varying(20)` | NO | `'active'::character varying` | NOT NULL |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL |
| `password_hash` | `character varying(255)` | YES | — | — |



---

### PART 2: MongoDB Clusters & Collections

#### 2.4 Seller MongoDB Cluster (`opentrade-seller.8whrh0v.mongodb.net`)
*Database: `opentrade_seller_db` — Authoritative seller catalog, product definitions, stock, pricing, store configs, and shipping.*


##### Collection: `coupons`
- **Live Document Count:** `0`
- **Indexes:** `_id`, `coupon_id` (UNIQUE), `shop_id`, `status`, `shop_id,code` (UNIQUE), `shop_id,status`

| Field Path | Inferred / Recorded Type | Notes & Semantic Purpose |
| :--- | :--- | :--- |
| *(Collection currently has 0 sampled documents)* | — | Schema defined in backend models |




##### Collection: `shipments`
- **Live Document Count:** `2`
- **Indexes:** `_id`, `shipment_id` (UNIQUE), `seller_id`, `order_id`

| Field Path | Inferred / Recorded Type | Notes & Semantic Purpose |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | |
| `shipment_id` | `string` | |
| `seller_id` | `string` | |
| `order_id` | `string` | |
| `carrier_id` | `string` | |
| `carrier_name` | `string` | |
| `tracking_number` | `string` | |
| `status` | `string` | |
| `estimated_delivery` | `Date` | |
| `tracking_history[].status` | `string` | |
| `tracking_history[].location` | `string` | |
| `tracking_history[].description` | `string` | |
| `tracking_history[].timestamp` | `Date` | |
| `tracking_history` | `Array` | |
| `createdAt` | `Date` | |
| `updatedAt` | `Date` | |




##### Collection: `delivery_partners`
- **Live Document Count:** `5`
- **Indexes:** `_id`, `partner_id`, `seller_id`, `seller_id,partner_id` (UNIQUE)

| Field Path | Inferred / Recorded Type | Notes & Semantic Purpose |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | |
| `partner_id` | `string` | |
| `seller_id` | `string` | |
| `name` | `string` | |
| `status` | `string` | |
| `api_key` | `string` | |
| `base_charge` | `number` | |
| `rate_per_kg` | `number` | |
| `is_custom` | `boolean` | |
| `createdAt` | `Date` | |
| `updatedAt` | `Date` | |




##### Collection: `price_inventory_management`
- **Live Document Count:** `7`
- **Indexes:** `_id`, `shopId`, `productId`, `status`, `shopId,productId` (UNIQUE)

| Field Path | Inferred / Recorded Type | Notes & Semantic Purpose |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | |
| `shopId` | `string` | |
| `productId` | `string` | |
| `pricing.currency` | `string` | |
| `pricing.listPrice` | `number` | |
| `pricing.salePrice` | `number` | |
| `pricing.costPrice` | `number` | |
| `pricing.taxRate` | `number` | |
| `pricing.discountType` | `string` | |
| `pricing.discountValue` | `number` | |
| `pricing` | `Object` | |
| `inventory.availableStock` | `number` | |
| `inventory.reservedStock` | `number` | |
| `inventory.incomingStock` | `number` | |
| `inventory.reorderLevel` | `number` | |
| `inventory.safetyStock` | `number` | |
| `inventory.allowBackorder` | `boolean` | |
| `inventory.minOrderQty` | `number` | |
| `inventory.maxOrderQty` | `number` | |
| `inventory` | `Object` | |
| `status` | `string` | |
| `updatedBy` | `string` | |
| `createdAt` | `Date` | |
| `updatedAt` | `Date` | |




##### Collection: `sku_management`
- **Live Document Count:** `0`
- **Indexes:** `_id`, `shopId`, `productId`, `skuCode`, `status`, `shopId,productId` (UNIQUE), `shopId,skuCode` (UNIQUE)

| Field Path | Inferred / Recorded Type | Notes & Semantic Purpose |
| :--- | :--- | :--- |
| *(Collection currently has 0 sampled documents)* | — | Schema defined in backend models |




##### Collection: `seller_portfolios`
- **Live Document Count:** `2`
- **Indexes:** `_id`, `sellerId` (UNIQUE)

| Field Path | Inferred / Recorded Type | Notes & Semantic Purpose |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | |
| `sellerId` | `string` | |
| `workSamples` | `Array` | |
| `certifications` | `Array` | |
| `experiences` | `Array` | |
| `createdAt` | `Date` | |
| `updatedAt` | `Date` | |
| `__v` | `number` | |




##### Collection: `shipping_settings`
- **Live Document Count:** `1`
- **Indexes:** `_id`, `seller_id` (UNIQUE)

| Field Path | Inferred / Recorded Type | Notes & Semantic Purpose |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | |
| `seller_id` | `string` | |
| `free_shipping_threshold` | `number` | |
| `flat_rate` | `number` | |
| `handling_fee` | `number` | |
| `origin_address.street` | `string` | |
| `origin_address.city` | `string` | |
| `origin_address.state` | `string` | |
| `origin_address.country` | `string` | |
| `origin_address.zip` | `string` | |
| `origin_address` | `Object` | |
| `shipping_zones[].name` | `string` | |
| `shipping_zones[].rate` | `number` | |
| `shipping_zones[].estimated_days` | `string` | |
| `shipping_zones[].countries` | `Array` | |
| `shipping_zones[]._id` | `ObjectId` | |
| `shipping_zones` | `Array` | |
| `package_sizes[].name` | `string` | |
| `package_sizes[].length` | `number` | |
| `package_sizes[].width` | `number` | |
| `package_sizes[].height` | `number` | |
| `package_sizes[].max_weight` | `number` | |
| `package_sizes[]._id` | `ObjectId` | |
| `package_sizes` | `Array` | |
| `createdAt` | `Date` | |
| `updatedAt` | `Date` | |




##### Collection: `products`
- **Live Document Count:** `6`
- **Indexes:** `_id`, `product_id` (UNIQUE), `shopId`, `status`, `shopId,createdAt`, `shopId,status,createdAt`

| Field Path | Inferred / Recorded Type | Notes & Semantic Purpose |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | |
| `product_id` | `string` | |
| `shopId` | `string` | |
| `productName` | `string` | |
| `description` | `string` | |
| `images` | `Array` | |
| `status` | `string` | |
| `attributes.brand` | `string` | |
| `attributes.electronicsCategory` | `string` | |
| `attributes.modelNumber` | `string` | |
| `attributes.warrantyType` | `string` | |
| `attributes.warrantyMonths` | `number` | |
| `attributes.powerSource` | `string` | |
| `attributes.connectivity` | `string` | |
| `attributes.replacementPolicy` | `string` | |
| `attributes.sellerType` | `string` | |
| `attributes.category` | `string` | |
| `attributes.sellerSubType` | `string` | |
| `attributes.subcategory` | `string` | |
| `attributes` | `Object` | |
| `createdAt` | `Date` | |
| `updatedAt` | `Date` | |
| `attributes.unit` | `string` | |
| `attributes.expiryManaged` | `boolean` | |
| `attributes.productType` | `string` | |
| `attributes.material` | `string` | |
| `attributes.color` | `string` | |
| `attributes.dimensions` | `string` | |
| `attributes.weight` | `number` | |
| `attributes.careInstructions` | `string` | |




##### Collection: `otp_codes`
- **Live Document Count:** `0`
- **Indexes:** `_id`, `identifier`, `purpose`, `expiresAt`

| Field Path | Inferred / Recorded Type | Notes & Semantic Purpose |
| :--- | :--- | :--- |
| *(Collection currently has 0 sampled documents)* | — | Schema defined in backend models |




##### Collection: `return_requests`
- **Live Document Count:** `2`
- **Indexes:** `_id`, `return_id` (UNIQUE), `seller_id`, `order_id`

| Field Path | Inferred / Recorded Type | Notes & Semantic Purpose |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | |
| `return_id` | `string` | |
| `seller_id` | `string` | |
| `order_id` | `string` | |
| `customer_name` | `string` | |
| `items[].product_id` | `string` | |
| `items[].product_name` | `string` | |
| `items[].quantity` | `number` | |
| `items[].price` | `number` | |
| `items` | `Array` | |
| `reason` | `string` | |
| `status` | `string` | |
| `refund_amount` | `number` | |
| `return_tracking_number` | `string` | |
| `return_carrier` | `string` | |
| `restocking_fee` | `number` | |
| `notes` | `string` | |
| `createdAt` | `Date` | |
| `updatedAt` | `Date` | |




##### Collection: `shops`
- **Live Document Count:** `6`
- **Indexes:** `_id`, `sellerId` (UNIQUE), `shopId` (UNIQUE), `status`

| Field Path | Inferred / Recorded Type | Notes & Semantic Purpose |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | |
| `sellerId` | `string` | |
| `__v` | `number` | |
| `businessEmail` | `string` | |
| `businessPhone` | `string` | |
| `categories` | `Array` | |
| `coverBannerImageUrl` | `string` | |
| `createdAt` | `Date` | |
| `customerSupportNumber` | `string | null` | |
| `establishedYear` | `number | null` | |
| `holidayMode` | `boolean` | |
| `locationType` | `string` | |
| `operatingHours.openingTime` | `string` | |
| `operatingHours.closingTime` | `string` | |
| `operatingHours.workingDays` | `string | Array` | |
| `operatingHours.holidayMode` | `boolean` | |
| `operatingHours` | `Object` | |
| `shopDescription` | `string | null` | |
| `shopId` | `string` | |
| `shopImages` | `Array` | |
| `shopLogoUrl` | `string` | |
| `spaceName` | `string` | |
| `spaceType` | `string` | |
| `status` | `string` | |
| `storeAddress` | `Object` | |
| `subcategories` | `Array` | |
| `updatedAt` | `Date` | |
| `ownerPhotoUrl` | `string` | |
| `storeAddress.country` | `string` | |
| `storeAddress.state` | `string` | |
| `storeAddress.city` | `string` | |
| `storeAddress.pincode` | `string` | |
| `storeAddress.fullAddress` | `string` | |




##### Collection: `offers`
- **Live Document Count:** `0`
- **Indexes:** `_id`, `offer_id` (UNIQUE), `shop_id`, `status`, `shop_id,status`

| Field Path | Inferred / Recorded Type | Notes & Semantic Purpose |
| :--- | :--- | :--- |
| *(Collection currently has 0 sampled documents)* | — | Schema defined in backend models |




##### Collection: `services`
- **Live Document Count:** `1`
- **Indexes:** `_id`, `shopId`, `category`, `subcategory`, `status`, `shopId,createdAt`, `shopId,category,subcategory`, `service_id` (UNIQUE)

| Field Path | Inferred / Recorded Type | Notes & Semantic Purpose |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | |
| `service_id` | `string` | |
| `shopId` | `string` | |
| `serviceName` | `string` | |
| `description` | `string` | |
| `category` | `string` | |
| `subcategory` | `string` | |
| `price` | `number` | |
| `location` | `string` | |
| `images` | `Array` | |
| `status` | `string` | |
| `attributes.homeServiceCategory` | `string` | |
| `attributes.serviceMode` | `string` | |
| `attributes.experienceYears` | `number` | |
| `attributes.responseTimeHours` | `number` | |
| `attributes.operatingDays` | `string` | |
| `attributes.operatingHours` | `string` | |
| `attributes` | `Object` | |
| `createdAt` | `Date` | |
| `updatedAt` | `Date` | |




##### Collection: `price_policies_management`
- **Live Document Count:** `1`
- **Indexes:** `_id`, `shopId`, `serviceId`, `status`, `shopId,serviceId` (UNIQUE)

| Field Path | Inferred / Recorded Type | Notes & Semantic Purpose |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | |
| `shopId` | `string` | |
| `serviceId` | `string` | |
| `pricing.currency` | `string` | |
| `pricing.listPrice` | `number` | |
| `pricing.salePrice` | `number` | |
| `pricing.taxRate` | `number` | |
| `pricing.advancePaymentPercent` | `number` | |
| `pricing.billingCycle` | `string` | |
| `pricing` | `Object` | |
| `policies.cancellationWindowHours` | `number` | |
| `policies.cancellationFeeType` | `string` | |
| `policies.cancellationFeeValue` | `number` | |
| `policies.rescheduleAllowed` | `boolean` | |
| `policies.rescheduleWindowHours` | `number` | |
| `policies.refundPolicyText` | `string` | |
| `policies.termsAndConditions` | `string` | |
| `policies` | `Object` | |
| `packages` | `Array` | |
| `status` | `string` | |
| `updatedBy` | `string` | |
| `createdAt` | `Date` | |
| `updatedAt` | `Date` | |




##### Auxiliary Database on Seller Cluster: `messages` *(Discontinued Residue)*
- Collections: `buyer_messages` (0 docs), `conversations` (0 docs), `notifications` (0 docs), `customer_inquiries` (0 docs).
- **Status:** All messaging has been consolidated into Buyer Mongo (`opentrade_buyer_db`). This database is currently empty residue.

---

#### 2.5 Buyer MongoDB Cluster (`openedtrade-buyer.pskkbtl.mongodb.net`)
*Database: `opentrade_buyer_db` — Authoritative customer chat messages, communication threads, notifications, ratings & reviews.*


##### Collection: `email_verification_otps`
- **Live Document Count:** `0`
- **Indexes:** `_id`, `email`, `purpose`, `expires_at`, `email,purpose,is_used`

| Field Path | Inferred / Recorded Type | Notes & Semantic Purpose |
| :--- | :--- | :--- |
| *(Collection currently has 0 sampled documents)* | — | Schema defined in backend models |




##### Collection: `buyer_messages`
- **Live Document Count:** `3`
- **Indexes:** `_id`, `conversationId,createdAt`, `receiverId,isRead,conversationId`, `createdAt`, `conversationId,senderId,clientMessageId` (UNIQUE), `conversationId`, `senderId`, `receiverId`, `isRead`

| Field Path | Inferred / Recorded Type | Notes & Semantic Purpose |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | |
| `conversationId` | `ObjectId` | |
| `senderId` | `string` | |
| `receiverId` | `string` | |
| `clientMessageId` | `string | null` | |
| `messageText` | `string` | |
| `messageType` | `string` | |
| `media` | `null | Object` | |
| `context.entityType` | `string` | |
| `context.entityId` | `string` | |
| `context.title` | `string` | |
| `context.subtitle` | `string` | |
| `context.imageUrl` | `string` | |
| `context.url` | `string` | |
| `context` | `Object` | |
| `deliveryStatus` | `string` | |
| `isRead` | `boolean` | |
| `createdAt` | `Date` | |
| `updatedAt` | `Date` | |
| `__v` | `number` | |
| `seenAt` | `Date` | |
| `media.url` | `string` | |
| `media.publicId` | `string` | |
| `media.mimeType` | `string` | |
| `media.size` | `number` | |
| `media.originalName` | `string` | |
| `media.resourceType` | `string` | |




##### Collection: `conversations`
- **Live Document Count:** `1`
- **Indexes:** `_id`, `participantsKey` (UNIQUE), `participants`, `lastMessageAt`, `lastMessageAt`

| Field Path | Inferred / Recorded Type | Notes & Semantic Purpose |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | |
| `participants` | `Array` | |
| `participantsKey` | `string` | |
| `participantProfiles` | `Object` | |
| `participantSettings.UR-427823-WI16M5.pinned` | `boolean` | |
| `participantSettings.UR-427823-WI16M5.muted` | `boolean` | |
| `participantSettings.UR-427823-WI16M5.archived` | `boolean` | |
| `participantSettings.UR-427823-WI16M5.lastReadAt` | `null` | |
| `participantSettings.UR-427823-WI16M5` | `Object` | |
| `participantSettings.UR-764232-4NVWAO.pinned` | `boolean` | |
| `participantSettings.UR-764232-4NVWAO.muted` | `boolean` | |
| `participantSettings.UR-764232-4NVWAO.archived` | `boolean` | |
| `participantSettings.UR-764232-4NVWAO.lastReadAt` | `Date` | |
| `participantSettings.UR-764232-4NVWAO` | `Object` | |
| `participantSettings` | `Object` | |
| `lastMessage` | `string` | |
| `lastMessageType` | `string` | |
| `lastMessageSenderId` | `string` | |
| `lastMessageAt` | `Date` | |
| `createdAt` | `Date` | |
| `updatedAt` | `Date` | |
| `__v` | `number` | |




##### Collection: `customer_inquiries`
- **Live Document Count:** `0`
- **Indexes:** `_id`, `sellerId,status,updatedAt`, `customerId,updatedAt`, `customerId`, `sellerId`, `shopId`, `status`, `priority`, `isReadBySeller`, `isReadByCustomer`, `lastMessageAt`

| Field Path | Inferred / Recorded Type | Notes & Semantic Purpose |
| :--- | :--- | :--- |
| *(Collection currently has 0 sampled documents)* | — | Schema defined in backend models |




##### Collection: `otp_verifications`
- **Live Document Count:** `0`
- **Indexes:** `_id`, `email`, `purpose`, `expiresAt`, `email,purpose,isVerified`

| Field Path | Inferred / Recorded Type | Notes & Semantic Purpose |
| :--- | :--- | :--- |
| *(Collection currently has 0 sampled documents)* | — | Schema defined in backend models |




##### Collection: `reviews_&_ratings`
- **Live Document Count:** `0`
- **Indexes:** `_id`, `shopId`, `targetType`, `targetId`, `buyerId`, `rating`, `status`, `review_id` (UNIQUE), `buyerId,targetType,targetId`, `targetType,targetId,status,createdAt`, `shopId,targetType,targetId,createdAt`

| Field Path | Inferred / Recorded Type | Notes & Semantic Purpose |
| :--- | :--- | :--- |
| *(Collection currently has 0 sampled documents)* | — | Schema defined in backend models |




##### Collection: `notifications`
- **Live Document Count:** `1`
- **Indexes:** `_id`, `recipientId,isRead,createdAt`, `recipientId,type,createdAt`, `recipientId`, `type`, `isRead`

| Field Path | Inferred / Recorded Type | Notes & Semantic Purpose |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | |
| `recipientId` | `string` | |
| `actorId` | `string` | |
| `type` | `string` | |
| `title` | `string` | |
| `body` | `string` | |
| `entityType` | `string` | |
| `entityId` | `string` | |
| `isRead` | `boolean` | |
| `metadata.conversationId` | `string` | |
| `metadata.messageId` | `string` | |
| `metadata` | `Object` | |
| `createdAt` | `Date` | |
| `updatedAt` | `Date` | |
| `__v` | `number` | |




---

#### 2.6 Workforce MongoDB Cluster (`opentrade-workforce.bweghe1.mongodb.net`)
*Database: `opentrade_workforce_db` — Authoritative delivery agent and service technician operational profiles.*


##### Collection: `service_executors`
- **Live Document Count:** `2`
- **Indexes:** `_id`

| Field Path | Inferred / Recorded Type | Notes & Semantic Purpose |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | |
| `city` | `string` | |
| `createdAt` | `Date` | |
| `email` | `string` | |
| `employeeId` | `string` | |
| `fullName` | `string` | |
| `operatorId` | `string` | |
| `passwordHash` | `string` | |
| `phone` | `string` | |
| `serviceCategories` | `Array` | |
| `status` | `string` | |
| `updatedAt` | `Date` | |




##### Collection: `delivery_agents`
- **Live Document Count:** `2`
- **Indexes:** `_id`

| Field Path | Inferred / Recorded Type | Notes & Semantic Purpose |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | |
| `agentId` | `string` | |
| `city` | `string` | |
| `createdAt` | `Date` | |
| `email` | `string` | |
| `employeeId` | `string` | |
| `fullName` | `string` | |
| `passwordHash` | `string` | |
| `phone` | `string` | |
| `status` | `string` | |
| `updatedAt` | `Date` | |
| `vehicleType` | `string` | |




---

#### 2.7 Admin MongoDB Cluster (`opentrade-admin.yo1uljq.mongodb.net`)
*Database: `opentrade_admin_db` — Administrative moderation, audit logs, and system configuration.*
- **Live Status:** 0 Collections currently initialized.
- **Code Models Defined (`server4/src/models`):**
  1. `adminAccount.model.ts` -> collection: `admin_accounts`
  2. `adminActivityLog.model.ts` -> collection: `admin_activity_logs`
  3. `adminNotification.model.ts` -> collection: `admin_notifications`
  4. `auditLog.model.ts` -> collections: `audit_logs`, `audit_login_logs`, `audit_password_change_logs`, `audit_status_change_logs`, `audit_role_change_logs`
  5. `featureFlag.model.ts` -> collection: `feature_flags`
  6. `securityLog.model.ts` -> collection: `security_logs`
  7. `systemLog.model.ts` -> collection: `system_logs`
  8. `Review.ts` -> collection: `Review` *(PascalCase mismatch)*
  9. `SellerShop.ts` -> collection: `SellerShop` *(PascalCase mismatch)*
  10. `Service.ts` -> collection: `Service` *(PascalCase mismatch)*

---

## 3. Deep Architectural Problem Analysis: Data Duplicity & Multi-Location Storage

A thorough analysis of both live databases and backend codebases identifies **9 critical systemic problems**:

```
                                   DATA CONFLICT MATRIX
                                   
      ┌─────────────────────────────────┬─────────────────────────────────┐
      │   CROSS-ENGINE DUAL STORAGE     │    SPLIT-BRAIN FRAGMENTATION    │
      ├─────────────────────────────────┼─────────────────────────────────┤
      │ • Products split Mongo <-> Neon │ • Workforce split across 3 DBs  │
      │ • Services split Mongo <-> Neon │ • Shop info split Mongo <-> Neon│
      │ • Cart items snapshotting       │ • Reviews disconnected          │
      ├─────────────────────────────────┼─────────────────────────────────┤
      │   ORPHANED REFERENCES & KEYS    │    CODEBASE / ORM MISMATCHES    │
      ├─────────────────────────────────┼─────────────────────────────────┤
      │ • No foreign key cross-DB checks│ • server4 missing Neon URL      │
      │ • Casing: product_id / productId│ • server4 PascalCase models     │
      │ • Zombie models in server2/4    │ • Residue 'messages' database   │
      └─────────────────────────────────┴─────────────────────────────────┘
```

### Problem 1: Products & Catalog Dual-Storage Hazard (Neon DB <-> MongoDB)
- **The Reality of How Products are Stored:**
  1. **Canonical Product Master:** Lives in **Seller Mongo** in collection `products` (`product_id`, `shopId`, `productName`, `description`, `images`, `attributes`).
  2. **Inventory & Pricing Master:** Lives in **Seller Mongo** in collection `price_inventory_management` (`productId`, `pricing.listPrice`, `pricing.salePrice`, `inventory.availableStock`, `inventory.reservedStock`).
  3. **Cart Dual Storage in Buyer Neon:** When a buyer adds a product to cart, **Buyer Neon** `buyer_cart` stores:
     - `item_id` (the `product_id`)
     - `title` (duplicate of `productName`)
     - `unit_price` (duplicate of `pricing.salePrice`)
     - `thumbnail` (duplicate of `images[0]`)
     - `currency`
  4. **Order Items Dual Storage in Buyer Neon:** When an order is placed, **Buyer Neon** `order_items` stores:
     - `product_id`
     - `title`
     - `price`
     - `total_price`
     - `thumbnail`
     - `currency`
  5. **Wishlist Storage in Buyer Mongo:** `server2/src/models/wishlist.model.ts` stores duplicate `productId`, `name`, `price`, and `image`.
  6. **Return Requests in Seller Mongo:** Stores duplicate `items[].product_id`, `items[].product_name`, and `items[].price`.
- **Why This Causes Critical Bugs:**
  - **Stale Cart Prices & Details:** If a seller updates a product's price from ₹999 to ₹1,499 in Seller Mongo, any buyer who already had the item in `buyer_cart` still has `unit_price = 999.00` in Buyer Neon. If the checkout endpoint does not re-fetch real-time price from Seller Mongo, products are sold at outdated prices!
  - **Dead Image Links:** If a seller replaces a product image or deletes a product, the thumbnail stored in `buyer_cart` and `order_items` points to dead/stale assets.
  - **No Constraint Checks:** If a product is deleted from Seller Mongo, Buyer Neon still has active carts and wishlists pointing to that `product_id` with zero referential warning.

---

### Problem 2: Triplication of Workforce Identity (Delivery Agents & Service Operators)
- **The Conflict:**
  - **Workforce Mongo (`opentrade_workforce_db`):** Has `delivery_agents` and `service_executors`. Stores operational data: `agentId` (e.g., `DA-2026-0001`), `employeeId`, `fullName`, `vehicleType`, `serviceCategories`, `city`, `passwordHash`.
  - **Delivery Neon (`red-mud-42106196`):** Has `delivery_agents` and `service_operators`. Stores relational credentials: `id`, `agent_id`, `name`, `email`, `phone`, `password_hash`, `status`.
  - **Buyer Neon (`broad-bar-60771048`):** `orders.assigned_delivery_agent_id` and `bookings.assigned_operator_id` store text strings (`VARCHAR(40)`) pointing to `agent_id` / `operator_id`.
- **The Hazard:**
  - There are two distinct tables named `delivery_agents` (one in Delivery Neon, one in Workforce Mongo). Updating an agent's phone, email, or password in Delivery Neon leaves Workforce Mongo out-of-sync unless synchronized via dual writes.
  - In `server2/prisma/schema.prisma`, models `DeliveryAgent` and `ServiceOperator` are still defined. If `npx prisma db push` runs, Prisma will re-create zombie workforce tables in Buyer Neon!

---

### Problem 3: Shop & Seller Entity Fragmentation
- **The Conflict:**
  - **Seller Neon:** `seller_users` (contains `user_id`, `seller_id`, `full_name`, `email`, `phone`, `password_hash`, `profile_photo_url`, `personal_address`, `social_media_links`), `seller_business_details` (contains `seller_id`, `business_detail` JSON).
  - **Seller Mongo:** `shops` (contains `sellerId`, `shopId`, `spaceName`, `spaceType`, `categories`, `storeAddress`, `operatingHours`, `ownerPhotoUrl`).
  - **Admin Server (`server4`):** Defines model `SellerShop.ts` pointing to collection `'SellerShop'` (PascalCase), creating a disconnected phantom schema.
- **The Hazard:**
  - The seller entity is split across two engines. A query to show a shop's storefront with seller name and avatar requires an HTTP call from Mongo to Postgres or vice versa.
  - Inconsistent fields: `ownerPhotoUrl` in Mongo `shops` vs `profile_photo_url` in Neon `seller_users`.

---

### Problem 4: Services & Bookings Disconnect
- **The Conflict:**
  - **Seller Mongo:** `services` (`service_id`, `shopId`, `serviceName`, `category`, `price`, `attributes`) + `price_policies_management` (`serviceId`, `pricing`, `policies`).
  - **Buyer Neon:** `bookings` (`booking_id`, `buyer_id`, `provider_id`, `service_id`, `booking_date`, `timeSlot`, `price`, `status`, `assigned_operator_id`).
  - **Admin Mongo / Code:** Defines model `Service.ts` with collection `'Service'` (PascalCase).
- **The Hazard:**
  - Like products, service pricing updates in Mongo do not propagate to pending bookings or carts.
  - When a booking is cancelled in Buyer Neon, cancellation fees defined in Seller Mongo's `price_policies_management` (`cancellationFeeValue`, `cancellationWindowHours`) cannot be enforced by Postgres constraints.

---

### Problem 5: Review & Feedback Schema Fragmentation
- **The Conflict:**
  - **Buyer Mongo:** Active collection `reviews_&_ratings` (stores feedback for products, services, and shops).
  - **Buyer Backend (`server2`):** `buyerReview.model.ts` targets a collection named `reviews`.
  - **Admin Backend (`server4`):** `Review.ts` targets collection `Review` (PascalCase).
  - **Admin Mongo:** 0 reviews visible because Admin points to `Review` instead of `reviews_&_ratings`.
- **The Hazard:**
  - Admin cannot moderate live customer reviews because the admin model queries an empty, mismatched collection name!

---

### Problem 6: Inconsistent Identifier Formats & Casing Conventions
| Domain / Concept | System A | System B | Impact |
| :--- | :--- | :--- | :--- |
| **Product ID** | Seller Mongo `products`: `product_id` (snake_case) | Seller Mongo `price_inventory_management`: `productId` (camelCase) | Requires translation in Mongoose queries; MongoDB `$lookup` fails without explicit field mapping |
| **Product ID in Neon** | Buyer Neon `order_items`: `product_id` (snake_case) | Buyer Neon `buyer_cart`: `item_id` (abstracted) | Code inconsistency across cart and order checkout |
| **Service ID** | Seller Mongo `services`: `service_id` (snake_case) | Seller Mongo `price_policies_management`: `serviceId` (camelCase) | Broken joins between service and pricing policy |
| **Delivery Agent ID** | Delivery Neon: `agent_id` (VARCHAR) | Workforce Mongo: `agentId` (camelCase) | Casing divergence between SQL and NoSQL |
| **Timestamp Storage** | Neon: Native `timestamptz` | Mongo: BSON `Date` vs ISO `String` in legacy scripts | String date comparisons produce lexicographical sorting errors |

---

### Problem 7: Admin Server (`server4`) Architectural Vacuum
- **Missing Database URL:** `server4/prisma/schema.prisma` line 7 specifies:
  ```prisma
  datasource db {
    provider = "postgresql"
    url      = env("ADMIN_NEON_DATABASE_URL")
  }
  ```
  In `server4/.env`, `ADMIN_NEON_DATABASE_URL` does NOT exist. Admin cannot run Prisma migrations or push schema.
- **Monolithic Schema Anti-Pattern:** `server4/prisma/schema.prisma` declares `BuyerUser`, `UserAddress`, `UserCart`, `Order`, `DeliveryAgent`, `ServiceOperator`, `SellerUser`, `SellerBusinessDetail` all in one file, attempting to manage tables that actually live across three different Neon databases!
- **PascalCase Mongoose Collections:**
  - `server4/src/models/SellerShop.ts` -> `collection: 'SellerShop'` (Actual Mongo: `shops`)
  - `server4/src/models/Service.ts` -> `collection: 'Service'` (Actual Mongo: `services`)
  - `server4/src/models/Review.ts` -> `collection: 'Review'` (Actual Mongo: `reviews_&_ratings`)
  Result: Admin server queries on shops, services, and reviews will ALWAYS return empty arrays.

---

### Problem 8: Redundant Auxiliary Database Residue (`messages` on Seller Mongo)
- The Seller MongoDB cluster still contains a database named `messages` containing four collections: `buyer_messages`, `conversations`, `notifications`, `customer_inquiries`.
- All four collections currently have 0 documents.
- The authoritative messaging database is `opentrade_buyer_db` on the Buyer Mongo cluster.
- Keeping an empty duplicate database on the Seller cluster introduces the risk of code misconfiguration and accidental split-brain writing.

---

### Problem 9: Zero Cross-Database Referential Integrity (No FKs Across Engines)
- There is no native mechanism for PostgreSQL to enforce foreign key constraints on MongoDB, nor for one Neon database to enforce constraints on another Neon database:
  - `order_items.product_id` has NO guarantee that the product exists in MongoDB `products`.
  - `orders.seller_id` (in Buyer Neon) has NO foreign key to `seller_users.user_id` (in Seller Neon).
  - `orders.assigned_delivery_agent_id` (in Buyer Neon) has NO foreign key to `delivery_agents.agent_id` (in Delivery Neon).
  - `shops.sellerId` (in Seller Mongo) has NO foreign key to `seller_users.user_id` (in Seller Neon).
- When records are deleted or archived in one database, orphaned foreign keys persist indefinitely across the platform.

---

## 4. Single Source of Truth (SSOT) Master Storage Matrix

To eliminate confusion and resolve data duplicity, the platform must enforce strict Single Source of Truth (SSOT) boundaries:

| Data Domain / Entity | Canonical Master Storage (SSOT) | Permitted Read-Only Snapshots | Prohibited Duplications |
| :--- | :--- | :--- | :--- |
| **Product Specifications** | **Seller Mongo:** `products` | None (Fetch via API) | Do NOT store brand, material, description in Buyer DB or Admin DB |
| **Product Inventory & Pricing** | **Seller Mongo:** `price_inventory_management` | Order creation snapshot in `order_items` (point-in-time only) | Do NOT store current price/stock in Buyer Cart or Wishlist |
| **Active Cart Items** | **Buyer Neon:** `buyer_cart` | `item_id`, `quantity` ONLY | **REMOVE** `title`, `unit_price`, `thumbnail` from `buyer_cart` table. Fetch dynamically upon cart display |
| **Order Ledger (Historical)** | **Buyer Neon:** `orders`, `order_items` | Frozen snapshot of price, title, image at moment of purchase | None (Historical invoice immutability requires snapshotting) |
| **Seller Identity & KYC** | **Seller Neon:** `seller_users`, `seller_business_details` | None | Do NOT duplicate avatar or legal name into MongoDB `shops` |
| **Storefront Customization**| **Seller Mongo:** `shops` | None (Link via `sellerId`) | Do NOT create `SellerShop` in Admin Mongo |
| **Workforce Credentials** | **Delivery Neon:** `delivery_agents`, `service_operators` | None | Do NOT re-create `delivery_agents` in Buyer Neon |
| **Workforce Live Telemetry**| **Workforce Mongo:** `delivery_agents`, `service_executors` | None (Link via `agentId`) | Remove password hashes from Workforce Mongo (Neon is auth SSOT) |
| **Customer Messaging** | **Buyer Mongo:** `opentrade_buyer_db` | None (Shared cluster) | Drop `messages` DB on Seller cluster completely |
| **Ratings & Reviews** | **Buyer Mongo:** `reviews_&_ratings` | None | Point Admin Server directly to `reviews_&_ratings` |

---

## 5. Concrete Action Plan & Remediation Roadmap

```mermaid
graph TD
    A[Phase 1: Code & ORM Alignment] --> B[Phase 2: Cart & Catalog Dynamic Hydration]
    B --> C[Phase 3: Database Cleanup & Consolidation]
    C --> D[Phase 4: Transactional Cross-Service Sagas]
```

### Phase 1: Code & ORM Alignment (Immediate)
1. **Fix Admin Server (`server4`):**
   - Correct collection names in `server4/src/models`:
     - Change `collection: 'SellerShop'` to `collection: 'shops'`.
     - Change `collection: 'Service'` to `collection: 'services'`.
     - Change `collection: 'Review'` to `collection: 'reviews_&_ratings'`.
   - Remove or deprecate `server4/prisma/schema.prisma`, or split it into separate Prisma clients pointing to `BUYER_NEON_DATABASE_URL`, `SELLER_NEON_DATABASE_URL`, and `DELIVERY_NEON_DATABASE_URL`.
2. **Clean Buyer Server (`server2/prisma/schema.prisma`):**
   - Remove the dropped `DeliveryAgent` and `ServiceOperator` models from `server2/prisma/schema.prisma` so `prisma db push` cannot accidentally re-create duplicate tables in Buyer Neon.

### Phase 2: Dynamic Cart Hydration (Eliminate Product Price Duplicity)
1. In `server2` (Buyer Backend), modify the Cart API:
   - When a user views their cart (`GET /api/cart`), retrieve `item_id` and `quantity` from `buyer_cart`.
   - Fetch the current title, image, sale price, and available stock dynamically from Seller Backend (`server1`) via internal service call (`GET /api/internal/products/:id`).
   - Eliminate reliance on stale `title` and `unit_price` columns in `buyer_cart`.
2. At checkout (`POST /api/orders`):
   - Atomically validate current price and reserve stock on Seller Backend before writing to `orders` and `order_items` in Buyer Neon.

### Phase 3: Database Cleanup & Consolidation
1. **Drop Residue `messages` DB on Seller Cluster:**
   - Run a migration script to permanently drop the empty `messages` database from `opentrade-seller.8whrh0v.mongodb.net`.
   - Ensure `COMMUNICATION_MONGO_DATABASE_URL` in `server1/.env` points exclusively to `opentrade_buyer_db`.
2. **Standardize Naming & Casing:**
   - In Seller Mongo, ensure virtual or explicit aliases exist for `product_id` <-> `productId` and `service_id` <-> `serviceId` across `products`, `price_inventory_management`, and `price_policies_management`.

### Phase 4: Event-Driven Cross-Database Sync
- Implement an event outbox pattern or lightweight webhooks for cross-engine consistency:
  - When an order is created in Buyer Neon, emit an internal event `OrderCreated` -> Seller Service automatically generates `shipments` in Seller Mongo.
  - When an order status changes in Seller Mongo (`shipped`, `delivered`), emit `ShipmentUpdated` -> Buyer Service updates `orders.status` in Buyer Neon.
  - Guarantees eventual consistency without tight runtime coupling.

---

## 6. Verification & Health Checklist

| Checklist Item | Current Status | Target Verification |
| :--- | :--- | :--- |
| **All 7 DB Connections Accessible** | Verified (All 3 Neon DBs + 4 Mongo clusters scanned) | Keep verified |
| **Products SSOT Enforced** | Identified (Stored in Mongo; cached in Neon Cart & Orders) | Transition Cart to dynamic hydration |
| **Workforce Triplication Resolved** | Identified (Exists in Delivery Neon, Workforce Mongo; referenced in Buyer Neon) | Standardize on `agent_id` |
| **Server4 Model Names Fixed** | Identified (`SellerShop`, `Service`, `Review` mismatched) | Update collection strings in server4 |
| **Server2 Prisma Cleaned** | Identified (Phantom workforce models in schema.prisma) | Remove models from schema |
| **Redundant Messages DB Dropped** | Identified (Empty database in Seller Mongo) | Drop collection residue |

---
*End of Datafield Dictionary & Architectural Audit Report.*
