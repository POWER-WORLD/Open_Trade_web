-- ============================================================================
-- OPENTRADE MASTER ENTERPRISE POSTGRESQL CANONICAL STANDARDIZATION MIGRATION
-- Platforms: Seller (server1), Buyer (server2), Delivery (server3), Admin (server4)
-- Databases: opentrade(seller), opentrade(buyer), opentrade(delivery), opentrade(admin)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. SELLER USERS (opentrade_seller / neondb)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  -- Add canonical columns if they do not exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_users' AND column_name='seller_id') THEN
    ALTER TABLE seller_users ADD COLUMN seller_id VARCHAR(32);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_users' AND column_name='seller_full_name') THEN
    ALTER TABLE seller_users ADD COLUMN seller_full_name VARCHAR(180);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_users' AND column_name='seller_email') THEN
    ALTER TABLE seller_users ADD COLUMN seller_email VARCHAR(180);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_users' AND column_name='seller_phone_number') THEN
    ALTER TABLE seller_users ADD COLUMN seller_phone_number VARCHAR(30);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_users' AND column_name='seller_password_hash') THEN
    ALTER TABLE seller_users ADD COLUMN seller_password_hash TEXT;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_users' AND column_name='seller_profile_image') THEN
    ALTER TABLE seller_users ADD COLUMN seller_profile_image TEXT;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_users' AND column_name='seller_account_status') THEN
    ALTER TABLE seller_users ADD COLUMN seller_account_status VARCHAR(50) DEFAULT 'active';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_users' AND column_name='seller_verification_status') THEN
    ALTER TABLE seller_users ADD COLUMN seller_verification_status VARCHAR(50) DEFAULT 'unverified';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_users' AND column_name='seller_created_at') THEN
    ALTER TABLE seller_users ADD COLUMN seller_created_at TIMESTAMPTZ DEFAULT NOW();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_users' AND column_name='seller_updated_at') THEN
    ALTER TABLE seller_users ADD COLUMN seller_updated_at TIMESTAMPTZ DEFAULT NOW();
  END IF;

  -- Backfill canonical fields
  UPDATE seller_users SET
    seller_id = COALESCE(seller_id, user_id),
    seller_full_name = COALESCE(seller_full_name, full_name),
    seller_email = COALESCE(seller_email, email),
    seller_phone_number = COALESCE(seller_phone_number, phone),
    seller_password_hash = COALESCE(seller_password_hash, password_hash),
    seller_profile_image = COALESCE(seller_profile_image, profile_photo_url),
    seller_created_at = COALESCE(seller_created_at, created_at),
    seller_updated_at = COALESCE(seller_updated_at, updated_at);
END $$;

CREATE INDEX IF NOT EXISTS idx_seller_users_seller_id ON seller_users(seller_id);
CREATE INDEX IF NOT EXISTS idx_seller_users_seller_email ON seller_users(seller_email);


-- ----------------------------------------------------------------------------
-- 2. BUYER USERS (opentrade_buyer / neondb)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='buyer_users') THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='buyer_users' AND column_name='buyer_id') THEN
      ALTER TABLE buyer_users ADD COLUMN buyer_id VARCHAR(32);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='buyer_users' AND column_name='buyer_full_name') THEN
      ALTER TABLE buyer_users ADD COLUMN buyer_full_name VARCHAR(180);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='buyer_users' AND column_name='buyer_email') THEN
      ALTER TABLE buyer_users ADD COLUMN buyer_email VARCHAR(255);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='buyer_users' AND column_name='buyer_phone_number') THEN
      ALTER TABLE buyer_users ADD COLUMN buyer_phone_number VARCHAR(30);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='buyer_users' AND column_name='buyer_password_hash') THEN
      ALTER TABLE buyer_users ADD COLUMN buyer_password_hash VARCHAR(255);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='buyer_users' AND column_name='buyer_profile_image') THEN
      ALTER TABLE buyer_users ADD COLUMN buyer_profile_image TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='buyer_users' AND column_name='buyer_email_verified') THEN
      ALTER TABLE buyer_users ADD COLUMN buyer_email_verified BOOLEAN DEFAULT FALSE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='buyer_users' AND column_name='buyer_phone_verified') THEN
      ALTER TABLE buyer_users ADD COLUMN buyer_phone_verified BOOLEAN DEFAULT FALSE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='buyer_users' AND column_name='buyer_account_status') THEN
      ALTER TABLE buyer_users ADD COLUMN buyer_account_status VARCHAR(50) DEFAULT 'active';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='buyer_users' AND column_name='buyer_created_at') THEN
      ALTER TABLE buyer_users ADD COLUMN buyer_created_at TIMESTAMPTZ DEFAULT NOW();
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='buyer_users' AND column_name='buyer_updated_at') THEN
      ALTER TABLE buyer_users ADD COLUMN buyer_updated_at TIMESTAMPTZ DEFAULT NOW();
    END IF;

    -- Backfill
    UPDATE buyer_users SET
      buyer_id = COALESCE(buyer_id, user_id),
      buyer_full_name = COALESCE(buyer_full_name, full_name),
      buyer_email = COALESCE(buyer_email, email),
      buyer_phone_number = COALESCE(buyer_phone_number, phone),
      buyer_password_hash = COALESCE(buyer_password_hash, password),
      buyer_email_verified = COALESCE(buyer_email_verified, email_verified),
      buyer_phone_verified = COALESCE(buyer_phone_verified, phone_verified),
      buyer_created_at = COALESCE(buyer_created_at, created_at),
      buyer_updated_at = COALESCE(buyer_updated_at, updated_at);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_buyer_users_buyer_id ON buyer_users(buyer_id);
