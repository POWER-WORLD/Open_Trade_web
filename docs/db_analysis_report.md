# Global Database Architecture & User Data Volume Analysis Report

This report analyzes how user data (specifically for a single **Seller User**) is distributed, structured, and stored across the relational database (**Neon PostgreSQL**) and the document database (**MongoDB Atlas**) in the openedtrade platform. It evaluates the data storage volumes, structural design correctness, and reviews the architecture against industry-standard best practices.

---

## 1. Storage Volume Analysis for a Single User

During seller registration, profile creation, and financial onboarding, data is written to **Neon PostgreSQL** and **MongoDB**. The detailed size estimation below breaks down how much data is sent for a single user record:

### A. Neon PostgreSQL (`neondb` Database)
PostgreSQL handles transactional, security-critical, and structured relational data. The active runtime uses three tables in the `public` schema for user accounts:

#### 1. Table: `public.seller_users` (Core profile and credentials)
* **Columns and Data Lengths:**
  * `user_id` (VARCHAR(32), Primary Key): UUID/Identifier (e.g., `UR-123456-ABCDEF`) — **16–20 bytes**
  * `seller_id` (VARCHAR(32), Indexed): Unique business prefix (e.g., `USR-123456-ABCDEF`) — **17–21 bytes**
  * `full_name` (VARCHAR(180)): User's name — **~15–100 bytes**
  * `email` (VARCHAR(180), Unique, Indexed): Email address — **~20–60 bytes**
  * `phone` (VARCHAR(30), Unique, Indexed): Phone number — **~12–20 bytes**
  * `password_hash` (TEXT): Bcrypt hash — **60 bytes**
  * `email_verified` / `phone_verified` (BOOLEAN): Flags — **2 bytes**
  * `profile_photo_url` (TEXT): CDN Link — **~50–200 bytes** (or `NULL` / 0 bytes)
  * `date_of_birth` (DATE) — **4 bytes**
  * `gender` (VARCHAR(40)) — **~6–10 bytes**
  * `nationality` (VARCHAR(80)) — **~10–30 bytes**
  * `alternate_contact_number` (VARCHAR(30)) — **~12–20 bytes**
  * `short_bio` (TEXT): Brief bio description — **~0–1,000 bytes**
  * `social_media_links` (JSONB): JSON Array of up to 5 links (e.g., `[{"name": "Twitter", "url": "..."}]`) — **~100–500 bytes**
  * `personal_address` (JSONB): JSON Object representing home address — **~100–400 bytes**
  * `created_at` / `updated_at` (TIMESTAMPTZ) — **16 bytes**
* **Estimated size per user row:** **0.5 KB to 3 KB** (average: **1.2 KB**).

#### 2. Table: `public.seller_payment_methods` (Onboarding Bank/UPI/PayPal)
* **Columns and Data Lengths:**
  * `seller_id` (VARCHAR(32), Primary Key): FK to user — **17–21 bytes**
  * `bank1_*` / `bank2_*` (VARCHAR fields for Holder, Bank, Account, IFSC, Branch, Type) — **~200–500 bytes**
  * `upi_id_holder_name` / `upi_id` / `upi_qr_code_image` — **~100–300 bytes**
  * `paypal_account_holder_name` / `paypal_id` — **~50–150 bytes**
  * `created_at` / `updated_at` (TIMESTAMPTZ) — **16 bytes**
* **Estimated size per user row:** **0.3 KB to 1.5 KB** (average: **0.8 KB**).

#### 3. Table: `public.seller_business_details` (Legal business metadata)
* **Columns and Data Lengths:**
  * `seller_id` (VARCHAR(32), Primary Key) — **17–21 bytes**
  * `business_detail` (JSONB): Stores business legal name, tax registration number, dynamic registration details, and office addresses — **~200–2,000 bytes**
  * `created_at` / `updated_at` (TIMESTAMPTZ) — **16 bytes**
* **Estimated size per user row:** **0.3 KB to 2.5 KB** (average: **1.0 KB**).

> **PostgreSQL Total per User:** **1.1 KB to 7 KB** (excluding financial ledger records like transactions or payout logs, which accumulate over time).

---

### B. MongoDB Atlas (`opentrade_seller_db` Database)
MongoDB stores document-oriented data containing shop profiles, configurations, logs, and sessions:

#### 1. Collection: `sellershops` (Shop setup metadata)
* **Fields and Data Lengths:**
  * `_id` (ObjectID) — **12 bytes**
  * `sellerId` / `shopId` (String, unique, indexed) — **~34 bytes**
  * `spaceName` / `spaceType` (String) — **~30–120 bytes**
  * `categories` / `subcategories` (Array of Strings) — **~50–200 bytes**
  * `shopLogoUrl` / `coverBannerImageUrl` (String URLs) — **~100–400 bytes**
  * `shopImages` (Array of String URLs) — **~200–1,000 bytes**
  * `shopDescription` (String) — **~100–1,500 bytes**
  * `establishedYear` (Number) — **8 bytes**
  * `businessEmail` / `businessPhone` / `customerSupportNumber` (String) — **~50–120 bytes**
  * `locationType` (String: `online_only`, `physical_store`, or `both`) — **15 bytes**
  * `storeAddress` (Object) — **~100–500 bytes**
  * `operatingHours` (Object) — **~200–600 bytes**
  * `holidayMode` (Boolean) / `status` (String) — **11 bytes**
  * `createdAt` / `updatedAt` (Date) — **16 bytes**
