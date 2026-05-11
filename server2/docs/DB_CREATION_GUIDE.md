# Database Creation Guide (server2)

## Purpose

This file provides SQL commands to create the current core tables used by server2.

- Database: PostgreSQL
- Schema: public
- Current persisted modules:
  - Auth and buyer profile: buyer_users
  - Buyer addresses: buyer_address
  - Buyer cart and watchlist: buyer_cart

## 1) Create buyer_users

```sql
CREATE TABLE IF NOT EXISTS public.buyer_users (
  user_id VARCHAR(16) PRIMARY KEY,
  buyer_id VARCHAR(17) NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  phone VARCHAR(20) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ(6) NOT NULL DEFAULT NOW()
);
```

## 2) Create buyer_address

```sql
CREATE TABLE IF NOT EXISTS public.buyer_address (
  id BIGSERIAL PRIMARY KEY,
  buyer_id VARCHAR(17) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  address_line VARCHAR(255) NOT NULL,
  city VARCHAR(120) NOT NULL,
  state VARCHAR(120) NOT NULL,
  pincode VARCHAR(20) NOT NULL,
  country VARCHAR(80) NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
  CONSTRAINT fk_buyer_address_buyer
    FOREIGN KEY (buyer_id)
    REFERENCES public.buyer_users (buyer_id)
    ON UPDATE CASCADE
    ON DELETE CASCADE
);
```

## 3) Create buyer_cart

```sql
CREATE TABLE IF NOT EXISTS public.buyer_cart (
  id BIGSERIAL PRIMARY KEY,
  buyer_id VARCHAR(17) NOT NULL,
  item_id VARCHAR(120) NOT NULL,
  item_type VARCHAR(30) NOT NULL,
  product_or_service VARCHAR(20),
  quantity INTEGER NOT NULL DEFAULT 1,
  is_watchlist BOOLEAN NOT NULL DEFAULT FALSE,
  title VARCHAR(180),
  unit_price DECIMAL(12, 2),
  currency VARCHAR(3),
  thumbnail VARCHAR(1024),
  created_at TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
  CONSTRAINT fk_buyer_cart_buyer
    FOREIGN KEY (buyer_id)
    REFERENCES public.buyer_users (buyer_id)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT uq_buyer_cart_item_scope
    UNIQUE (buyer_id, item_id, item_type, is_watchlist)
);
```

## 4) Create Indexes

```sql
CREATE INDEX IF NOT EXISTS idx_buyer_users_email ON public.buyer_users (email);
CREATE INDEX IF NOT EXISTS idx_buyer_users_phone ON public.buyer_users (phone);

CREATE INDEX IF NOT EXISTS idx_buyer_address_buyer_id ON public.buyer_address (buyer_id);
CREATE INDEX IF NOT EXISTS idx_buyer_address_buyer_default ON public.buyer_address (buyer_id, is_default);

CREATE INDEX IF NOT EXISTS idx_buyer_cart_buyer_id ON public.buyer_cart (buyer_id);
CREATE INDEX IF NOT EXISTS idx_buyer_cart_buyer_watchlist ON public.buyer_cart (buyer_id, is_watchlist);
```

## 5) Optional: Keep updated_at in sync at DB level

Prisma updates updated_at in normal ORM updates, but this trigger is useful for raw SQL updates.

```sql
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_buyer_users_updated_at ON public.buyer_users;
CREATE TRIGGER trg_buyer_users_updated_at
BEFORE UPDATE ON public.buyer_users
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_buyer_address_updated_at ON public.buyer_address;
CREATE TRIGGER trg_buyer_address_updated_at
BEFORE UPDATE ON public.buyer_address
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_buyer_cart_updated_at ON public.buyer_cart;
CREATE TRIGGER trg_buyer_cart_updated_at
BEFORE UPDATE ON public.buyer_cart
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();
```

## 6) Verify Tables Exist

```sql
SELECT table_schema, table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('buyer_users', 'buyer_address', 'buyer_cart')
ORDER BY table_name;
```

## 7) Verify Columns

```sql
SELECT table_name, column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('buyer_users', 'buyer_address', 'buyer_cart')
ORDER BY table_name, ordinal_position;
```

## 8) Verify Key Constraints

```sql
SELECT conname, conrelid::regclass AS table_name, pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE conname IN ('uq_buyer_cart_item_scope', 'fk_buyer_address_buyer', 'fk_buyer_cart_buyer')
ORDER BY conname;
```

## 9) Backend API Additions (current)

These endpoints are now implemented and tied to persisted data:

- Profile settings:
  - PUT /api/buyer/profile
  - POST /api/buyer/profile/change-password
- Cart:
  - GET /api/buyer/cart
  - POST /api/buyer/cart/items
  - PATCH /api/buyer/cart/items/:itemId
  - DELETE /api/buyer/cart/items/:itemId
- Wishlist / Watchlist (same storage table with is_watchlist=true):
  - GET /api/buyer/wishlist
  - POST /api/buyer/wishlist/items
  - DELETE /api/buyer/wishlist/items/:itemId
  - GET /api/buyer/watchlist
  - POST /api/buyer/watchlist/items
  - DELETE /api/buyer/watchlist/items/:itemId
  - POST /api/buyer/watchlist/items/:itemId/move-to-cart
- Addresses:
  - GET /api/buyer/addresses
  - POST /api/buyer/addresses
  - PUT /api/buyer/addresses/:addressId
  - DELETE /api/buyer/addresses/:addressId
  - PATCH /api/buyer/addresses/:addressId/default

## 10) Quick App-Side Sync (Prisma)

If schema.prisma is the source of truth, run:

```bash
npm run prisma:generate
npm run prisma:push
```

If you see EPERM on Windows during Prisma engine rename:

1. Stop all running server2 processes.
2. Run npm run prisma:generate.
3. Start the app again.

## Notes

- user_id is the primary key in buyer_users; buyer-facing module auth and relations are keyed by buyer_id.
- Email and phone are unique and used in signup/login lookups.
- Profile update now updates buyer_users and propagates phone to buyer_address.
- Cart and watchlist are persisted in buyer_cart.
- Addresses are persisted in buyer_address.
- Orders are still handled in-memory in buyer service logic (not persisted yet).
