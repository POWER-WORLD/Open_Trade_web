# Database Schemas / Columns

This file documents the **current backend database structures** from code analysis.

## PostgreSQL (Bootstrap Schema)

Source: `sserver/src/database/initSchema.js` (called from `sserver/src/server.js`)

### Schemas created
- `identity`
- `account`
- `catalog`

### Global enum types
- `status_enum`: `active`, `inactive`, `suspended`, `archived`, `draft`
- `space_type_enum`: `individual`, `company`, `agency`, `hybrid_seller`
- `location_type_enum`: `online_only`, `physical_store`, `both`, `in_shop`, `at_customer`, `remote`
- `token_type_enum`: `access`, `refresh`, `email_verification`, `phone_verification`
- `verification_channel_enum`: `email`, `phone`
- `verification_purpose_enum`: `registration`, `login`, `profile_update`, `password_reset`
- `discount_type_enum`: `none`, `percentage`, `flat`
- `document_type_enum`: `business_license`, `tax_registration`, `identity_proof`, `address_proof`, `other`

## 1) Identity module tables

### `identity.users`
- `id` (BIGSERIAL, PK)
- `email` (VARCHAR(180), UNIQUE, NOT NULL)
- `phone` (VARCHAR(30), UNIQUE)
- `password_hash` (TEXT, NOT NULL)
- `status` (`status_enum`, default `active`)
- `email_verified_at` (TIMESTAMPTZ)
- `phone_verified_at` (TIMESTAMPTZ)
- `last_login_at` (TIMESTAMPTZ)
- `created_at` (TIMESTAMPTZ, default `NOW()`)
- `updated_at` (TIMESTAMPTZ, default `NOW()`)

### `identity.roles`
- `id` (BIGSERIAL, PK)
- `name` (VARCHAR(80), UNIQUE, NOT NULL)
- `status` (`status_enum`, default `active`)
- `created_at` (TIMESTAMPTZ, default `NOW()`)
- `updated_at` (TIMESTAMPTZ, default `NOW()`)

### `identity.user_roles`
- `id` (BIGSERIAL, PK)
- `user_id` (BIGINT, FK -> `identity.users.id`, ON DELETE CASCADE)
- `role_id` (BIGINT, FK -> `identity.roles.id`, ON DELETE CASCADE)
- `created_at` (TIMESTAMPTZ, default `NOW()`)
- `updated_at` (TIMESTAMPTZ, default `NOW()`)
- Unique: `(user_id, role_id)`

### `identity.auth_tokens`
- `id` (BIGSERIAL, PK)
- `user_id` (BIGINT, FK -> `identity.users.id`, ON DELETE CASCADE)
- `token_hash` (TEXT, NOT NULL)
- `token_type` (`token_type_enum`, NOT NULL)
- `expires_at` (TIMESTAMPTZ, NOT NULL)
- `revoked_at` (TIMESTAMPTZ)
- `status` (`status_enum`, default `active`)
- `created_at` (TIMESTAMPTZ, default `NOW()`)
- `updated_at` (TIMESTAMPTZ, default `NOW()`)

### `identity.password_resets`
- `id` (BIGSERIAL, PK)
- `user_id` (BIGINT, FK -> `identity.users.id`, ON DELETE CASCADE)
- `reset_token_hash` (TEXT, UNIQUE, NOT NULL)
- `expires_at` (TIMESTAMPTZ, NOT NULL)
- `used_at` (TIMESTAMPTZ)
- `status` (`status_enum`, default `active`)
- `created_at` (TIMESTAMPTZ, default `NOW()`)
- `updated_at` (TIMESTAMPTZ, default `NOW()`)

### `identity.verification_codes`
- `id` (BIGSERIAL, PK)
- `user_id` (BIGINT, FK -> `identity.users.id`, ON DELETE CASCADE)
- `channel` (`verification_channel_enum`, NOT NULL)
- `purpose` (`verification_purpose_enum`, NOT NULL)
- `code_hash` (TEXT, NOT NULL)
- `expires_at` (TIMESTAMPTZ, NOT NULL)
- `consumed_at` (TIMESTAMPTZ)
- `status` (`status_enum`, default `active`)
- `created_at` (TIMESTAMPTZ, default `NOW()`)
- `updated_at` (TIMESTAMPTZ, default `NOW()`)