CREATE INDEX IF NOT EXISTS idx_buyer_users_buyer_email ON buyer_users(buyer_email);


-- ----------------------------------------------------------------------------
-- 3. BUYER ADDRESS (opentrade_buyer / neondb)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='buyer_address') THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='buyer_address' AND column_name='address_id') THEN
      ALTER TABLE buyer_address ADD COLUMN address_id BIGINT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='buyer_address' AND column_name='address_recipient_name') THEN
      ALTER TABLE buyer_address ADD COLUMN address_recipient_name VARCHAR(120);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='buyer_address' AND column_name='address_phone_number') THEN
      ALTER TABLE buyer_address ADD COLUMN address_phone_number VARCHAR(30);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='buyer_address' AND column_name='address_line_1') THEN
      ALTER TABLE buyer_address ADD COLUMN address_line_1 VARCHAR(255);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='buyer_address' AND column_name='address_line_2') THEN
      ALTER TABLE buyer_address ADD COLUMN address_line_2 VARCHAR(255);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='buyer_address' AND column_name='address_city') THEN
      ALTER TABLE buyer_address ADD COLUMN address_city VARCHAR(120);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='buyer_address' AND column_name='address_state') THEN
      ALTER TABLE buyer_address ADD COLUMN address_state VARCHAR(120);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='buyer_address' AND column_name='address_pin_code') THEN
      ALTER TABLE buyer_address ADD COLUMN address_pin_code VARCHAR(20);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='buyer_address' AND column_name='address_country') THEN
      ALTER TABLE buyer_address ADD COLUMN address_country VARCHAR(80);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='buyer_address' AND column_name='address_is_default') THEN
      ALTER TABLE buyer_address ADD COLUMN address_is_default BOOLEAN DEFAULT FALSE;
    END IF;

    -- Backfill
    UPDATE buyer_address SET
      address_id = COALESCE(address_id, id),
      address_recipient_name = COALESCE(address_recipient_name, full_name),
      address_phone_number = COALESCE(address_phone_number, phone),
      address_line_1 = COALESCE(address_line_1, address_line),
      address_city = COALESCE(address_city, city),
      address_state = COALESCE(address_state, state),
      address_pin_code = COALESCE(address_pin_code, pincode),
      address_country = COALESCE(address_country, country),
      address_is_default = COALESCE(address_is_default, is_default);
  END IF;
END $$;


