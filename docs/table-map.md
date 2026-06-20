# PostgreSQL Table Map

This document lists all PostgreSQL tables across the openedtrade database servers. It defines the schemas, columns, types, constraints, and operational descriptions for each table.

---

## 1. Schema Design Conventions
* All primary keys (`PK`) are UUID-based `VARCHAR(36)` strings.
* Foreign keys (`FK`) reference target primary keys.
* Fields capturing date/time values use `TIMESTAMPTZ` with `NOW()` as default value.
* Constraints are named using standard naming conventions: `idx_` for indexes, `uq_` for unique keys, `fk_` for foreign keys.

---

## 2. Database: `opentrade_seller_pg`
Primary Owner: `server1` (Seller Backend).

### `seller_users`
Stores seller identity and contact information.
* `user_id` (VARCHAR(36), PK): UUID of user.
* `seller_id` (VARCHAR(36), UNIQUE): Business identifier (`usr_xxxxx`).
* `full_name` (VARCHAR(120), NOT NULL): Seller full name.
* `email` (VARCHAR(180), UNIQUE, NOT NULL): Identity email.
* `phone` (VARCHAR(30), UNIQUE, NOT NULL): Contact number.
* `password_hash` (VARCHAR(255), NOT NULL): Bcrypt credential.
* `status` (status_enum, NOT NULL DEFAULT 'active')
* `email_verified` / `phone_verified` (BOOLEAN, DEFAULT FALSE)
* `email_verified_at` / `phone_verified_at` (TIMESTAMPTZ, NULL)
* `last_login_at` (TIMESTAMPTZ, NULL)
* `is_deleted` (BOOLEAN, DEFAULT FALSE) / `deleted_at` (TIMESTAMPTZ, NULL) / `deleted_by` (VARCHAR(80))
* `created_at` / `updated_at` (TIMESTAMPTZ) / `created_by` / `updated_by` (VARCHAR(80))

### `seller_roles`
* `role_id` (VARCHAR(36), PK): UUID.
* `name` (VARCHAR(80), UNIQUE, NOT NULL): 'owner', 'manager', 'editor'.
* `status` (status_enum, DEFAULT 'active')

### `seller_permissions`
* `permission_id` (VARCHAR(36), PK)
* `name` (VARCHAR(120), UNIQUE, NOT NULL): 'manage_inventory', 'withdraw_funds'.
* `description` (TEXT)

### `seller_role_permissions`
* `role_id` (VARCHAR(36), FK -> `seller_roles`)
* `permission_id` (VARCHAR(36), FK -> `seller_permissions`)

### `seller_user_roles`
* `user_id` (VARCHAR(36), FK -> `seller_users`)
* `role_id` (VARCHAR(36), FK -> `seller_roles`)

### `seller_auth_accounts`
Stores social or provider login details.
* `auth_account_id` (VARCHAR(36), PK)
* `user_id` (VARCHAR(36), FK -> `seller_users`)
* `provider_name` (VARCHAR(50), NOT NULL): 'google', 'local'.
* `provider_key` (VARCHAR(255), NOT NULL): Provider uid/hash.

### `seller_addresses`
* `address_id` (VARCHAR(36), PK)
* `user_id` (VARCHAR(36), FK -> `seller_users`)
* `country_code` (VARCHAR(2)): ISO code.
* `state_name` / `city_name` / `postal_code` (VARCHAR)
* `address_line_1` / `address_line_2` (VARCHAR)
* `is_primary` (BOOLEAN, DEFAULT FALSE)

### `seller_subscription_plans`
* `plan_id` (VARCHAR(36), PK)
* `plan_name` (VARCHAR(80), UNIQUE): 'free', 'basic', 'premium'.
* `price` (NUMERIC(12,2), DEFAULT 0)
* `validity_days` (INT, DEFAULT 30)
* `features` (JSONB): Plan specifications.

### `seller_payment_accounts`
* `account_id` (VARCHAR(36), PK)
* `user_id` (VARCHAR(36), FK -> `seller_users`)
* `account_holder_name` / `bank_name` / `account_number` / `ifsc_code` (VARCHAR)
* `paypal_id` / `upi_id` (VARCHAR)
* `is_primary` (BOOLEAN, DEFAULT FALSE)

### `seller_wallets`
* `wallet_id` (VARCHAR(36), PK)
* `user_id` (VARCHAR(36), FK -> `seller_users`, UNIQUE)
* `balance` (NUMERIC(12,2), DEFAULT 0): Available payout balance.
* `currency` (VARCHAR(3), DEFAULT 'INR')

### `seller_transactions`
* `transaction_id` (VARCHAR(36), PK)
* `wallet_id` (VARCHAR(36), FK -> `seller_wallets`)
* `amount` (NUMERIC(12,2)): Positive for payout/credit, negative for deduction.
* `transaction_type` (VARCHAR(20)): 'credit', 'debit'.
* `status` (VARCHAR(20)): 'pending', 'completed', 'failed'.
* `reference_id` (VARCHAR(120)): Stripe/Razorpay reference.

---

## 3. Database: `opentrade_buyer_pg`
Primary Owner: `server2` (Buyer Backend).