## 2) Account module tables

### `account.seller_profiles`
- `id` (BIGSERIAL, PK)
- `user_id` (BIGINT, UNIQUE, FK -> `identity.users.id`, ON DELETE CASCADE)
- `full_name` (VARCHAR(120), NOT NULL)
- `profile_photo_url` (TEXT)
- `date_of_birth` (DATE)
- `gender` (VARCHAR(40))
- `nationality` (VARCHAR(80))
- `alternate_contact_number` (VARCHAR(30))
- `short_bio` (TEXT)
- `status` (`status_enum`, default `active`)
- `created_at` (TIMESTAMPTZ, default `NOW()`)
- `updated_at` (TIMESTAMPTZ, default `NOW()`)

### `account.profile_social_links`
- `id` (BIGSERIAL, PK)
- `profile_id` (BIGINT, FK -> `account.seller_profiles.id`, ON DELETE CASCADE)
- `platform` (VARCHAR(60), NOT NULL)
- `profile_url` (TEXT, NOT NULL)
- `status` (`status_enum`, default `active`)
- `created_at` (TIMESTAMPTZ, default `NOW()`)
- `updated_at` (TIMESTAMPTZ, default `NOW()`)

### `account.seller_shops`
- `id` (BIGSERIAL, PK)
- `user_id` (BIGINT, UNIQUE, FK -> `identity.users.id`, ON DELETE CASCADE)
- `space_name` (VARCHAR(160), NOT NULL)
- `space_type` (`space_type_enum`, NOT NULL)
- `shop_logo_url` (TEXT)
- `cover_banner_image_url` (TEXT)
- `shop_description` (TEXT)
- `established_year` (INT)
- `business_email` (VARCHAR(180))
- `business_phone` (VARCHAR(30))
- `customer_support_number` (VARCHAR(30))
- `location_type` (`location_type_enum`, default `online_only`)
- `holiday_mode` (BOOLEAN, default `FALSE`)
- `status` (`status_enum`, default `active`)
- `created_at` (TIMESTAMPTZ, default `NOW()`)
- `updated_at` (TIMESTAMPTZ, default `NOW()`)

### `account.shop_addresses`
- `id` (BIGSERIAL, PK)
- `shop_id` (BIGINT, UNIQUE, FK -> `account.seller_shops.id`, ON DELETE CASCADE)
- `country_code` (VARCHAR(2))
- `state_name` (VARCHAR(120))
- `city_name` (VARCHAR(120))
- `postal_code` (VARCHAR(20))
- `address_line_1` (VARCHAR(255))
- `address_line_2` (VARCHAR(255))
- `status` (`status_enum`, default `active`)
- `created_at` (TIMESTAMPTZ, default `NOW()`)
- `updated_at` (TIMESTAMPTZ, default `NOW()`)

### `account.business_details`
- `id` (BIGSERIAL, PK)
- `user_id` (BIGINT, UNIQUE, FK -> `identity.users.id`, ON DELETE CASCADE)
- `legal_full_name` (VARCHAR(180))
- `business_legal_name` (VARCHAR(180))
- `tax_registration_number` (VARCHAR(80))
- `business_registration_number` (VARCHAR(80))
- `country_code` (VARCHAR(2))
- `residential_address_line` (VARCHAR(255))
- `business_address_line` (VARCHAR(255))
- `registered_office_address_line` (VARCHAR(255))
- `dynamic_metadata` (JSONB, default `{}`)
- `status` (`status_enum`, default `active`)
- `created_at` (TIMESTAMPTZ, default `NOW()`)
- `updated_at` (TIMESTAMPTZ, default `NOW()`)
- Check: `jsonb_typeof(dynamic_metadata) = 'object'`

### `account.bank_accounts`
- `id` (BIGSERIAL, PK)
- `user_id` (BIGINT, FK -> `identity.users.id`, ON DELETE CASCADE)
- `account_holder_name` (VARCHAR(140), NOT NULL)
- `bank_name` (VARCHAR(140), NOT NULL)
- `account_number` (VARCHAR(64), NOT NULL)
- `ifsc_code` (VARCHAR(20))
- `branch_name` (VARCHAR(140))
- `account_type` (VARCHAR(40))
- `is_primary` (BOOLEAN, default `FALSE`)
- `status` (`status_enum`, default `active`)
- `created_at` (TIMESTAMPTZ, default `NOW()`)
- `updated_at` (TIMESTAMPTZ, default `NOW()`)

