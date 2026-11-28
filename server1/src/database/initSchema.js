import { pgPool } from '../config/postgres.js';

const schemaSql = `
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'status_enum') THEN
    CREATE TYPE status_enum AS ENUM ('active', 'inactive', 'suspended', 'archived', 'draft');
  END IF;
END $$;

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ============================================================
-- SELLER USERS TABLE (Public Schema)
-- ============================================================

CREATE TABLE IF NOT EXISTS seller_users (
  user_id VARCHAR(32) PRIMARY KEY,
  seller_id VARCHAR(32),
  full_name VARCHAR(180) NOT NULL,
  email VARCHAR(180) UNIQUE NOT NULL,
  phone VARCHAR(30) UNIQUE,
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

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_users' AND column_name='seller_id') THEN
    ALTER TABLE seller_users ADD COLUMN seller_id VARCHAR(32);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_users' AND column_name='profile_photo_url') THEN
    ALTER TABLE seller_users ADD COLUMN profile_photo_url TEXT;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_users' AND column_name='date_of_birth') THEN
    ALTER TABLE seller_users ADD COLUMN date_of_birth DATE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_users' AND column_name='gender') THEN
    ALTER TABLE seller_users ADD COLUMN gender VARCHAR(40);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_users' AND column_name='nationality') THEN
    ALTER TABLE seller_users ADD COLUMN nationality VARCHAR(80);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_users' AND column_name='alternate_contact_number') THEN
    ALTER TABLE seller_users ADD COLUMN alternate_contact_number VARCHAR(30);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_users' AND column_name='short_bio') THEN
    ALTER TABLE seller_users ADD COLUMN short_bio TEXT;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_users' AND column_name='social_media_links') THEN
    ALTER TABLE seller_users ADD COLUMN social_media_links JSONB NOT NULL DEFAULT '[]'::jsonb;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_users' AND column_name='personal_address') THEN
    ALTER TABLE seller_users ADD COLUMN personal_address JSONB NOT NULL DEFAULT '{}'::jsonb;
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

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_users' AND column_name='status') THEN
    ALTER TABLE seller_users ADD COLUMN status VARCHAR(50) DEFAULT 'active';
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

  UPDATE seller_users SET
    seller_id = COALESCE(seller_id, user_id),
    seller_full_name = COALESCE(seller_full_name, full_name),
    seller_email = COALESCE(seller_email, email),
    seller_phone_number = COALESCE(seller_phone_number, phone),
    seller_password_hash = COALESCE(seller_password_hash, password_hash),
    seller_profile_image = COALESCE(seller_profile_image, profile_photo_url),
    seller_created_at = COALESCE(seller_created_at, created_at),
    seller_updated_at = COALESCE(seller_updated_at, updated_at),
    seller_verification_status = CASE WHEN email_verified = TRUE THEN 'verified' ELSE COALESCE(seller_verification_status, 'unverified') END;

  ALTER TABLE seller_users DROP CONSTRAINT IF EXISTS chk_seller_users_social_media_links_array;
  ALTER TABLE seller_users ADD CONSTRAINT chk_seller_users_social_media_links_array CHECK (jsonb_typeof(social_media_links) = 'array');

  ALTER TABLE seller_users DROP CONSTRAINT IF EXISTS chk_seller_users_personal_address_object;
  ALTER TABLE seller_users ADD CONSTRAINT chk_seller_users_personal_address_object CHECK (jsonb_typeof(personal_address) = 'object');
END $$;

CREATE INDEX IF NOT EXISTS idx_seller_users_email ON seller_users(email);
CREATE INDEX IF NOT EXISTS idx_seller_users_phone ON seller_users(phone);
CREATE INDEX IF NOT EXISTS idx_seller_users_seller_id ON seller_users(seller_id);

-- Performance Optimization GIN Indexing for JSONB Columns
CREATE INDEX IF NOT EXISTS idx_seller_users_personal_address_gin ON seller_users USING GIN (personal_address);

-- ============================================================
-- Trigger wiring for updated_at maintenance
-- ============================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_seller_users_updated_at') THEN
    CREATE TRIGGER trg_seller_users_updated_at
      BEFORE UPDATE ON seller_users
      FOR EACH ROW EXECUTE FUNCTION set_updated_at();
  END IF;
END $$;



CREATE TABLE IF NOT EXISTS seller_business_details (
  seller_id VARCHAR(32) PRIMARY KEY,
  business_detail JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_seller_business_details_business_detail_object
    CHECK (jsonb_typeof(business_detail) = 'object')
);

DO $$
DECLARE
  has_user_id BOOLEAN := FALSE;
  has_seller_pk BOOLEAN := FALSE;
  has_legacy_details_column BOOLEAN := FALSE;
  has_business_detail_column BOOLEAN := FALSE;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'seller_business_details'
      AND column_name = 'user_id'
  )
    INTO has_user_id;

  SELECT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON c.conrelid = t.oid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY (c.conkey)
    WHERE c.contype = 'p'
      AND n.nspname = 'public'
      AND t.relname = 'seller_business_details'
      AND a.attname = 'seller_id'
  )
    INTO has_seller_pk;

  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'seller_business_details'
      AND column_name = 'details'
  )
    INTO has_legacy_details_column;

  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'seller_business_details'
      AND column_name = 'business_detail'
  )
    INTO has_business_detail_column;

  IF has_legacy_details_column AND NOT has_business_detail_column THEN
    ALTER TABLE seller_business_details RENAME COLUMN details TO business_detail;
    has_legacy_details_column := FALSE;
    has_business_detail_column := TRUE;
  END IF;

  IF NOT has_business_detail_column THEN
    ALTER TABLE seller_business_details
      ADD COLUMN business_detail JSONB NOT NULL DEFAULT '{}'::jsonb;
    has_business_detail_column := TRUE;
  END IF;

  IF has_user_id OR NOT has_seller_pk THEN
    DROP TABLE IF EXISTS seller_business_details_rebuild;

    CREATE TABLE seller_business_details_rebuild (
      seller_id VARCHAR(32) PRIMARY KEY,
      business_detail JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CONSTRAINT chk_seller_business_details_business_detail_object
        CHECK (jsonb_typeof(business_detail) = 'object')
    );

    IF has_user_id THEN
      INSERT INTO seller_business_details_rebuild (seller_id, business_detail, created_at, updated_at)
      SELECT
        COALESCE(seller_id, user_id),
        COALESCE(business_detail, '{}'::jsonb),
        COALESCE(created_at, NOW()),
        COALESCE(updated_at, NOW())
      FROM seller_business_details
      WHERE COALESCE(seller_id, user_id) IS NOT NULL
      ON CONFLICT (seller_id)
      DO UPDATE SET
        business_detail = EXCLUDED.business_detail,
        updated_at = EXCLUDED.updated_at;
    ELSE
      INSERT INTO seller_business_details_rebuild (seller_id, business_detail, created_at, updated_at)
      SELECT
        seller_id,
        COALESCE(business_detail, '{}'::jsonb),
        COALESCE(created_at, NOW()),
        COALESCE(updated_at, NOW())
      FROM seller_business_details
      WHERE seller_id IS NOT NULL
      ON CONFLICT (seller_id)
      DO UPDATE SET
        business_detail = EXCLUDED.business_detail,
        updated_at = EXCLUDED.updated_at;
    END IF;

    DROP TABLE seller_business_details;
    ALTER TABLE seller_business_details_rebuild RENAME TO seller_business_details;
  END IF;

  ALTER TABLE seller_business_details
    DROP CONSTRAINT IF EXISTS chk_seller_business_details_details_object;

  ALTER TABLE seller_business_details
    DROP CONSTRAINT IF EXISTS chk_seller_business_details_business_detail_object;

  ALTER TABLE seller_business_details
    ADD CONSTRAINT chk_seller_business_details_business_detail_object
    CHECK (jsonb_typeof(business_detail) = 'object');
END $$;

-- Performance Optimization GIN Indexing for JSONB Columns
CREATE INDEX IF NOT EXISTS idx_seller_business_details_gin ON seller_business_details USING GIN (business_detail);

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
  CONSTRAINT chk_seller_payment_methods_bank1_account_type
    CHECK (bank1_account_type IS NULL OR bank1_account_type IN ('savings', 'current')),
  CONSTRAINT chk_seller_payment_methods_bank2_account_type
    CHECK (bank2_account_type IS NULL OR bank2_account_type IN ('savings', 'current'))
);

DO $$
DECLARE
  has_id BOOLEAN := FALSE;
  has_user_id BOOLEAN := FALSE;
  has_seller_pk BOOLEAN := FALSE;
  has_legacy_payment_details_column BOOLEAN := FALSE;
BEGIN
  ALTER TABLE IF EXISTS seller_payment_methods
    ADD COLUMN IF NOT EXISTS bank1_account_holder_name VARCHAR(140);

  ALTER TABLE IF EXISTS seller_payment_methods
    ADD COLUMN IF NOT EXISTS bank1_bank_name VARCHAR(140);

  ALTER TABLE IF EXISTS seller_payment_methods
    ADD COLUMN IF NOT EXISTS bank1_account_number VARCHAR(64);

  ALTER TABLE IF EXISTS seller_payment_methods
    ADD COLUMN IF NOT EXISTS bank1_ifsc_code VARCHAR(20);

  ALTER TABLE IF EXISTS seller_payment_methods
    ADD COLUMN IF NOT EXISTS bank1_branch_name VARCHAR(140);

  ALTER TABLE IF EXISTS seller_payment_methods
    ADD COLUMN IF NOT EXISTS bank1_account_type VARCHAR(40);

  ALTER TABLE IF EXISTS seller_payment_methods
    ADD COLUMN IF NOT EXISTS bank2_account_holder_name VARCHAR(140);

  ALTER TABLE IF EXISTS seller_payment_methods
    ADD COLUMN IF NOT EXISTS bank2_bank_name VARCHAR(140);

  ALTER TABLE IF EXISTS seller_payment_methods
    ADD COLUMN IF NOT EXISTS bank2_account_number VARCHAR(64);

  ALTER TABLE IF EXISTS seller_payment_methods
    ADD COLUMN IF NOT EXISTS bank2_ifsc_code VARCHAR(20);

  ALTER TABLE IF EXISTS seller_payment_methods
    ADD COLUMN IF NOT EXISTS bank2_branch_name VARCHAR(140);

  ALTER TABLE IF EXISTS seller_payment_methods
    ADD COLUMN IF NOT EXISTS bank2_account_type VARCHAR(40);

  ALTER TABLE IF EXISTS seller_payment_methods
    ADD COLUMN IF NOT EXISTS upi_id_holder_name VARCHAR(140);

  ALTER TABLE IF EXISTS seller_payment_methods
    ADD COLUMN IF NOT EXISTS upi_id VARCHAR(120);

  ALTER TABLE IF EXISTS seller_payment_methods
    ADD COLUMN IF NOT EXISTS upi_qr_code_image TEXT;

  ALTER TABLE IF EXISTS seller_payment_methods
    ADD COLUMN IF NOT EXISTS paypal_account_holder_name VARCHAR(140);

  ALTER TABLE IF EXISTS seller_payment_methods
    ADD COLUMN IF NOT EXISTS paypal_id VARCHAR(180);

  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'seller_payment_methods'
      AND column_name = 'id'
  )
    INTO has_id;

  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'seller_payment_methods'
      AND column_name = 'user_id'
  )
    INTO has_user_id;

  SELECT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON c.conrelid = t.oid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY (c.conkey)
    WHERE c.contype = 'p'
      AND n.nspname = 'public'
      AND t.relname = 'seller_payment_methods'
      AND a.attname = 'seller_id'
  )
    INTO has_seller_pk;

  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'seller_payment_methods'
      AND column_name = 'payment_details'
  )
    INTO has_legacy_payment_details_column;

  IF has_id OR has_user_id OR has_legacy_payment_details_column OR NOT has_seller_pk THEN
    DROP TABLE IF EXISTS seller_payment_methods_rebuild;

    CREATE TABLE seller_payment_methods_rebuild (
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
      CONSTRAINT chk_seller_payment_methods_bank1_account_type
        CHECK (bank1_account_type IS NULL OR bank1_account_type IN ('savings', 'current')),
      CONSTRAINT chk_seller_payment_methods_bank2_account_type
        CHECK (bank2_account_type IS NULL OR bank2_account_type IN ('savings', 'current'))
    );

    IF has_legacy_payment_details_column THEN
      IF has_user_id THEN
        INSERT INTO seller_payment_methods_rebuild (
          seller_id,
          bank1_account_holder_name,
          bank1_bank_name,
          bank1_account_number,
          bank1_ifsc_code,
          bank1_branch_name,
          bank1_account_type,
          bank2_account_holder_name,
          bank2_bank_name,
          bank2_account_number,
          bank2_ifsc_code,
          bank2_branch_name,
          bank2_account_type,
          upi_id_holder_name,
          upi_id,
          upi_qr_code_image,
          paypal_account_holder_name,
          paypal_id,
          created_at,
          updated_at
        )
        SELECT
          COALESCE(seller_id, user_id),
          NULLIF(COALESCE(payment_details->'bankAccounts'->0->>'accountHolderName', bank1_account_holder_name), ''),
          NULLIF(COALESCE(payment_details->'bankAccounts'->0->>'bankName', bank1_bank_name), ''),
          NULLIF(COALESCE(payment_details->'bankAccounts'->0->>'accountNumber', bank1_account_number), ''),
          NULLIF(COALESCE(payment_details->'bankAccounts'->0->>'ifscCode', bank1_ifsc_code), ''),
          NULLIF(COALESCE(payment_details->'bankAccounts'->0->>'branchName', bank1_branch_name), ''),
          NULLIF(COALESCE(payment_details->'bankAccounts'->0->>'accountType', bank1_account_type), ''),
          NULLIF(COALESCE(payment_details->'bankAccounts'->1->>'accountHolderName', bank2_account_holder_name), ''),
          NULLIF(COALESCE(payment_details->'bankAccounts'->1->>'bankName', bank2_bank_name), ''),
          NULLIF(COALESCE(payment_details->'bankAccounts'->1->>'accountNumber', bank2_account_number), ''),
          NULLIF(COALESCE(payment_details->'bankAccounts'->1->>'ifscCode', bank2_ifsc_code), ''),
          NULLIF(COALESCE(payment_details->'bankAccounts'->1->>'branchName', bank2_branch_name), ''),
          NULLIF(COALESCE(payment_details->'bankAccounts'->1->>'accountType', bank2_account_type), ''),
          NULLIF(COALESCE(payment_details->'upi'->>'idHolderName', upi_id_holder_name), ''),
          NULLIF(COALESCE(payment_details->'upi'->>'upiId', upi_id), ''),
          NULLIF(COALESCE(payment_details->'upi'->>'qrCodeImage', upi_qr_code_image), ''),
          NULLIF(COALESCE(payment_details->'paypal'->>'accountHolderName', paypal_account_holder_name), ''),
          NULLIF(COALESCE(payment_details->'paypal'->>'paypalId', paypal_id), ''),
          COALESCE(created_at, NOW()),
          COALESCE(updated_at, NOW())
        FROM seller_payment_methods
        WHERE COALESCE(seller_id, user_id) IS NOT NULL
        ON CONFLICT (seller_id)
        DO UPDATE SET
          bank1_account_holder_name = EXCLUDED.bank1_account_holder_name,
          bank1_bank_name = EXCLUDED.bank1_bank_name,
          bank1_account_number = EXCLUDED.bank1_account_number,
          bank1_ifsc_code = EXCLUDED.bank1_ifsc_code,
          bank1_branch_name = EXCLUDED.bank1_branch_name,
          bank1_account_type = EXCLUDED.bank1_account_type,
          bank2_account_holder_name = EXCLUDED.bank2_account_holder_name,
          bank2_bank_name = EXCLUDED.bank2_bank_name,
          bank2_account_number = EXCLUDED.bank2_account_number,
          bank2_ifsc_code = EXCLUDED.bank2_ifsc_code,
          bank2_branch_name = EXCLUDED.bank2_branch_name,
          bank2_account_type = EXCLUDED.bank2_account_type,
          upi_id_holder_name = EXCLUDED.upi_id_holder_name,
          upi_id = EXCLUDED.upi_id,
          upi_qr_code_image = EXCLUDED.upi_qr_code_image,
          paypal_account_holder_name = EXCLUDED.paypal_account_holder_name,
          paypal_id = EXCLUDED.paypal_id,
          updated_at = EXCLUDED.updated_at;
      ELSE
        INSERT INTO seller_payment_methods_rebuild (
          seller_id,
          bank1_account_holder_name,
          bank1_bank_name,
          bank1_account_number,
          bank1_ifsc_code,
          bank1_branch_name,
          bank1_account_type,
          bank2_account_holder_name,
          bank2_bank_name,
          bank2_account_number,
          bank2_ifsc_code,
          bank2_branch_name,
          bank2_account_type,
          upi_id_holder_name,
          upi_id,
          upi_qr_code_image,
          paypal_account_holder_name,
          paypal_id,
          created_at,
          updated_at
        )
        SELECT
          seller_id,
          NULLIF(COALESCE(payment_details->'bankAccounts'->0->>'accountHolderName', bank1_account_holder_name), ''),
          NULLIF(COALESCE(payment_details->'bankAccounts'->0->>'bankName', bank1_bank_name), ''),
          NULLIF(COALESCE(payment_details->'bankAccounts'->0->>'accountNumber', bank1_account_number), ''),
          NULLIF(COALESCE(payment_details->'bankAccounts'->0->>'ifscCode', bank1_ifsc_code), ''),
          NULLIF(COALESCE(payment_details->'bankAccounts'->0->>'branchName', bank1_branch_name), ''),
          NULLIF(COALESCE(payment_details->'bankAccounts'->0->>'accountType', bank1_account_type), ''),
          NULLIF(COALESCE(payment_details->'bankAccounts'->1->>'accountHolderName', bank2_account_holder_name), ''),
          NULLIF(COALESCE(payment_details->'bankAccounts'->1->>'bankName', bank2_bank_name), ''),
          NULLIF(COALESCE(payment_details->'bankAccounts'->1->>'accountNumber', bank2_account_number), ''),
          NULLIF(COALESCE(payment_details->'bankAccounts'->1->>'ifscCode', bank2_ifsc_code), ''),
          NULLIF(COALESCE(payment_details->'bankAccounts'->1->>'branchName', bank2_branch_name), ''),
          NULLIF(COALESCE(payment_details->'bankAccounts'->1->>'accountType', bank2_account_type), ''),
          NULLIF(COALESCE(payment_details->'upi'->>'idHolderName', upi_id_holder_name), ''),
          NULLIF(COALESCE(payment_details->'upi'->>'upiId', upi_id), ''),
          NULLIF(COALESCE(payment_details->'upi'->>'qrCodeImage', upi_qr_code_image), ''),
          NULLIF(COALESCE(payment_details->'paypal'->>'accountHolderName', paypal_account_holder_name), ''),
          NULLIF(COALESCE(payment_details->'paypal'->>'paypalId', paypal_id), ''),
          COALESCE(created_at, NOW()),
          COALESCE(updated_at, NOW())
        FROM seller_payment_methods
        WHERE seller_id IS NOT NULL
        ON CONFLICT (seller_id)
        DO UPDATE SET
          bank1_account_holder_name = EXCLUDED.bank1_account_holder_name,
          bank1_bank_name = EXCLUDED.bank1_bank_name,
          bank1_account_number = EXCLUDED.bank1_account_number,
          bank1_ifsc_code = EXCLUDED.bank1_ifsc_code,
          bank1_branch_name = EXCLUDED.bank1_branch_name,
          bank1_account_type = EXCLUDED.bank1_account_type,
          bank2_account_holder_name = EXCLUDED.bank2_account_holder_name,
          bank2_bank_name = EXCLUDED.bank2_bank_name,
          bank2_account_number = EXCLUDED.bank2_account_number,
          bank2_ifsc_code = EXCLUDED.bank2_ifsc_code,
          bank2_branch_name = EXCLUDED.bank2_branch_name,
          bank2_account_type = EXCLUDED.bank2_account_type,
          upi_id_holder_name = EXCLUDED.upi_id_holder_name,
          upi_id = EXCLUDED.upi_id,
          upi_qr_code_image = EXCLUDED.upi_qr_code_image,
          paypal_account_holder_name = EXCLUDED.paypal_account_holder_name,
          paypal_id = EXCLUDED.paypal_id,
          updated_at = EXCLUDED.updated_at;
      END IF;
    ELSE
      IF has_user_id THEN
        INSERT INTO seller_payment_methods_rebuild (
          seller_id,
          bank1_account_holder_name,
          bank1_bank_name,
          bank1_account_number,
          bank1_ifsc_code,
          bank1_branch_name,
          bank1_account_type,
          bank2_account_holder_name,
          bank2_bank_name,
          bank2_account_number,
          bank2_ifsc_code,
          bank2_branch_name,
          bank2_account_type,
          upi_id_holder_name,
          upi_id,
          upi_qr_code_image,
          paypal_account_holder_name,
          paypal_id,
          created_at,
          updated_at
        )
        SELECT
          COALESCE(seller_id, user_id),
          NULLIF(bank1_account_holder_name, ''),
          NULLIF(bank1_bank_name, ''),
          NULLIF(bank1_account_number, ''),
          NULLIF(bank1_ifsc_code, ''),
          NULLIF(bank1_branch_name, ''),
          NULLIF(bank1_account_type, ''),
          NULLIF(bank2_account_holder_name, ''),
          NULLIF(bank2_bank_name, ''),
          NULLIF(bank2_account_number, ''),
          NULLIF(bank2_ifsc_code, ''),
          NULLIF(bank2_branch_name, ''),
          NULLIF(bank2_account_type, ''),
          NULLIF(upi_id_holder_name, ''),
          NULLIF(upi_id, ''),
          NULLIF(upi_qr_code_image, ''),
          NULLIF(paypal_account_holder_name, ''),
          NULLIF(paypal_id, ''),
          COALESCE(created_at, NOW()),
          COALESCE(updated_at, NOW())
        FROM seller_payment_methods
        WHERE COALESCE(seller_id, user_id) IS NOT NULL
        ON CONFLICT (seller_id)
        DO UPDATE SET
          bank1_account_holder_name = EXCLUDED.bank1_account_holder_name,
          bank1_bank_name = EXCLUDED.bank1_bank_name,
          bank1_account_number = EXCLUDED.bank1_account_number,
          bank1_ifsc_code = EXCLUDED.bank1_ifsc_code,
          bank1_branch_name = EXCLUDED.bank1_branch_name,
          bank1_account_type = EXCLUDED.bank1_account_type,
          bank2_account_holder_name = EXCLUDED.bank2_account_holder_name,
          bank2_bank_name = EXCLUDED.bank2_bank_name,
          bank2_account_number = EXCLUDED.bank2_account_number,
          bank2_ifsc_code = EXCLUDED.bank2_ifsc_code,
          bank2_branch_name = EXCLUDED.bank2_branch_name,
          bank2_account_type = EXCLUDED.bank2_account_type,
          upi_id_holder_name = EXCLUDED.upi_id_holder_name,
          upi_id = EXCLUDED.upi_id,
          upi_qr_code_image = EXCLUDED.upi_qr_code_image,
          paypal_account_holder_name = EXCLUDED.paypal_account_holder_name,
          paypal_id = EXCLUDED.paypal_id,
          updated_at = EXCLUDED.updated_at;
      ELSE
        INSERT INTO seller_payment_methods_rebuild (
          seller_id,
          bank1_account_holder_name,
          bank1_bank_name,
          bank1_account_number,
          bank1_ifsc_code,
          bank1_branch_name,
          bank1_account_type,
          bank2_account_holder_name,
          bank2_bank_name,
          bank2_account_number,
          bank2_ifsc_code,
          bank2_branch_name,
          bank2_account_type,
          upi_id_holder_name,
          upi_id,
          upi_qr_code_image,
          paypal_account_holder_name,
          paypal_id,
          created_at,
          updated_at
        )
        SELECT
          seller_id,
          NULLIF(bank1_account_holder_name, ''),
          NULLIF(bank1_bank_name, ''),
          NULLIF(bank1_account_number, ''),
          NULLIF(bank1_ifsc_code, ''),
          NULLIF(bank1_branch_name, ''),
          NULLIF(bank1_account_type, ''),
          NULLIF(bank2_account_holder_name, ''),
          NULLIF(bank2_bank_name, ''),
          NULLIF(bank2_account_number, ''),
          NULLIF(bank2_ifsc_code, ''),
          NULLIF(bank2_branch_name, ''),
          NULLIF(bank2_account_type, ''),
          NULLIF(upi_id_holder_name, ''),
          NULLIF(upi_id, ''),
          NULLIF(upi_qr_code_image, ''),
          NULLIF(paypal_account_holder_name, ''),
          NULLIF(paypal_id, ''),
          COALESCE(created_at, NOW()),
          COALESCE(updated_at, NOW())
        FROM seller_payment_methods
        WHERE seller_id IS NOT NULL
        ON CONFLICT (seller_id)
        DO UPDATE SET
          bank1_account_holder_name = EXCLUDED.bank1_account_holder_name,
          bank1_bank_name = EXCLUDED.bank1_bank_name,
          bank1_account_number = EXCLUDED.bank1_account_number,
          bank1_ifsc_code = EXCLUDED.bank1_ifsc_code,
          bank1_branch_name = EXCLUDED.bank1_branch_name,
          bank1_account_type = EXCLUDED.bank1_account_type,
          bank2_account_holder_name = EXCLUDED.bank2_account_holder_name,
          bank2_bank_name = EXCLUDED.bank2_bank_name,
          bank2_account_number = EXCLUDED.bank2_account_number,
          bank2_ifsc_code = EXCLUDED.bank2_ifsc_code,
          bank2_branch_name = EXCLUDED.bank2_branch_name,
          bank2_account_type = EXCLUDED.bank2_account_type,
          upi_id_holder_name = EXCLUDED.upi_id_holder_name,
          upi_id = EXCLUDED.upi_id,
          upi_qr_code_image = EXCLUDED.upi_qr_code_image,
          paypal_account_holder_name = EXCLUDED.paypal_account_holder_name,
          paypal_id = EXCLUDED.paypal_id,
          updated_at = EXCLUDED.updated_at;
      END IF;
    END IF;

    DROP TABLE seller_payment_methods;
    ALTER TABLE seller_payment_methods_rebuild RENAME TO seller_payment_methods;
  END IF;

  ALTER TABLE seller_payment_methods
    DROP CONSTRAINT IF EXISTS chk_seller_payment_methods_payment_details_object;

  ALTER TABLE seller_payment_methods
    DROP CONSTRAINT IF EXISTS chk_seller_payment_methods_bank1_account_type;

  ALTER TABLE seller_payment_methods
    DROP CONSTRAINT IF EXISTS chk_seller_payment_methods_bank2_account_type;

  ALTER TABLE seller_payment_methods
    ADD CONSTRAINT chk_seller_payment_methods_bank1_account_type
    CHECK (bank1_account_type IS NULL OR bank1_account_type IN ('savings', 'current'));

  ALTER TABLE seller_payment_methods
    ADD CONSTRAINT chk_seller_payment_methods_bank2_account_type
    CHECK (bank2_account_type IS NULL OR bank2_account_type IN ('savings', 'current'));
END $$;

CREATE INDEX IF NOT EXISTS idx_seller_payment_methods_seller_id ON seller_payment_methods(seller_id);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'seller_users'
      AND column_name = 'payment_details'
  ) THEN
    INSERT INTO seller_payment_methods (
      seller_id,
      bank1_account_holder_name,
      bank1_bank_name,
      bank1_account_number,
      bank1_ifsc_code,
      bank1_branch_name,
      bank1_account_type,
      bank2_account_holder_name,
      bank2_bank_name,
      bank2_account_number,
      bank2_ifsc_code,
      bank2_branch_name,
      bank2_account_type,
      upi_id_holder_name,
      upi_id,
      upi_qr_code_image,
      paypal_account_holder_name,
      paypal_id
    )
    SELECT
      COALESCE(seller_id, user_id),
      NULLIF(payment_details->'bankAccounts'->0->>'accountHolderName', ''),
      NULLIF(payment_details->'bankAccounts'->0->>'bankName', ''),
      NULLIF(payment_details->'bankAccounts'->0->>'accountNumber', ''),
      NULLIF(payment_details->'bankAccounts'->0->>'ifscCode', ''),
      NULLIF(payment_details->'bankAccounts'->0->>'branchName', ''),
      NULLIF(payment_details->'bankAccounts'->0->>'accountType', ''),
      NULLIF(payment_details->'bankAccounts'->1->>'accountHolderName', ''),
      NULLIF(payment_details->'bankAccounts'->1->>'bankName', ''),
      NULLIF(payment_details->'bankAccounts'->1->>'accountNumber', ''),
      NULLIF(payment_details->'bankAccounts'->1->>'ifscCode', ''),
      NULLIF(payment_details->'bankAccounts'->1->>'branchName', ''),
      NULLIF(payment_details->'bankAccounts'->1->>'accountType', ''),
      NULLIF(payment_details->'upi'->>'idHolderName', ''),
      NULLIF(payment_details->'upi'->>'upiId', ''),
      NULLIF(payment_details->'upi'->>'qrCodeImage', ''),
      NULLIF(payment_details->'paypal'->>'accountHolderName', ''),
      NULLIF(payment_details->'paypal'->>'paypalId', '')
    FROM seller_users
    WHERE payment_details IS NOT NULL
      AND jsonb_typeof(payment_details) = 'object'
      AND payment_details <> '{}'::jsonb
    ON CONFLICT (seller_id)
    DO UPDATE SET
      bank1_account_holder_name = EXCLUDED.bank1_account_holder_name,
      bank1_bank_name = EXCLUDED.bank1_bank_name,
      bank1_account_number = EXCLUDED.bank1_account_number,
      bank1_ifsc_code = EXCLUDED.bank1_ifsc_code,
      bank1_branch_name = EXCLUDED.bank1_branch_name,
      bank1_account_type = EXCLUDED.bank1_account_type,
      bank2_account_holder_name = EXCLUDED.bank2_account_holder_name,
      bank2_bank_name = EXCLUDED.bank2_bank_name,
      bank2_account_number = EXCLUDED.bank2_account_number,
      bank2_ifsc_code = EXCLUDED.bank2_ifsc_code,
      bank2_branch_name = EXCLUDED.bank2_branch_name,
      bank2_account_type = EXCLUDED.bank2_account_type,
      upi_id_holder_name = EXCLUDED.upi_id_holder_name,
      upi_id = EXCLUDED.upi_id,
      upi_qr_code_image = EXCLUDED.upi_qr_code_image,
      paypal_account_holder_name = EXCLUDED.paypal_account_holder_name,
      paypal_id = EXCLUDED.paypal_id,
      updated_at = NOW();
  END IF;
END $$;

ALTER TABLE IF EXISTS seller_users
  DROP CONSTRAINT IF EXISTS chk_seller_users_payment_details_object;

ALTER TABLE IF EXISTS seller_users
  DROP COLUMN IF EXISTS payment_details;

UPDATE seller_users
SET profile_photo_url = NULL
WHERE profile_photo_url IS NOT NULL
  AND BTRIM(profile_photo_url) = '';

-- Seller dashboard relational retrieval shape:
-- identity.users u
-- LEFT JOIN account.seller_profiles sp ON sp.user_id = u.id
-- LEFT JOIN account.business_details bd ON bd.user_id = u.id
-- LEFT JOIN catalog.services s ON s.user_id = u.id
-- LEFT JOIN catalog.pricing_plans pp ON pp.service_id = s.id
-- LEFT JOIN catalog.packages p ON p.user_id = u.id
-- LEFT JOIN catalog.package_services ps ON ps.package_id = p.id

-- Financial module tables
CREATE TABLE IF NOT EXISTS seller_payout_requests (
  payout_id VARCHAR(40) PRIMARY KEY,
  seller_id VARCHAR(32) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending', -- pending, approved, paid, rejected
  payout_method VARCHAR(20) NOT NULL,            -- bank_transfer, upi, paypal
  payout_details JSONB NOT NULL DEFAULT '{}'::jsonb,
  admin_notes TEXT,
  reference_number VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS seller_transactions (
  transaction_id VARCHAR(40) PRIMARY KEY,
  seller_id VARCHAR(32) NOT NULL,
  amount DECIMAL(12,2) NOT NULL, -- positive for credits, negative for debits
  type VARCHAR(30) NOT NULL,      -- order_earnings, booking_earnings, payout, refund
  reference_id VARCHAR(50),       -- order_id, booking_id, payout_id
  status VARCHAR(20) NOT NULL DEFAULT 'completed', -- completed, pending, failed
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_transactions' AND column_name='seller_id') THEN
    ALTER TABLE seller_transactions ADD COLUMN seller_id VARCHAR(32);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_transactions' AND column_name='type') THEN
    ALTER TABLE seller_transactions ADD COLUMN type VARCHAR(30);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_seller_payout_requests_seller_id ON seller_payout_requests(seller_id);
CREATE INDEX IF NOT EXISTS idx_seller_payout_requests_seller_created ON seller_payout_requests(seller_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_seller_transactions_seller_id ON seller_transactions(seller_id);
CREATE INDEX IF NOT EXISTS idx_seller_transactions_seller_created ON seller_transactions(seller_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_seller_transactions_seller_status_amount ON seller_transactions(seller_id, status, amount);
CREATE INDEX IF NOT EXISTS idx_seller_transactions_type_ref ON seller_transactions(type, reference_id) WHERE reference_id IS NOT NULL;
`;

export const initializeSchema = async () => {
  const client = await pgPool.connect();
  try {
    // Use an advisory lock so concurrent processes (e.g. nodemon restarts)
    // don't race on DDL statements and produce "tuple concurrently updated".
    const lockResult = await client.query('SELECT pg_try_advisory_lock(987654321) AS acquired');
    const acquired = lockResult.rows[0]?.acquired;

    if (!acquired) {
      // Another instance is already running the migration — skip safely.
      return;
    }

    try {
      await client.query(schemaSql);
    } finally {
      await client.query('SELECT pg_advisory_unlock(987654321)');
    }
  } finally {
    client.release();
  }
};
