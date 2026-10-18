require('dotenv').config();
const { prisma } = require('../dist/config/db');

async function verify() {
  try {
    const orders = await prisma.order.findMany({
      take: 3,
      select: {
        order_id: true,
        order_number: true,
        order_status: true,
        order_total_amount: true,
        order_events: {
          take: 5,
          select: {
            event_id: true,
            new_status: true,
            actor_type: true,
            message: true,
            created_at: true,
          },
        },
      },
    });

    console.log('[Verification] Successfully queried orders via Prisma Client:');
    console.log(JSON.stringify(orders, null, 2));
    process.exit(0);
  } catch (err) {
    console.error('[Verification] Error:', err);
    process.exit(1);
  }
}

verify();