### `account.business_documents`
- `id` (BIGSERIAL, PK)
- `user_id` (BIGINT, FK -> `identity.users.id`, ON DELETE CASCADE)
- `document_type` (`document_type_enum`, NOT NULL)
- `document_number` (VARCHAR(120))
- `document_url` (TEXT, NOT NULL)
- `issued_at` (DATE)
- `expires_at` (DATE)
- `status` (`status_enum`, default `draft`)
- `verified_at` (TIMESTAMPTZ)
- `created_at` (TIMESTAMPTZ, default `NOW()`)
- `updated_at` (TIMESTAMPTZ, default `NOW()`)

## 3) Catalog module tables

### `catalog.service_categories`
- `id` (BIGSERIAL, PK)
- `user_id` (BIGINT, FK -> `identity.users.id`, ON DELETE CASCADE)
- `parent_category_id` (BIGINT, FK -> `catalog.service_categories.id`, ON DELETE SET NULL)
- `name` (VARCHAR(140), NOT NULL)
- `status` (`status_enum`, default `active`)
- `created_at` (TIMESTAMPTZ, default `NOW()`)
- `updated_at` (TIMESTAMPTZ, default `NOW()`)
- Unique: `(user_id, name)`

### `catalog.services`
- `id` (BIGSERIAL, PK)
- `user_id` (BIGINT, FK -> `identity.users.id`, ON DELETE CASCADE)
- `category_id` (BIGINT, FK -> `catalog.service_categories.id`, ON DELETE SET NULL)
- `name` (VARCHAR(180), NOT NULL)
- `description` (TEXT)
- `base_price` (NUMERIC(12,2), default `0`)
- `duration_minutes` (INT, NOT NULL)
- `location_type` (`location_type_enum`, default `in_shop`)
- `status` (`status_enum`, default `active`)
- `dynamic_metadata` (JSONB, default `{}`)
- `created_at` (TIMESTAMPTZ, default `NOW()`)
- `updated_at` (TIMESTAMPTZ, default `NOW()`)
- Check: `jsonb_typeof(dynamic_metadata) = 'object'`

### `catalog.pricing_plans`
- `id` (BIGSERIAL, PK)
- `service_id` (BIGINT, FK -> `catalog.services.id`, ON DELETE CASCADE)
- `plan_name` (VARCHAR(120), NOT NULL)
- `base_price` (NUMERIC(12,2), default `0`)
- `discount_type` (`discount_type_enum`, default `none`)
- `discount_value` (NUMERIC(12,2), default `0`)
- `tax_rate` (NUMERIC(6,2), default `0`)
- `status` (`status_enum`, default `active`)
- `created_at` (TIMESTAMPTZ, default `NOW()`)
- `updated_at` (TIMESTAMPTZ, default `NOW()`)
- Unique: `(service_id, plan_name)`

### `catalog.packages`
- `id` (BIGSERIAL, PK)
- `user_id` (BIGINT, FK -> `identity.users.id`, ON DELETE CASCADE)
- `name` (VARCHAR(180), NOT NULL)
- `description` (TEXT)
- `validity_days` (INT)
- `status` (`status_enum`, default `active`)
- `created_at` (TIMESTAMPTZ, default `NOW()`)
- `updated_at` (TIMESTAMPTZ, default `NOW()`)

### `catalog.package_services`
- `id` (BIGSERIAL, PK)
- `package_id` (BIGINT, FK -> `catalog.packages.id`, ON DELETE CASCADE)
- `service_id` (BIGINT, FK -> `catalog.services.id`, ON DELETE CASCADE)
- `quantity` (INT, default `1`)
- `created_at` (TIMESTAMPTZ, default `NOW()`)
- `updated_at` (TIMESTAMPTZ, default `NOW()`)
- Unique: `(package_id, service_id)`

## Bootstrap-created indexes