* **Estimated size per shop document:** **1.0 KB to 5.0 KB** (average: **2.2 KB**).

#### 2. Log and Ephemeral Collections (Accrued per session/activity)
* `sellersessions` (Active token mappings, automatically pruned via TTL indexes) — **~0.3 KB**
* `selleractivitylogs` / `sellersecuritylogs` (Audit trails) — **~0.4 KB per event**

> **MongoDB Total per User:** **1.0 KB to 5.5 KB** initial footprint.

---

### Summary of Initial Footprint per User
* **Relational Store (PostgreSQL):** ~3.0 KB (Average)
* **Document Store (MongoDB):** ~2.2 KB (Average)
* **Combined Total Database Payload:** **~5.2 KB** per onboarded Seller. This footprint is lightweight and highly optimized for quick network transmission and low memory storage.

---

## 2. Table, Database, and Collection Mapping

Below is the definitive map of where a single user's onboarding and profile data is stored across the ecosystem.

```
+----------------------------------------------------------------------------------------------------+
|                                      POSTGRESQL (Neon Database)                                    |
|                                       [neondb] DB / public Schema                                  |
+------------------------------------+-----------------------------------+---------------------------+
| Table Name                         | Core Data Items Stored            | Primary Identifier / Key  |
+------------------------------------+-----------------------------------+---------------------------+
| public.seller_users                | Name, email, phone, password_hash,| user_id (VARCHAR(32))     |
|                                    | contact, bio, address (JSONB)     |                           |
+------------------------------------+-----------------------------------+---------------------------+
| public.seller_payment_methods      | Bank details (1 & 2), UPI IDs,    | seller_id (VARCHAR(32))   |
|                                    | PayPal IDs, QR codes              |                           |
+------------------------------------+-----------------------------------+---------------------------+
| public.seller_business_details     | Legal registration details (JSONB)| seller_id (VARCHAR(32))   |
+------------------------------------+-----------------------------------+---------------------------+
| public.seller_transactions         | Ledger logs, order/booking credits| transaction_id (VARCHAR)  |
+------------------------------------+-----------------------------------+---------------------------+
| public.seller_payout_requests      | Withdrawal requests, admin notes  | payout_id (VARCHAR)       |
+------------------------------------+-----------------------------------+---------------------------+

                                                     │
                                                     ▼
                                     REST API / Sync Event Pipeline
                                                     │
                                                     ▼

+----------------------------------------------------------------------------------------------------+
|                                     MONGODB ATLAS (Document Store)                                 |
|                                     [opentrade_seller_db] Database                                 |
+------------------------------------+-----------------------------------+---------------------------+
| Collection Name                    | Core Data Items Stored            | Primary Identifier / Key  |
+------------------------------------+-----------------------------------+---------------------------+
| sellershops                        | Storefront taxonomy, catalog tags,| sellerId (String, unique) |
| (Mongoose model: 'SellerShop')     | logo, banners, operating hours    |                           |
+------------------------------------+-----------------------------------+---------------------------+
| sellersessions                     | Active user session, expiry date  | _id (ObjectId)            |
+------------------------------------+-----------------------------------+---------------------------+
| selleractivitylogs                 | Developer/User interface audits   | _id (ObjectId)            |
+------------------------------------+-----------------------------------+---------------------------+
| sellersecuritylogs                 | Password changes, failed logins   | _id (ObjectId)            |
+------------------------------------+-----------------------------------+---------------------------+
```

---

## 3. Code vs. Documentation Design Audit

During our analysis of the database structure, we discovered three critical architecture mismatches between what is written in the design documentation and what is actually running in the backend code:

### 🚨 Mismatch 1: Unused Schemas & Dead-Weight Tables (PostgreSQL)
In `initSchema.js`, the initialization script creates three PostgreSQL schemas:
1. `identity`
2. `account`
3. `catalog`

It then initializes tables inside these schemas (such as `identity.users`, `account.seller_profiles`, `account.business_details`, and `catalog.services`).
* **The Mismatch:** The active runtime repository files (`identityRepository.js` and `accountRepository.js`) **never query these schemas**.
* **The Reality:** The actual queries read and write exclusively to tables in the global/public schema: `public.seller_users`, `public.seller_payment_methods`, and `public.seller_business_details`.
* **Impact:** The `identity`, `account`, and `catalog` schemas are dead weight in the production database. They take up metadata space, confuse developers, and create schema drift.