### `buyer_users`
Stores consumer credentials and details.
* `user_id` (VARCHAR(36), PK)
* `buyer_id` (VARCHAR(36), UNIQUE): Business identifier (`byr_xxxxx`).
* `full_name` (VARCHAR(120), NOT NULL)
* `email` (VARCHAR(255), UNIQUE, NOT NULL)
* `phone` (VARCHAR(20), UNIQUE, NOT NULL)
* `password_hash` (VARCHAR(255), NOT NULL)
* `email_verified` / `phone_verified` (BOOLEAN)
* `status` (status_enum, DEFAULT 'active')
* `is_deleted` (BOOLEAN, DEFAULT FALSE) / `deleted_at` / `deleted_by`

### `orders`
* `order_id` (VARCHAR(36), PK): UUID (`ord_xxxxx`).
* `buyer_id` (VARCHAR(36), FK -> `buyer_users`): Purchasing buyer.
* `seller_id` (VARCHAR(36), NOT NULL): Decoupled reference to vendor.
* `shop_id` (VARCHAR(36), NOT NULL): Decoupled reference to store.
* `total_amount` (NUMERIC(12,2), NOT NULL): Price of items.
* `status` (VARCHAR(50), DEFAULT 'pending'): Order state.
* `payment_method` (VARCHAR(30)): 'card', 'upi', 'cod'.
* `payment_status` (VARCHAR(50)): 'pending', 'paid', 'refunded'.
* `assigned_delivery_agent_id` (VARCHAR(36)): Decoupled agent reference.
* `delivery_status` (VARCHAR(30), DEFAULT 'pending'): Delivery status.
* `delivery_fee` (NUMERIC(12,2), DEFAULT 0)
* `address` (JSONB, NOT NULL): Snapshot of delivery destination.
* `pickup_location` (JSONB): Pickup coordinates/details.
* `otp` (VARCHAR(10), DEFAULT '123456'): Verification code.

### `order_items`
* `order_item_id` (VARCHAR(36), PK)
* `order_id` (VARCHAR(36), FK -> `orders`)
* `product_id` (VARCHAR(36), NOT NULL): Decoupled product reference.
* `quantity` (INT, DEFAULT 1)
* `price` (NUMERIC(12,2), NOT NULL)
* `total_price` (NUMERIC(12,2), NOT NULL)
* `title` (VARCHAR(255))
* `thumbnail` (VARCHAR(1024))

### `bookings`
* `booking_id` (VARCHAR(36), PK): UUID (`bok_xxxxx`).
* `buyer_id` (VARCHAR(36), FK -> `buyer_users`)
* `provider_id` (VARCHAR(36), NOT NULL): Decoupled service vendor reference.
* `service_id` (VARCHAR(36), NOT NULL): Decoupled service reference.
* `booking_date` (DATE, NOT NULL)
* `time_slot` (VARCHAR(50), NOT NULL)
* `price` (NUMERIC(12,2), NOT NULL)
* `status` (VARCHAR(50)): Booking state.
* `payment_status` (VARCHAR(50)): 'pending', 'paid'.
* `assigned_operator_id` (VARCHAR(36)): Decoupled operator reference.
* `completion_status` (VARCHAR(30), DEFAULT 'pending'): Work status.
* `otp` (VARCHAR(10)): Service completion pin.

### Other Buyer tables:
* `buyer_roles`, `buyer_permissions`, `buyer_role_permissions`, `buyer_user_roles`, `buyer_auth_accounts`, `buyer_wallets`, `buyer_transactions`, `buyer_payment_methods`

---

## 4. Database: `opentrade_workforce_pg`
Primary Owner: `server3` (Workforce/Delivery Backend).

### `employee_accounts`
Stores credentials for internal operators and delivery personnel.
* `employee_id` (VARCHAR(36), PK): UUID (`emp_xxxxx`).
* `full_name` (VARCHAR(120), NOT NULL)
* `email` (VARCHAR(255), UNIQUE, NOT NULL)
* `phone` (VARCHAR(30), UNIQUE, NOT NULL)
* `password_hash` (VARCHAR(255), NOT NULL)
* `employee_type` (VARCHAR(40)): 'delivery', 'operator'.
* `status` (status_enum, DEFAULT 'active')
* `is_deleted` (BOOLEAN, DEFAULT FALSE) / `deleted_at`

### `delivery_agents`
* `id` (VARCHAR(36), PK REFERENCES `employee_accounts`): Employee UUID.
* `agent_id` (VARCHAR(40), UNIQUE, NOT NULL): Business key (`agt_xxxxx`).
* `name` (VARCHAR(120), NOT NULL)
* `email` (VARCHAR(255), UNIQUE)
* `phone` (VARCHAR(30))
* `status` (VARCHAR(20), DEFAULT 'active')

### `service_operators`
* `id` (VARCHAR(36), PK REFERENCES `employee_accounts`): Employee UUID.
* `operator_id` (VARCHAR(40), UNIQUE, NOT NULL): Business key (`exe_xxxxx`).
* `name` (VARCHAR(120), NOT NULL)
* `email` (VARCHAR(255), UNIQUE)
* `phone` (VARCHAR(30))
* `status` (VARCHAR(20), DEFAULT 'active')

### Other Workforce tables:
* `employee_roles`, `employee_permissions`, `employee_role_permissions`, `employee_user_roles`, `employee_auth_accounts`, `employee_wallets`, `employee_transactions`
