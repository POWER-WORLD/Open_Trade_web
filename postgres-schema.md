# PostgreSQL Database Schemas & DDL Commands

This document contains the production-grade DDL commands to initialize the PostgreSQL databases for the Seller, Buyer, and Workforce systems.

---

## 1. Database Mappings

```
┌───────────────────────────┬───────────────────────────┬─────────────────────────────────┐
│ Database URL Variable     │ Database Name             │ Owning Backend Service          │
├───────────────────────────┼───────────────────────────┼─────────────────────────────────┤
│ SELLER_NEON_DATABASE_URL  │ opentrade_seller_pg       │ server1 (Seller Backend)        │
│ BUYER_NEON_DATABASE_URL   │ opentrade_buyer_pg        │ server2 (Buyer Backend)         │
│ DELIVERY_NEON_DATABASE_URL│ opentrade_workforce_pg    │ server3 (Workforce Backend)     │
└───────────────────────────┴───────────────────────────┴─────────────────────────────────┘
```

---

## 2. Database 1: Seller Database (`opentrade_seller_pg`)

These tables store seller accounts, authentication details, addresses, wallets, subscription packages, and transaction logs.

```sql
-- Connect to opentrade_seller_pg

-- Global Enum Types
CREATE TYPE status_enum AS ENUM ('active', 'inactive', 'suspended', 'archived', 'draft');

-- 1. roles
CREATE TABLE IF NOT EXISTS seller_roles (
    role_id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(80) NOT NULL UNIQUE,
    status status_enum NOT NULL DEFAULT 'active',
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    deleted_at TIMESTAMPTZ,
    deleted_by VARCHAR(80),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by VARCHAR(80),
    updated_by VARCHAR(80)
);

-- 2. permissions
CREATE TABLE IF NOT EXISTS seller_permissions (
    permission_id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. role permissions join
CREATE TABLE IF NOT EXISTS seller_role_permissions (
    role_id VARCHAR(36) NOT NULL REFERENCES seller_roles(role_id) ON DELETE CASCADE,
    permission_id VARCHAR(36) NOT NULL REFERENCES seller_permissions(permission_id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

-- 4. users
CREATE TABLE IF NOT EXISTS seller_users (
    user_id VARCHAR(36) PRIMARY KEY,
    seller_id VARCHAR(36) UNIQUE, -- Business Identifier (Format: usr_xxxxx)
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(180) NOT NULL UNIQUE,
    phone VARCHAR(30) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    status status_enum NOT NULL DEFAULT 'active',
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
    email_verified_at TIMESTAMPTZ,
    phone_verified_at TIMESTAMPTZ,
    last_login_at TIMESTAMPTZ,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    deleted_at TIMESTAMPTZ,
    deleted_by VARCHAR(80),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by VARCHAR(80),
    updated_by VARCHAR(80)
);

-- 5. user roles join
CREATE TABLE IF NOT EXISTS seller_user_roles (
    user_id VARCHAR(36) NOT NULL REFERENCES seller_users(user_id) ON DELETE CASCADE,
    role_id VARCHAR(36) NOT NULL REFERENCES seller_roles(role_id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, role_id)
);

-- 6. auth accounts (social or token-based providers)
CREATE TABLE IF NOT EXISTS seller_auth_accounts (
    auth_account_id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL REFERENCES seller_users(user_id) ON DELETE CASCADE,
    provider_name VARCHAR(50) NOT NULL, -- e.g., 'google', 'local'
    provider_key VARCHAR(255) NOT NULL, -- External identity key or hash
    status status_enum NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. addresses
CREATE TABLE IF NOT EXISTS seller_addresses (
    address_id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL REFERENCES seller_users(user_id) ON DELETE CASCADE,
    country_code VARCHAR(2) NOT NULL,
    state_name VARCHAR(120) NOT NULL,
    city_name VARCHAR(120) NOT NULL,
    postal_code VARCHAR(20) NOT NULL,
    address_line_1 VARCHAR(255) NOT NULL,
    address_line_2 VARCHAR(255),
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. subscription plans
CREATE TABLE IF NOT EXISTS seller_subscription_plans (
    plan_id VARCHAR(36) PRIMARY KEY,
    plan_name VARCHAR(80) NOT NULL UNIQUE,
    price NUMERIC(12, 2) NOT NULL DEFAULT 0,
    validity_days INT NOT NULL DEFAULT 30,
    features JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. payment accounts
CREATE TABLE IF NOT EXISTS seller_payment_accounts (
    account_id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL REFERENCES seller_users(user_id) ON DELETE CASCADE,
    account_holder_name VARCHAR(140) NOT NULL,
    bank_name VARCHAR(140) NOT NULL,
    account_number VARCHAR(64) NOT NULL,
    ifsc_code VARCHAR(20),
    paypal_id VARCHAR(180),
    upi_id VARCHAR(120),
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. wallets
CREATE TABLE IF NOT EXISTS seller_wallets (
    wallet_id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL REFERENCES seller_users(user_id) ON DELETE CASCADE UNIQUE,
    balance NUMERIC(12, 2) NOT NULL DEFAULT 0,
    currency VARCHAR(3) NOT NULL DEFAULT 'INR',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. transactions
CREATE TABLE IF NOT EXISTS seller_transactions (
    transaction_id VARCHAR(36) PRIMARY KEY,
    wallet_id VARCHAR(36) NOT NULL REFERENCES seller_wallets(wallet_id) ON DELETE RESTRICT,
    amount NUMERIC(12, 2) NOT NULL,
    transaction_type VARCHAR(20) NOT NULL, -- Enum 'credit', 'debit'
    status VARCHAR(20) NOT NULL DEFAULT 'pending', -- 'pending', 'completed', 'failed'
    reference_id VARCHAR(120), -- references Stripe, Razorpay or Bank reference ID
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Backwards compatibility structures
CREATE TABLE IF NOT EXISTS seller_business_details (
	seller_id VARCHAR(36) PRIMARY KEY REFERENCES seller_users(user_id) ON DELETE CASCADE,
	business_detail JSONB NOT NULL DEFAULT '{}'::jsonb,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS seller_payment_methods (
	seller_id VARCHAR(36) PRIMARY KEY REFERENCES seller_users(user_id) ON DELETE CASCADE,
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
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 3. Database 2: Buyer Database (`opentrade_buyer_pg`)

These tables store consumer details, delivery orders, items purchased, and booking records.

```sql
-- Connect to opentrade_buyer_pg