The initializer creates indexes for all major FK/status access paths, including:
- `identity.user_roles(user_id, role_id)`
- `identity.auth_tokens(user_id, status)`
- `identity.password_resets(user_id, status)`
- `identity.verification_codes(user_id, status)`
- `account.seller_profiles(user_id, status)`
- `account.seller_shops(user_id, status)`
- `account.business_details(user_id, status)`
- `account.bank_accounts(user_id, status)`
- `account.business_documents(user_id, status)`
- `account.profile_social_links(profile_id)`
- `catalog.service_categories(user_id, status)`
- `catalog.services(user_id, category_id, status)`
- `catalog.pricing_plans(service_id, status)`
- `catalog.packages(user_id, status)`
- `catalog.package_services(service_id)`

## Trigger behavior

Source function: `set_updated_at()` in `sserver/src/database/initSchema.js`

Triggers are registered for all identity/account/catalog tables above to auto-update `updated_at` on row updates.

---

## Runtime repository table expectations (legacy compatibility)

Even with modular bootstrap schema, current repositories still execute SQL on these legacy tables:
- `seller_users`
- `seller_business_details`
- `seller_payment_methods`

And use MongoDB for seller shop profile storage:
- `SellerShop` collection (canonical taxonomy fields: `categories`, `subcategories`)

Source files:
- `sserver/src/modules/identity/repositories/identityRepository.js`
- `sserver/src/modules/account/repositories/accountRepository.js`

### Runtime-required legacy table definitions (create these if using current repositories)

> IDs are string-based (not bigint) in runtime flow:
> - `user_id` format like `UR-123456-ABCDEF`
> - `seller_id` format like `USR-123456-ABCDEF`
> - `shop_id` format like `SHP-123456-ABCDEF`

#### `seller_users`

| Column | Suggested type | Required | Notes |
|---|---|---|---|
| `user_id` | `VARCHAR(32)` | Yes | Primary business ID used in all lookups |
| `seller_id` | `VARCHAR(32)` | No | Seller identity used for seller-scoped ownership checks |
| `full_name` | `VARCHAR(120)` | Yes | Inserted during registration |
| `email` | `VARCHAR(180)` | Yes | Queried by login/OTP; keep unique |
| `phone` | `VARCHAR(30)` | Yes | Queried by login/OTP; keep unique |
| `password_hash` | `TEXT` | Yes | `bcrypt` hash |
| `email_verified` | `BOOLEAN` | Yes | Default `FALSE` |
| `phone_verified` | `BOOLEAN` | Yes | Default `FALSE` |
| `profile_photo_url` | `TEXT` | No | Optional profile image URL/base64 |
| `date_of_birth` | `DATE` | No | Profile field |
| `gender` | `VARCHAR(40)` | No | Profile field |
| `nationality` | `VARCHAR(80)` | No | Profile field |
| `alternate_contact_number` | `VARCHAR(30)` | No | Profile field |
| `short_bio` | `TEXT` | No | Profile field |
| `social_media_links` | `JSONB` | No | Array payload expected |
| `personal_address` | `JSONB` | No | Object payload expected |
| `created_at` | `TIMESTAMPTZ` | Yes | Recommended default `NOW()` |
| `updated_at` | `TIMESTAMPTZ` | Yes | Updated in repository methods |

#### `seller_payment_methods`