-- ----------------------------------------------------------------------------
-- 4. ORDERS & ORDER ITEMS (opentrade_buyer / neondb)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='orders') THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='orders' AND column_name='delivery_id') THEN
      ALTER TABLE orders ADD COLUMN delivery_id VARCHAR(40);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='orders' AND column_name='order_status') THEN
      ALTER TABLE orders ADD COLUMN order_status VARCHAR(50);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='orders' AND column_name='order_total_amount') THEN
      ALTER TABLE orders ADD COLUMN order_total_amount DECIMAL(12, 2);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='orders' AND column_name='order_payment_status') THEN
      ALTER TABLE orders ADD COLUMN order_payment_status VARCHAR(50);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='orders' AND column_name='order_payment_method') THEN
      ALTER TABLE orders ADD COLUMN order_payment_method VARCHAR(30);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='orders' AND column_name='order_shipping_status') THEN
      ALTER TABLE orders ADD COLUMN order_shipping_status VARCHAR(30);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='orders' AND column_name='order_created_at') THEN
      ALTER TABLE orders ADD COLUMN order_created_at TIMESTAMPTZ DEFAULT NOW();
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='orders' AND column_name='order_updated_at') THEN
      ALTER TABLE orders ADD COLUMN order_updated_at TIMESTAMPTZ DEFAULT NOW();
    END IF;

    -- Backfill
    UPDATE orders SET
      delivery_id = COALESCE(delivery_id, assigned_delivery_agent_id),
      order_status = COALESCE(order_status, status),
      order_total_amount = COALESCE(order_total_amount, total_amount),
      order_payment_status = COALESCE(order_payment_status, payment_status),
      order_payment_method = COALESCE(order_payment_method, payment_method),
      order_shipping_status = COALESCE(order_shipping_status, delivery_status),
      order_created_at = COALESCE(order_created_at, created_at),
      order_updated_at = COALESCE(order_updated_at, updated_at);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='order_items') THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='order_items' AND column_name='order_item_name') THEN
      ALTER TABLE order_items ADD COLUMN order_item_name VARCHAR(255);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='order_items' AND column_name='order_item_quantity') THEN
      ALTER TABLE order_items ADD COLUMN order_item_quantity INT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='order_items' AND column_name='order_item_price') THEN
      ALTER TABLE order_items ADD COLUMN order_item_price DECIMAL(12, 2);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='order_items' AND column_name='order_item_total_amount') THEN
      ALTER TABLE order_items ADD COLUMN order_item_total_amount DECIMAL(12, 2);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='order_items' AND column_name='order_item_thumbnail') THEN
      ALTER TABLE order_items ADD COLUMN order_item_thumbnail VARCHAR(1024);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='order_items' AND column_name='order_item_currency') THEN
      ALTER TABLE order_items ADD COLUMN order_item_currency VARCHAR(3);
    END IF;

    -- Backfill
    UPDATE order_items SET
      order_item_name = COALESCE(order_item_name, title),
      order_item_quantity = COALESCE(order_item_quantity, quantity),
      order_item_price = COALESCE(order_item_price, price),
      order_item_total_amount = COALESCE(order_item_total_amount, total_price),
      order_item_thumbnail = COALESCE(order_item_thumbnail, thumbnail),
      order_item_currency = COALESCE(order_item_currency, currency);
  END IF;
END $$;


-- ----------------------------------------------------------------------------
-- 5. DELIVERY AGENTS (opentrade_delivery / server4 schema)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='delivery_agents') THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='delivery_agents' AND column_name='delivery_id') THEN
      ALTER TABLE delivery_agents ADD COLUMN delivery_id VARCHAR(40);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='delivery_agents' AND column_name='delivery_full_name') THEN
      ALTER TABLE delivery_agents ADD COLUMN delivery_full_name VARCHAR(180);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='delivery_agents' AND column_name='delivery_email') THEN
      ALTER TABLE delivery_agents ADD COLUMN delivery_email VARCHAR(255);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='delivery_agents' AND column_name='delivery_phone_number') THEN
      ALTER TABLE delivery_agents ADD COLUMN delivery_phone_number VARCHAR(30);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='delivery_agents' AND column_name='delivery_password_hash') THEN
      ALTER TABLE delivery_agents ADD COLUMN delivery_password_hash VARCHAR(255);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='delivery_agents' AND column_name='delivery_status') THEN
      ALTER TABLE delivery_agents ADD COLUMN delivery_status VARCHAR(20) DEFAULT 'active';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='delivery_agents' AND column_name='delivery_created_at') THEN
      ALTER TABLE delivery_agents ADD COLUMN delivery_created_at TIMESTAMPTZ DEFAULT NOW();
    END IF;

    -- Backfill
    UPDATE delivery_agents SET
      delivery_id = COALESCE(delivery_id, agent_id, id),
      delivery_full_name = COALESCE(delivery_full_name, name),
      delivery_email = COALESCE(delivery_email, email),
      delivery_phone_number = COALESCE(delivery_phone_number, phone),
      delivery_password_hash = COALESCE(delivery_password_hash, password_hash),
      delivery_status = COALESCE(delivery_status, status),
      delivery_created_at = COALESCE(delivery_created_at, created_at);
  END IF;
END $$;
