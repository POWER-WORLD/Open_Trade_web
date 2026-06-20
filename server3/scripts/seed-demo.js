const dotenv = require('dotenv');
const bcrypt = require('bcrypt');
const { Pool } = require('pg');

dotenv.config();

const DATABASE_URL = process.env.DELIVERY_NEON_DATABASE_URL || process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('DELIVERY_NEON_DATABASE_URL or DATABASE_URL is required in server3/.env');
  process.exit(1);
}

const pool = new Pool({ connectionString: DATABASE_URL });

const DEMO = {
  delivery: {
    agentId: 'DELIV-1001',
    name: 'Ravi Delivery',
    email: 'delivery.demo@openedtrade.local',
    phone: '5550002001',
    password: 'Delivery@123',
  },
  operator: {
    operatorId: 'OPER-2001',
    name: 'Sana Operator',
    email: 'operator.demo@openedtrade.local',
    phone: '5550003001',
    password: 'Service@123',
  },
  buyer: {
    userId: 'USR-DEMO-0001',
    buyerId: 'BUYER-DEMO-0001',
    name: 'Demo Buyer',
    email: 'buyer.demo@openedtrade.local',
    phone: '5550001001',
    password: 'demo-password',
  },
  order: {
    orderId: '11111111-1111-1111-1111-111111111111',
    itemId: '22222222-2222-2222-2222-222222222222',
  },
  booking: {
    bookingId: '33333333-3333-3333-3333-333333333333',
  },
};

async function seed() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const deliveryHash = await bcrypt.hash(DEMO.delivery.password, 10);
    const operatorHash = await bcrypt.hash(DEMO.operator.password, 10);

    const deliveryResult = await client.query(
      `INSERT INTO delivery_agents (agent_id, name, email, phone, password_hash, status)
       VALUES ($1, $2, $3, $4, $5, 'active')
       ON CONFLICT (agent_id)
       DO UPDATE SET name = EXCLUDED.name,
                     email = EXCLUDED.email,
                     phone = EXCLUDED.phone,
                     password_hash = EXCLUDED.password_hash,
                     status = EXCLUDED.status
       RETURNING id, agent_id`,
      [DEMO.delivery.agentId, DEMO.delivery.name, DEMO.delivery.email, DEMO.delivery.phone, deliveryHash],
    );

    const operatorResult = await client.query(
      `INSERT INTO service_operators (operator_id, name, email, phone, password_hash, status)
       VALUES ($1, $2, $3, $4, $5, 'active')
       ON CONFLICT (operator_id)
       DO UPDATE SET name = EXCLUDED.name,
                     email = EXCLUDED.email,
                     phone = EXCLUDED.phone,
                     password_hash = EXCLUDED.password_hash,
                     status = EXCLUDED.status
       RETURNING id, operator_id`,
      [DEMO.operator.operatorId, DEMO.operator.name, DEMO.operator.email, DEMO.operator.phone, operatorHash],
    );

    const deliveryAgentId = deliveryResult.rows[0].id;
    const operatorId = operatorResult.rows[0].id;

    const buyerExisting = await client.query(
      'SELECT buyer_id FROM buyer_users WHERE buyer_id = $1 OR email = $2 LIMIT 1',
      [DEMO.buyer.buyerId, DEMO.buyer.email],
    );

    if (buyerExisting.rows.length === 0) {
      await client.query(
        `INSERT INTO buyer_users (user_id, buyer_id, full_name, email, phone, password, email_verified, phone_verified)
         VALUES ($1, $2, $3, $4, $5, $6, false, false)`,
        [
          DEMO.buyer.userId,
          DEMO.buyer.buyerId,
          DEMO.buyer.name,
          DEMO.buyer.email,
          DEMO.buyer.phone,
          DEMO.buyer.password,
        ],
      );
    }

    const address = {
      full_name: DEMO.buyer.name,
      phone: DEMO.buyer.phone,
      address_line: '120 Market Street',
      city: 'Pune',
      state: 'MH',
      pincode: '411001',
      country: 'India',
    };

    const orderCheck = await client.query('SELECT order_id FROM orders WHERE order_id = $1', [DEMO.order.orderId]);
    if (orderCheck.rows.length === 0) {
      await client.query(
        `INSERT INTO orders (
          order_id, buyer_id, seller_id, shop_id, total_amount, status, payment_status,
          address, assigned_delivery_agent_id, delivery_status
        ) VALUES ($1, $2, $3, $4, $5, 'pending', 'paid', $6, $7, 'pending')`,
        [
          DEMO.order.orderId,
          DEMO.buyer.buyerId,
          'SELLER-DEMO-01',
          'SHOP-DEMO-01',
          249.5,
          JSON.stringify(address),
          deliveryAgentId,
        ],
      );
    } else {
      await client.query(
        `UPDATE orders
         SET assigned_delivery_agent_id = $1,
             delivery_status = 'pending',
             status = 'pending',
             payment_status = 'paid',
             address = $2,
             updated_at = NOW()
         WHERE order_id = $3`,
        [deliveryAgentId, JSON.stringify(address), DEMO.order.orderId],
      );
    }

    await client.query(
      `INSERT INTO order_items (order_item_id, order_id, product_id, quantity, price, total_price)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (order_item_id) DO NOTHING`,
      [DEMO.order.itemId, DEMO.order.orderId, 'PROD-DEMO-01', 1, 249.5, 249.5],
    );

    const bookingCheck = await client.query('SELECT booking_id FROM bookings WHERE booking_id = $1', [DEMO.booking.bookingId]);
    if (bookingCheck.rows.length === 0) {
      await client.query(
        `INSERT INTO bookings (
          booking_id, buyer_id, provider_id, service_id, booking_date, time_slot, price,
          status, payment_status, notes, assigned_operator_id, completion_status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending', 'paid', $8, $9, 'pending')`,
        [
          DEMO.booking.bookingId,
          DEMO.buyer.buyerId,
          'PROVIDER-DEMO-01',
          'SERVICE-DEMO-01',
          '2026-05-05',
          '10:00-11:00',
          120.0,
          'Demo booking for service completion testing.',
          operatorId,
        ],
      );
    } else {
      await client.query(
        `UPDATE bookings
         SET assigned_operator_id = $1,
             completion_status = 'pending',
             status = 'pending',
             payment_status = 'paid',
             notes = $2,
             updated_at = NOW()
         WHERE booking_id = $3`,
        [operatorId, 'Demo booking for service completion testing.', DEMO.booking.bookingId],
      );
    }

    await client.query('COMMIT');

    console.log('Seed complete. Demo credentials:');
    console.log(`Delivery agent ID: ${DEMO.delivery.agentId}`);
    console.log(`Delivery password: ${DEMO.delivery.password}`);
    console.log(`Service operator ID: ${DEMO.operator.operatorId}`);
    console.log(`Service operator password: ${DEMO.operator.password}`);
    console.log(`Order ID: ${DEMO.order.orderId}`);
    console.log(`Booking ID: ${DEMO.booking.bookingId}`);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', error.message);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch(() => process.exit(1));