| Column | Suggested type | Required | Notes |
|---|---|---|---|
| `seller_id` | `VARCHAR(32)` | Yes | Primary key; unique seller identity reference |
| `bank1_account_holder_name` | `VARCHAR(140)` | No | Primary bank account holder name |
| `bank1_bank_name` | `VARCHAR(140)` | No | Primary bank name |
| `bank1_account_number` | `VARCHAR(64)` | No | Primary bank account number |
| `bank1_ifsc_code` | `VARCHAR(20)` | No | Primary bank IFSC code |
| `bank1_branch_name` | `VARCHAR(140)` | No | Primary bank branch name |
| `bank1_account_type` | `VARCHAR(40)` | No | Primary bank account type (`savings`/`current`) |
| `bank2_account_holder_name` | `VARCHAR(140)` | No | Secondary bank account holder name |
| `bank2_bank_name` | `VARCHAR(140)` | No | Secondary bank name |
| `bank2_account_number` | `VARCHAR(64)` | No | Secondary bank account number |
| `bank2_ifsc_code` | `VARCHAR(20)` | No | Secondary bank IFSC code |
| `bank2_branch_name` | `VARCHAR(140)` | No | Secondary bank branch name |
| `bank2_account_type` | `VARCHAR(40)` | No | Secondary bank account type (`savings`/`current`) |
| `upi_id_holder_name` | `VARCHAR(140)` | No | UPI ID holder name |
| `upi_id` | `VARCHAR(120)` | No | UPI ID (e.g. `name@upi`) |
| `upi_qr_code_image` | `TEXT` | No | Base64/URL QR image payload |
| `paypal_account_holder_name` | `VARCHAR(140)` | No | PayPal account holder name |
| `paypal_id` | `VARCHAR(180)` | No | PayPal email/ID |
| `created_at` | `TIMESTAMPTZ` | Yes | Recommended default `NOW()` |
| `updated_at` | `TIMESTAMPTZ` | Yes | Updated on upsert |

#### `SellerShop` (MongoDB collection)

Relationship:
- `SellerShop.sellerId` is linked to SQL `seller_users.seller_id` (canonical owner key across stores).
- Repositories resolve `seller_id` from `seller_users` before every shop read/write.
- If a legacy `seller_users` row has empty `seller_id`, repositories backfill it to `user_id` and continue.

| Field | Suggested type | Required | Notes |
|---|---|---|---|
| `sellerId` | `String` | Yes | Seller owner reference; unique |
| `shopId` | `String` | Yes | Shop business ID; unique |
| `spaceName` | `String` | Yes | Shop/space display name |
| `spaceType` | `String` | Yes | Values validated by API (`individual/company/agency/hybrid_seller`) |
| `categories` | `[String]` | Yes | Canonical category array (legacy `category` merged here) |
| `subcategories` | `[String]` | Yes | Canonical subcategory array (legacy `subcategory` merged here) |
| `shopLogoUrl` | `String` | No | URL/base64 |
| `coverBannerImageUrl` | `String` | No | URL/base64 |
| `shopImages` | `[String]` | No | Gallery image URLs/base64 strings |
| `shopDescription` | `String` | No | Description |
| `establishedYear` | `Number` | No | Optional year |
| `businessEmail` | `String` | No | Business contact email |
| `businessPhone` | `String` | No | Business contact phone |
| `customerSupportNumber` | `String` | No | Support number |
| `locationType` | `String` | No | API uses `online_only/physical_store/both` |
| `storeAddress` | `Object` | No | Object payload |
| `operatingHours` | `Object` | No | Object payload |
| `holidayMode` | `Boolean` | Yes | Default `false` |
| `status` | `String` | Yes | Default `active`; allowed values: `active/inactive/suspended/archived/draft` |
| `createdAt` | `Date` | Yes | Auto timestamp |
| `updatedAt` | `Date` | Yes | Auto timestamp |

#### `seller_business_details`

| Column | Suggested type | Required | Notes |
|---|---|---|---|
| `seller_id` | `VARCHAR(32)` | Yes | Primary key; seller owner identity |
| `business_detail` | `JSONB` | Yes | Arbitrary object payload |
| `created_at` | `TIMESTAMPTZ` | Yes | Recommended default `NOW()` |
| `updated_at` | `TIMESTAMPTZ` | Yes | Updated on upsert |

### SQL template for current runtime compatibility