CREATE TYPE status_enum AS ENUM ('active', 'inactive', 'suspended', 'archived', 'draft');

-- 1. buyer_roles
CREATE TABLE IF NOT EXISTS buyer_roles (
    role_id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(80) NOT NULL UNIQUE,
    status status_enum NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. buyer_permissions
CREATE TABLE IF NOT EXISTS buyer_permissions (
    permission_id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. role permissions join
CREATE TABLE IF NOT EXISTS buyer_role_permissions (
    role_id VARCHAR(36) NOT NULL REFERENCES buyer_roles(role_id) ON DELETE CASCADE,
    permission_id VARCHAR(36) NOT NULL REFERENCES buyer_permissions(permission_id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

-- 4. buyer_users
CREATE TABLE IF NOT EXISTS buyer_users (
    user_id VARCHAR(36) PRIMARY KEY,
    buyer_id VARCHAR(36) UNIQUE NOT NULL, -- Business reference (byr_xxxxx)
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
    status status_enum NOT NULL DEFAULT 'active',
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    deleted_at TIMESTAMPTZ,
    deleted_by VARCHAR(80),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. user roles join
CREATE TABLE IF NOT EXISTS buyer_user_roles (
    user_id VARCHAR(36) NOT NULL REFERENCES buyer_users(user_id) ON DELETE CASCADE,
    role_id VARCHAR(36) NOT NULL REFERENCES buyer_roles(role_id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, role_id)
);

-- 6. auth accounts
CREATE TABLE IF NOT EXISTS buyer_auth_accounts (
    auth_account_id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL REFERENCES buyer_users(user_id) ON DELETE CASCADE,
    provider_name VARCHAR(50) NOT NULL,
    provider_key VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. wallets
CREATE TABLE IF NOT EXISTS buyer_wallets (
    wallet_id VARCHAR(36) PRIMARY KEY,
    buyer_id VARCHAR(36) NOT NULL REFERENCES buyer_users(buyer_id) ON DELETE CASCADE UNIQUE,
    balance NUMERIC(12, 2) NOT NULL DEFAULT 0,
    currency VARCHAR(3) NOT NULL DEFAULT 'INR',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. transactions
CREATE TABLE IF NOT EXISTS buyer_transactions (
    transaction_id VARCHAR(36) PRIMARY KEY,
    wallet_id VARCHAR(36) NOT NULL REFERENCES buyer_wallets(wallet_id) ON DELETE RESTRICT,
    amount NUMERIC(12, 2) NOT NULL,
    transaction_type VARCHAR(20) NOT NULL, -- 'credit', 'debit'
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    reference_id VARCHAR(120),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. payment methods
CREATE TABLE IF NOT EXISTS buyer_payment_methods (
    payment_method_id VARCHAR(36) PRIMARY KEY,
    buyer_id VARCHAR(36) NOT NULL REFERENCES buyer_users(buyer_id) ON DELETE CASCADE,
    provider_name VARCHAR(50) NOT NULL, -- e.g., 'stripe'
    card_brand VARCHAR(20),
    last_four VARCHAR(4),
    token VARCHAR(255) NOT NULL,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. orders (goods orders owned by Buyer Backend)
CREATE TABLE IF NOT EXISTS orders (
    order_id VARCHAR(36) PRIMARY KEY, -- Format: ord_xxxxx
    buyer_id VARCHAR(36) NOT NULL REFERENCES buyer_users(buyer_id),
    seller_id VARCHAR(36) NOT NULL, -- Decoupled ID reference
    shop_id VARCHAR(36) NOT NULL, -- Decoupled ID reference
    total_amount NUMERIC(12, 2) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'pending',
    payment_method VARCHAR(30) NOT NULL DEFAULT 'card',
    payment_status VARCHAR(50) NOT NULL DEFAULT 'pending',
    assigned_delivery_agent_id VARCHAR(36), -- Decoupled agent reference
    delivery_status VARCHAR(30) NOT NULL DEFAULT 'pending',
    delivery_fee NUMERIC(12, 2) NOT NULL DEFAULT 0,
    address JSONB NOT NULL,
    pickup_location JSONB,
    otp VARCHAR(10) DEFAULT '123456',
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. order_items
CREATE TABLE IF NOT EXISTS order_items (
    order_item_id VARCHAR(36) PRIMARY KEY,
    order_id VARCHAR(36) NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
    product_id VARCHAR(36) NOT NULL, -- Decoupled ID reference
    quantity INT NOT NULL DEFAULT 1,
    price NUMERIC(12, 2) NOT NULL,
    total_price NUMERIC(12, 2) NOT NULL,
    title VARCHAR(255),
    thumbnail VARCHAR(1024)
);

-- 12. bookings (service bookings owned by Buyer Backend)
CREATE TABLE IF NOT EXISTS bookings (
    booking_id VARCHAR(36) PRIMARY KEY, -- Format: bok_xxxxx
    buyer_id VARCHAR(36) NOT NULL REFERENCES buyer_users(buyer_id),
    provider_id VARCHAR(36) NOT NULL, -- Decoupled reference
    service_id VARCHAR(36) NOT NULL, -- Decoupled reference
    booking_date DATE NOT NULL,
    time_slot VARCHAR(50) NOT NULL,
    price NUMERIC(12, 2) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'pending',
    payment_status VARCHAR(50) NOT NULL DEFAULT 'pending',
    assigned_operator_id VARCHAR(36), -- Decoupled workforce reference
    completion_status VARCHAR(30) NOT NULL DEFAULT 'pending',
    notes TEXT,
    otp VARCHAR(10) DEFAULT '123456',
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 4. Database 3: Workforce Database (`opentrade_workforce_pg`)

These tables store employee files, roles, profiles, workforce wallets, and transaction histories.

```sql
-- Connect to opentrade_workforce_pg

CREATE TYPE status_enum AS ENUM ('active', 'inactive', 'suspended', 'archived', 'draft');

-- 1. employee_roles
CREATE TABLE IF NOT EXISTS employee_roles (
    role_id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(80) NOT NULL UNIQUE, -- 'delivery_agent', 'service_operator', 'manager'
    status status_enum NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. employee_permissions
CREATE TABLE IF NOT EXISTS employee_permissions (
    permission_id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. role permissions join
CREATE TABLE IF NOT EXISTS employee_role_permissions (
    role_id VARCHAR(36) NOT NULL REFERENCES employee_roles(role_id) ON DELETE CASCADE,
    permission_id VARCHAR(36) NOT NULL REFERENCES employee_permissions(permission_id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

-- 4. employee_accounts
CREATE TABLE IF NOT EXISTS employee_accounts (
    employee_id VARCHAR(36) PRIMARY KEY, -- Format: emp_xxxxx
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(30) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    employee_type VARCHAR(40) NOT NULL, -- 'delivery', 'operator'
    status status_enum NOT NULL DEFAULT 'active',
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. employee roles join
CREATE TABLE IF NOT EXISTS employee_user_roles (
    employee_id VARCHAR(36) NOT NULL REFERENCES employee_accounts(employee_id) ON DELETE CASCADE,
    role_id VARCHAR(36) NOT NULL REFERENCES employee_roles(role_id) ON DELETE CASCADE,
    PRIMARY KEY (employee_id, role_id)
);

-- 6. employee auth accounts
CREATE TABLE IF NOT EXISTS employee_auth_accounts (
    auth_account_id VARCHAR(36) PRIMARY KEY,
    employee_id VARCHAR(36) NOT NULL REFERENCES employee_accounts(employee_id) ON DELETE CASCADE,
    provider_name VARCHAR(50) NOT NULL,
    provider_key VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. wallets
CREATE TABLE IF NOT EXISTS employee_wallets (
    wallet_id VARCHAR(36) PRIMARY KEY,
    employee_id VARCHAR(36) NOT NULL REFERENCES employee_accounts(employee_id) ON DELETE CASCADE UNIQUE,
    balance NUMERIC(12, 2) NOT NULL DEFAULT 0,
    currency VARCHAR(3) NOT NULL DEFAULT 'INR',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. transactions
CREATE TABLE IF NOT EXISTS employee_transactions (
    transaction_id VARCHAR(36) PRIMARY KEY,
    wallet_id VARCHAR(36) NOT NULL REFERENCES employee_wallets(wallet_id) ON DELETE RESTRICT,
    amount NUMERIC(12, 2) NOT NULL,
    transaction_type VARCHAR(20) NOT NULL, -- 'credit' (earning), 'debit' (cod settlement)
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    reference_id VARCHAR(120),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Operational tables (Decoupled representations of assignments)
CREATE TABLE IF NOT EXISTS delivery_agents (
  id VARCHAR(36) PRIMARY KEY, -- references employee_accounts.employee_id
  agent_id VARCHAR(40) UNIQUE NOT NULL, -- Business Ref (Format: agt_xxxxx)
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(30) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS service_operators (
  id VARCHAR(36) PRIMARY KEY, -- references employee_accounts.employee_id
  operator_id VARCHAR(40) UNIQUE NOT NULL, -- Business Ref (Format: exe_xxxxx)
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(30) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```
