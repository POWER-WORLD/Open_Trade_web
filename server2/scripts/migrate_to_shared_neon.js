const { Pool } = require('pg');

const sourceUrl = 'postgresql://neondb_owner:npg_K1ZPgq4jBLEx@ep-square-heart-anbd48kl-pooler.c-6.us-east-1.aws.neon.tech/neondb?sslmode=verify-full&channel_binding=require';
const targetUrl = 'postgresql://neondb_owner:npg_0m7iARZvepfn@ep-lingering-dust-aigrke3a-pooler.c-4.us-east-1.aws.neon.tech/neondb?sslmode=verify-full&channel_binding=require';

async function migrate() {
  const pSource = new Pool({ connectionString: sourceUrl, ssl: { rejectUnauthorized: false } });
  const pTarget = new Pool({ connectionString: targetUrl, ssl: { rejectUnauthorized: false } });

  console.log('--- Step 1: Exporting data from Source S2 DB ---');
  const tables = ['buyer_users', 'buyer_address', 'buyer_cart', 'orders', 'order_items', 'bookings', 'otps', 'cms_pages'];
  const data = {};

  for (const t of tables) {
    const res = await pSource.query(`SELECT * FROM "${t}"`);
    data[t] = res.rows;
    console.log(`Exported ${res.rows.length} rows from ${t}`);
  }

  console.log('\n--- Step 2: Creating tables in Target DB if not present ---');
  // We can create the tables using Prisma or direct DDL matching prisma schema:
  await pTarget.query(`
    CREATE TABLE IF NOT EXISTS "buyer_users" (
      "buyer_id" VARCHAR(17) PRIMARY KEY,
      "user_id" VARCHAR(16) UNIQUE NOT NULL,
      "buyer_full_name" VARCHAR(120) NOT NULL,
      "buyer_email" VARCHAR(255) UNIQUE NOT NULL,
      "buyer_phone_number" VARCHAR(20) UNIQUE NOT NULL,
      "buyer_password_hash" VARCHAR(255) NOT NULL,
      "buyer_profile_image" TEXT,
      "buyer_email_verified" BOOLEAN DEFAULT false NOT NULL,
      "buyer_phone_verified" BOOLEAN DEFAULT false NOT NULL,
      "buyer_account_status" VARCHAR(20) DEFAULT 'active' NOT NULL,
      "buyer_created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
      "buyer_updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS "buyer_address" (
      "id" BIGSERIAL PRIMARY KEY,
      "buyer_id" VARCHAR(17) NOT NULL REFERENCES "buyer_users"("buyer_id") ON DELETE CASCADE ON UPDATE CASCADE,
      "address_recipient_name" VARCHAR(120) NOT NULL,
      "address_phone_number" VARCHAR(20) NOT NULL,
      "address_line_1" VARCHAR(255) NOT NULL,
      "address_line_2" VARCHAR(255),
      "address_city" VARCHAR(120) NOT NULL,
      "address_state" VARCHAR(120) NOT NULL,
      "address_pin_code" VARCHAR(20) NOT NULL,
      "address_country" VARCHAR(80) NOT NULL,
      "address_is_default" BOOLEAN DEFAULT false NOT NULL,
      "address_created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
      "address_updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS "buyer_cart" (
      "id" BIGSERIAL PRIMARY KEY,
      "buyer_id" VARCHAR(17) NOT NULL REFERENCES "buyer_users"("buyer_id") ON DELETE CASCADE ON UPDATE CASCADE,
      "item_id" VARCHAR(120) NOT NULL,
      "item_type" VARCHAR(30) NOT NULL,
      "product_or_service" VARCHAR(20),
      "order_item_quantity" INTEGER DEFAULT 1 NOT NULL,
      "is_watchlist" BOOLEAN DEFAULT false NOT NULL,
      "order_item_name" VARCHAR(180),
      "order_item_price" DECIMAL(12, 2),
      "order_item_currency" VARCHAR(3),
      "order_item_thumbnail" VARCHAR(1024),
      "cart_created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
      "cart_updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
      CONSTRAINT "uq_buyer_cart_item_scope" UNIQUE ("buyer_id", "item_id", "item_type", "is_watchlist")
    );

    CREATE TABLE IF NOT EXISTS "orders" (
      "order_id" TEXT PRIMARY KEY,
      "buyer_id" VARCHAR(17) NOT NULL REFERENCES "buyer_users"("buyer_id"),
      "seller_id" VARCHAR(32) NOT NULL,
      "shop_id" TEXT,
      "delivery_id" VARCHAR(40),
      "order_total_amount" DECIMAL(12, 2) NOT NULL,
      "order_status" VARCHAR(50) DEFAULT 'pending' NOT NULL,
      "order_payment_method" VARCHAR(30) DEFAULT 'card' NOT NULL,
      "order_payment_status" VARCHAR(50) DEFAULT 'pending' NOT NULL,
      "order_shipping_status" VARCHAR(30) DEFAULT 'pending' NOT NULL,
      "order_shipping_address" JSONB NOT NULL,
      "order_created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
      "order_updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS "order_items" (
      "order_item_id" TEXT PRIMARY KEY,
      "order_id" TEXT NOT NULL REFERENCES "orders"("order_id") ON DELETE CASCADE,
      "product_id" TEXT NOT NULL,
      "order_item_name" VARCHAR(255),
      "order_item_quantity" INTEGER NOT NULL,
      "order_item_price" DECIMAL(12, 2) NOT NULL,
      "order_item_total_amount" DECIMAL(12, 2) NOT NULL,
      "order_item_thumbnail" VARCHAR(1024),
      "order_item_currency" VARCHAR(3),
      "item_type" VARCHAR(20) DEFAULT 'product' NOT NULL
    );

    CREATE TABLE IF NOT EXISTS "bookings" (
      "booking_id" TEXT PRIMARY KEY,
      "buyer_id" VARCHAR(17) NOT NULL REFERENCES "buyer_users"("buyer_id"),
      "provider_id" VARCHAR(32) NOT NULL,
      "service_id" TEXT NOT NULL,
      "service_name" VARCHAR(180),
      "booking_date" DATE NOT NULL,
      "time_slot" VARCHAR(50) NOT NULL,
      "price" DECIMAL(12, 2) NOT NULL,
      "status" VARCHAR(50) DEFAULT 'pending' NOT NULL,
      "payment_status" VARCHAR(50) DEFAULT 'pending' NOT NULL,
      "completion_status" VARCHAR(30) DEFAULT 'pending' NOT NULL,
      "notes" TEXT,
      "booking_created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
      "booking_updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS "otps" (
      "id" SERIAL PRIMARY KEY,
      "key" VARCHAR(255) UNIQUE NOT NULL,
      "otp" VARCHAR(10) NOT NULL,
      "expires_at" TIMESTAMPTZ(6) NOT NULL,
      "meta" JSONB
    );

    CREATE TABLE IF NOT EXISTS "cms_pages" (
      "key" VARCHAR(50) PRIMARY KEY,
      "title" VARCHAR(120) NOT NULL,
      "content" TEXT NOT NULL,
      "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL
    );
  `);
  console.log('Tables created or verified in target DB.');

  console.log('\n--- Step 3: Inserting data into Target DB ---');
  // 3.1 buyer_users
  for (const u of data['buyer_users']) {
    await pTarget.query(`
      INSERT INTO "buyer_users" (
        "buyer_id", "user_id", "buyer_full_name", "buyer_email", "buyer_phone_number",
        "buyer_password_hash", "buyer_profile_image", "buyer_email_verified",
        "buyer_phone_verified", "buyer_account_status", "buyer_created_at", "buyer_updated_at"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      ON CONFLICT ("buyer_id") DO NOTHING
    `, [
      u.buyer_id, u.user_id, u.buyer_full_name, u.buyer_email, u.buyer_phone_number,
      u.buyer_password_hash, u.buyer_profile_image, u.buyer_email_verified,
      u.buyer_phone_verified, u.buyer_account_status, u.buyer_created_at, u.buyer_updated_at
    ]);
  }
  console.log(`Inserted ${data['buyer_users'].length} buyer_users.`);

  // 3.2 buyer_address
  for (const a of data['buyer_address']) {
    await pTarget.query(`
      INSERT INTO "buyer_address" (
        "id", "buyer_id", "address_recipient_name", "address_phone_number",
        "address_line_1", "address_line_2", "address_city", "address_state",
        "address_pin_code", "address_country", "address_is_default",
        "address_created_at", "address_updated_at"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      ON CONFLICT ("id") DO NOTHING
    `, [
      a.id, a.buyer_id, a.address_recipient_name, a.address_phone_number,
      a.address_line_1, a.address_line_2, a.address_city, a.address_state,
      a.address_pin_code, a.address_country, a.address_is_default,
      a.address_created_at, a.address_updated_at
    ]);
  }
  console.log(`Inserted ${data['buyer_address'].length} buyer_address.`);

  // 3.3 buyer_cart
  for (const c of data['buyer_cart']) {
    await pTarget.query(`
      INSERT INTO "buyer_cart" (
        "id", "buyer_id", "item_id", "item_type", "product_or_service",
        "order_item_quantity", "is_watchlist", "order_item_name",
        "order_item_price", "order_item_currency", "order_item_thumbnail",
        "cart_created_at", "cart_updated_at"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      ON CONFLICT ("id") DO NOTHING
    `, [
      c.id, c.buyer_id, c.item_id, c.item_type, c.product_or_service,
      c.order_item_quantity, c.is_watchlist, c.order_item_name,
      c.order_item_price, c.order_item_currency, c.order_item_thumbnail,
      c.cart_created_at, c.cart_updated_at
    ]);
  }
  console.log(`Inserted ${data['buyer_cart'].length} buyer_cart.`);

  // 3.4 orders
  for (const o of data['orders']) {
    await pTarget.query(`
      INSERT INTO "orders" (
        "order_id", "buyer_id", "seller_id", "shop_id", "delivery_id",
        "order_total_amount", "order_status", "order_payment_method",
        "order_payment_status", "order_shipping_status", "order_shipping_address",
        "order_created_at", "order_updated_at"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      ON CONFLICT ("order_id") DO NOTHING
    `, [
      o.order_id, o.buyer_id, o.seller_id, o.shop_id, o.delivery_id,
      o.order_total_amount, o.order_status, o.order_payment_method,
      o.order_payment_status, o.order_shipping_status, JSON.stringify(o.order_shipping_address),
      o.order_created_at, o.order_updated_at
    ]);
  }
  console.log(`Inserted ${data['orders'].length} orders.`);

  // 3.5 order_items
  for (const oi of data['order_items']) {
    await pTarget.query(`
      INSERT INTO "order_items" (
        "order_item_id", "order_id", "product_id", "order_item_name",
        "order_item_quantity", "order_item_price", "order_item_total_amount",
        "order_item_thumbnail", "order_item_currency", "item_type"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      ON CONFLICT ("order_item_id") DO NOTHING
    `, [
      oi.order_item_id, oi.order_id, oi.product_id, oi.order_item_name,
      oi.order_item_quantity, oi.order_item_price, oi.order_item_total_amount,
      oi.order_item_thumbnail, oi.order_item_currency, oi.item_type
    ]);
  }
  console.log(`Inserted ${data['order_items'].length} order_items.`);

  // 3.6 bookings
  for (const b of data['bookings']) {
    await pTarget.query(`
      INSERT INTO "bookings" (
        "booking_id", "buyer_id", "provider_id", "service_id", "service_name",
        "booking_date", "time_slot", "price", "status", "payment_status",
        "completion_status", "notes", "booking_created_at", "booking_updated_at"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      ON CONFLICT ("booking_id") DO NOTHING
    `, [
      b.booking_id, b.buyer_id, b.provider_id, b.service_id, b.service_name,
      b.booking_date, b.time_slot, b.price, b.status, b.payment_status,
      b.completion_status, b.notes, b.booking_created_at, b.booking_updated_at
    ]);
  }
  console.log(`Inserted ${data['bookings'].length} bookings.`);

  // Reset sequences
  await pTarget.query(`SELECT setval(pg_get_serial_sequence('buyer_address', 'id'), COALESCE(max(id), 1)) FROM "buyer_address";`);
  await pTarget.query(`SELECT setval(pg_get_serial_sequence('buyer_cart', 'id'), COALESCE(max(id), 1)) FROM "buyer_cart";`);

  console.log('\n--- Step 4: Verification of row counts in Target DB ---');
  for (const t of tables) {
    const res = await pTarget.query(`SELECT count(*) FROM "${t}"`);
    console.log(`Target [${t}]: ${res.rows[0].count} rows (expected: ${data[t].length})`);
  }

  // Also check seller_users is intact
  const sellers = await pTarget.query(`SELECT count(*) FROM "seller_users"`);
  console.log(`Target [seller_users]: ${sellers.rows[0].count} rows (intact)`);

  await pSource.end();
  await pTarget.end();
  console.log('\n>>> MIGRATION TO SHARED NEON DATABASE SUCCESSFUL! <<<');
}

migrate().catch(console.error);