```sql
CREATE TABLE IF NOT EXISTS seller_users (
	user_id VARCHAR(32) PRIMARY KEY,
	seller_id VARCHAR(32),
	full_name VARCHAR(120) NOT NULL,
	email VARCHAR(180) NOT NULL UNIQUE,
	phone VARCHAR(30) NOT NULL UNIQUE,
	password_hash TEXT NOT NULL,
	email_verified BOOLEAN NOT NULL DEFAULT FALSE,
	phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
	profile_photo_url TEXT,
	date_of_birth DATE,
	gender VARCHAR(40),
	nationality VARCHAR(80),
	alternate_contact_number VARCHAR(30),
	short_bio TEXT,
	social_media_links JSONB NOT NULL DEFAULT '[]'::jsonb,
	personal_address JSONB NOT NULL DEFAULT '{}'::jsonb,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	CONSTRAINT chk_seller_users_social_media_links_array CHECK (jsonb_typeof(social_media_links) = 'array'),
	CONSTRAINT chk_seller_users_personal_address_object CHECK (jsonb_typeof(personal_address) = 'object')
);

CREATE TABLE IF NOT EXISTS seller_business_details (
	seller_id VARCHAR(32) PRIMARY KEY,
	business_detail JSONB NOT NULL DEFAULT '{}'::jsonb,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	CONSTRAINT chk_seller_business_details_business_detail_object CHECK (jsonb_typeof(business_detail) = 'object')
);

CREATE TABLE IF NOT EXISTS seller_payment_methods (
	seller_id VARCHAR(32) PRIMARY KEY,
	bank1_account_holder_name VARCHAR(140),
	bank1_bank_name VARCHAR(140),
	bank1_account_number VARCHAR(64),
	bank1_ifsc_code VARCHAR(20),
	bank1_branch_name VARCHAR(140),
	bank1_account_type VARCHAR(40),
	bank2_account_holder_name VARCHAR(140),
	bank2_bank_name VARCHAR(140),
	bank2_account_number VARCHAR(64),
	bank2_ifsc_code VARCHAR(20),
	bank2_branch_name VARCHAR(140),
	bank2_account_type VARCHAR(40),
	upi_id_holder_name VARCHAR(140),
	upi_id VARCHAR(120),
	upi_qr_code_image TEXT,
	paypal_account_holder_name VARCHAR(140),
	paypal_id VARCHAR(180),
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	CONSTRAINT chk_seller_payment_methods_bank1_account_type CHECK (bank1_account_type IS NULL OR bank1_account_type IN ('savings', 'current')),
	CONSTRAINT chk_seller_payment_methods_bank2_account_type CHECK (bank2_account_type IS NULL OR bank2_account_type IN ('savings', 'current'))
);

CREATE INDEX IF NOT EXISTS idx_seller_users_seller_id ON seller_users(seller_id);
CREATE INDEX IF NOT EXISTS idx_seller_business_details_seller_id ON seller_business_details(seller_id);
CREATE INDEX IF NOT EXISTS idx_seller_payment_methods_seller_id ON seller_payment_methods(seller_id);
```

> Note: Runtime repositories use SQL for `seller_users`, `seller_business_details`, and `seller_payment_methods`. `seller_shops` now persists in MongoDB (`SellerShop`) with legacy PostgreSQL fallback-read migration.

## MongoDB (Runtime Collections)

Source models:
- `server1/src/modules/account/entities/SellerShopEntity.js`
- `server1/src/modules/product/product.model.js`
- `server1/src/modules/services/services.model.js`
- `server1/src/modules/priceInventoryManagement/priceInventoryManagement.model.js`
- `server1/src/modules/skuManagement/skuManagement.model.js`
- `server1/src/modules/identity/entities/OtpCodeEntity.js`

### Collection model: `SellerShop`
- `sellerId` (String, required, unique, indexed)
- `shopId` (String, required, unique, indexed)
- `spaceName` (String, required)
- `spaceType` (String, required)
- `categories` (String array, default `[]`; canonical taxonomy list)
- `subcategories` (String array, default `[]`; canonical taxonomy list)
- `shopLogoUrl` / `coverBannerImageUrl` (String)
- `shopImages` (String array, default `[]`)
- `shopDescription` (String)
- `establishedYear` (Number)
- `businessEmail` / `businessPhone` / `customerSupportNumber` (String)
- `locationType` (String enum: `online_only`, `physical_store`, `both`)
- `storeAddress` / `operatingHours` (Object)
- `holidayMode` (Boolean, default `false`)
- `status` (String enum: `active`, `inactive`, `suspended`, `archived`, `draft`)
- `createdAt` / `updatedAt` (auto via `timestamps: true`)

Indexes:
- `sellerId` (unique)
- `shopId` (unique)

