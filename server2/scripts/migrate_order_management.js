require('dotenv').config();
const { prisma, pgPool } = require('../dist/config/db');

async function runOrderMigration() {
  try {
    console.log('[Migration] Connected to Neon PostgreSQL via custom resilient pool.');

    // 1. Add order_number and idempotency_key to orders table
    console.log('[Migration] Adding columns to orders table...');
    await prisma.$executeRawUnsafe(`
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_number VARCHAR(32);
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(100);
    `);
    await prisma.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS idx_orders_order_number ON orders (order_number);
    `);

    // 2. Create order_events table
    console.log('[Migration] Creating order_events table...');
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS order_events (
        event_id VARCHAR(36) PRIMARY KEY,
        order_id VARCHAR(36) NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
        previous_status VARCHAR(50),
        new_status VARCHAR(50) NOT NULL,
        changed_by VARCHAR(50),
        actor_type VARCHAR(30) NOT NULL DEFAULT 'system',
        message VARCHAR(500),
        metadata JSONB,
        created_at TIMESTAMPTZ(6) NOT NULL DEFAULT NOW()
      );
    `);
    await prisma.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS idx_order_events_order_id ON order_events (order_id);
    `);
    await prisma.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS idx_order_events_created_at ON order_events (created_at);
    `);

    // 3. Backfill order_number for existing orders
    console.log('[Migration] Backfilling order_number for existing orders...');
    const existingOrders = await prisma.$queryRawUnsafe(
      `SELECT order_id, order_status, order_created_at, order_number FROM orders ORDER BY order_created_at ASC`
    );

    for (const order of existingOrders) {
      if (!order.order_number) {
        const date = new Date(order.order_created_at || Date.now());
        const year = date.getFullYear();
        const hex = String(order.order_id).replace(/-/g, '').slice(0, 8).toUpperCase();
        const generatedOrderNumber = `OT-${year}-${hex}`;

        await prisma.$executeRawUnsafe(
          `UPDATE orders SET order_number = $1 WHERE order_id = $2`,
          generatedOrderNumber,
          order.order_id
        );
        console.log(`  Assigned order_number ${generatedOrderNumber} to order ${order.order_id}`);
      }

      // Check if order has events
      const events = await prisma.$queryRawUnsafe(
        `SELECT event_id FROM order_events WHERE order_id = $1 LIMIT 1`,
        order.order_id
      );

      if (events.length === 0) {
        const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const status = order.order_status || 'pending';
        await prisma.$executeRawUnsafe(
          `INSERT INTO order_events (event_id, order_id, previous_status, new_status, changed_by, actor_type, message, created_at)
           VALUES ($1, $2, NULL, $3, 'system', 'system', $4, $5)`,
          eventId,
          order.order_id,
          status,
          `Order registered with status: ${status}`,
          order.order_created_at || new Date()
        );
        console.log(`  Created initial event for order ${order.order_id}`);
      }
    }

    // 4. Create unique indexes on order_number and idempotency_key
    await prisma.$executeRawUnsafe(`
      CREATE UNIQUE INDEX IF NOT EXISTS uq_orders_order_number ON orders (order_number) WHERE order_number IS NOT NULL;
    `);
    await prisma.$executeRawUnsafe(`
      CREATE UNIQUE INDEX IF NOT EXISTS uq_orders_idempotency_key ON orders (idempotency_key) WHERE idempotency_key IS NOT NULL;
    `);

    console.log('[Migration] Order management schema migration completed successfully without data loss!');
    process.exit(0);
  } catch (err) {
    console.error('[Migration] Failed:', err);
    process.exit(1);
  }
}

runOrderMigration();