### 🚨 Mismatch 2: Normalized Specs vs. Simplified JSONB Runtime (PostgreSQL)
The design file `postgres-schema.md` documents a highly normalized database schema structure:
* Separate tables for `seller_addresses`, `seller_payment_accounts`, and roles/permissions join tables (`seller_user_roles`, `seller_roles`).
* **The Reality:** The runtime codebase bypasses these tables entirely.
  * In the codebase, user address data is stored as a JSONB field (`personal_address`) directly inside `seller_users`.
  * Banking/payment data is stored in a flattened table `seller_payment_methods` directly mapping static fields (`bank1_*`, `bank2_*`, etc.) instead of a generic dynamic payment account table.
  * Roles and permissions tables are missing or not utilized in runtime queries.

### 🚨 Mismatch 3: MongoDB Collection Naming Drift
The MongoDB documentation (`collection-map.md`) claims that all collections use strict `snake_case_plural` naming conventions and that the storefront collection name is `shops`.
* **The Reality:** While the models under `server1/src/models/mongo/` explicitly define their collection names (e.g., `collection: 'product_variants'`), `SellerShopEntity.js` defines the `'SellerShop'` model **without overriding the collection option**.
* **Impact:** Mongoose auto-pluralizes this model name, generating the collection `sellershops` instead of the expected `shops` (or `seller_shops`). This represents a naming discrepancy between documentation and actual implementation.

---

## 4. Evaluation of Developer Maturity

### A. What is Done Like an Experienced Developer (Pros):
1. **Hybrid Database Approach:** Using PostgreSQL for highly structural, transactional records (authentication, banking, legal IDs) and MongoDB for elastic catalog schema structures (storefront details, operating hours, categories) is a textbook industry standard for scaling web systems.
2. **Domain Decoupling:** Enforcing the "Database-per-Service" pattern prevents coupling. The databases are accessed exclusively by their primary services, and syncing is handled asynchronously via Event Senders (e.g., `dispatchSyncEvent('ShopUpdated', shopId)`).
3. **Soft-Delete Lifecycle Management:** Relational fields (`is_deleted`, `deleted_at`, `deleted_by`) prevent data loss and allow for recovery.
4. **Data Sanitization & Normalization Utilities:** Methods such as `toUniqueStringArray` and `normalizePersonalSocialMediaLinks` prevent unstructured data leaks into database columns.
5. **NoSQL TTL Indexing:** Session entries (`sellersessions` and `sellernotifications`) utilize MongoDB TTL indexes to auto-purge stale data, which reduces active storage size.

### B. What Needs Improvement (Cons / Bad Practices):
1. **Allowing Code-to-Schema Drift:** Letting schema initialization scripts (`initSchema.js`) fall out of sync with actual Repository modules (`accountRepository.js`) is an anti-pattern. Maintaining active schemas that are never queried increases maintenance overhead.
2. **Weak Constraints in JSONB:** Storing addresses and business details inside JSONB blocks is faster to build but risks data corruption if schema validation is not strictly applied in application logic (e.g., if a developer inserts a malformed JSON object that causes runtime failures during deserialization).
3. **Lack of Functional Indexes on JSONB:** Searching or querying sellers by location or specific business parameters will perform full-table scans. Functional indexes (e.g., `CREATE INDEX ON seller_users ((personal_address->>'city'))`) are missing.
4. **Inconsistent Collection Naming:** Not explicitly specifying the collection name on all Mongoose schemas causes Mongoose to construct unexpected collection names (like `sellershops`), which degrades documentation clarity.

---

## 5. Architectural Recommendations

To elevate this codebase to a senior, production-grade standard, the following adjustments should be made:

1. **Clean up `initSchema.js`:** Delete the unused `identity`, `account`, and `catalog` schemas and their tables if they are no longer part of the current active microservice plan. If the application is moving towards a modular monolith, migrate active repository code to target these schemas rather than the `public` tables.
2. **Enforce MongoDB Collection Names Explicitly:** Update the `SellerShopEntity.js` schema options to define the collection name explicitly:
   ```javascript
   const sellerShopSchema = new mongoose.Schema(
     { ... },
     {
       timestamps: true,
       collection: 'seller_shops' // Explicit, clear naming matching the standard
     }
   );
   ```
3. **Add JSONB Indexes in PostgreSQL:** Since profile addresses and business details are queried dynamically, create GIN indexes to support indexed lookups:
   ```sql
   CREATE INDEX IF NOT EXISTS idx_seller_users_personal_address ON seller_users USING gin (personal_address);
   CREATE INDEX IF NOT EXISTS idx_seller_business_details_json ON seller_business_details USING gin (business_detail);
   ```
4. **Synchronize Database Documentation:** Align `postgres-schema.md` and `collection-map.md` with the simplified JSONB schema design to prevent developer onboarding confusion.