### Collection model: `Product`
- `product_id` (String, required, unique, indexed; generated format starts with `PRD-`)
- `shopId` (String, required, indexed)
- `productName` (String, required)
- `description` (String, default `''`)
- `images` (String array, default `[]`)
- `status` (String enum: `active`, `inactive`; default `active`, indexed)
- `attributes` (Mixed/Object, default `{}`; taxonomy such as sellerType/sellerSubType lives here. Price and inventory fields are intentionally excluded.)
- `createdAt` / `updatedAt` (auto via `timestamps: true`)

Indexes:
- `{ shopId: 1, createdAt: -1 }`
- `{ shopId: 1, status: 1, createdAt: -1 }`
- `product_id` (unique)

### Collection model: `price_inventory_management`
- `shopId` (String, required, indexed)
- `productId` (String, required, indexed; references `Product.product_id`)
- `pricing` (Object)
- `pricing.currency` (String, default `INR`)
- `pricing.listPrice` (Number, default `0`)
- `pricing.salePrice` (Number, default `0`)
- `pricing.costPrice` (Number, default `0`)
- `pricing.taxRate` (Number, default `0`)
- `pricing.discountType` (String enum: `none`, `percentage`, `flat`; default `none`)
- `pricing.discountValue` (Number, default `0`)
- `inventory` (Object)
- `inventory.availableStock` (Number, default `0`)
- `inventory.reservedStock` (Number, default `0`)
- `inventory.incomingStock` (Number, default `0`)
- `inventory.reorderLevel` (Number, default `0`)
- `inventory.safetyStock` (Number, default `0`)
- `inventory.allowBackorder` (Boolean, default `false`)
- `inventory.minOrderQty` (Number, default `1`)
- `inventory.maxOrderQty` (Number, default `0`)
- `status` (String enum: `active`, `inactive`, `out_of_stock`, `preorder`; default `inactive`, indexed)
- `updatedBy` (String, default `''`)
- `createdAt` / `updatedAt` (auto via `timestamps: true`)

Indexes:
- `{ shopId: 1, productId: 1 }` (unique)

### Collection model: `sku_management`
- `shopId` (String, required, indexed)
- `productId` (String, required, indexed; references `Product.product_id`)
- `skuCode` (String, required, indexed)
- `barcode` (String, default `''`)
- `hsnCode` (String, default `''`)
- `gtin` (String, default `''`)
- `internalReference` (String, default `''`)
- `status` (String enum: `active`, `inactive`; default `active`, indexed)
- `updatedBy` (String, default `''`)
- `createdAt` / `updatedAt` (auto via `timestamps: true`)

Indexes:
- `{ shopId: 1, productId: 1 }` (unique)
- `{ shopId: 1, skuCode: 1 }` (unique)

### Collection model: `Service`
- `service_id` (String, required, unique, indexed; generated format starts with `SRV-`)
- `shopId` (String, required, indexed)
- `serviceName` (String, required)
- `description` (String, default `''`)
- `category` (String, required, indexed)
- `subcategory` (String, required, indexed)
- `price` (Number, required, min `0`)
- `location` (Mixed, default `''`)
- `images` (String array, default `[]`)
- `status` (String enum: `active`, `inactive`; default `active`, indexed)
- `attributes` (Mixed/Object, default `{}`)
- `createdAt` / `updatedAt` (auto via `timestamps: true`)

Indexes:
- `{ service_id: 1 }` (unique, sparse)
- `{ shopId: 1, createdAt: -1 }`
- `{ shopId: 1, category: 1, subcategory: 1 }`

### Collection model: `OtpCode`
- `identifier` (String, required, indexed)
- `purpose` (String enum: `registration_email`, `registration_phone`, `profile_email_change`, `profile_phone_change`, `forgot_password_email`; required, indexed)
- `otp` (String, required)
- `metadata` (Object, default `{}`)
- `expiresAt` (Date, required, TTL index via `expires: 0`)
- `consumed` (Boolean, default `false`)
- `createdAt` / `updatedAt` (auto via `timestamps: true`)

## Environment notes
- PostgreSQL bootstrap runs in `initializeSchema()` from `server1/src/database/initSchema.js`.
- MongoDB DB name comes from `MONGODB_DB_NAME` (default: `my_market`) in `server1/src/config/env.js`.