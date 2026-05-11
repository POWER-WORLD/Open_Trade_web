import { query, queryOne } from '../../db/pool';
import { AppError } from '../../utils/appError';

export type DeliveryOrder = {
  order_id: string;
  buyer_id: string;
  shop_id: string | null;
  seller_id: string;
  total_amount: string;
  status: string;
  payment_status: string;
  delivery_status: string;
  address: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  items: Array<{ product_id: string; quantity: number; price: string; total_price: string }>;
};

type DeliveryOrderRow = Omit<DeliveryOrder, 'items'> & { items: string };

type OrderState = {
  order_id: string;
  delivery_status: string;
  status: string;
  otp?: string;
};

const DELIVERY_TRANSITIONS: Record<string, string[]> = {
  pending: ['out_for_delivery'],
  out_for_delivery: ['delivered'],
  delivered: [],
};

export const deliveryService = {
  async getAssignedOrders(agentDbId: number, page: number, limit: number) {
    const offset = (page - 1) * limit;

    const countRows = await query<{ total: string }>(
      'SELECT COUNT(*)::text AS total FROM orders WHERE assigned_delivery_agent_id = $1',
      [agentDbId],
    );
    const total = Number(countRows[0]?.total ?? 0);

    const rows = await query<DeliveryOrderRow>(
      `SELECT
        o.order_id,
        o.buyer_id,
        o.shop_id,
        o.seller_id,
        o.total_amount::text AS total_amount,
        o.status,
        o.payment_status,
        o.delivery_status,
        o.address,
        o.created_at,
        o.updated_at,
        b.full_name AS customer_name,
        b.email AS customer_email,
        b.phone AS customer_phone,
        COALESCE(
          json_agg(
            json_build_object(
              'product_id', oi.product_id,
              'quantity', oi.quantity,
              'price', oi.price::text,
              'total_price', oi.total_price::text
            )
          ) FILTER (WHERE oi.order_item_id IS NOT NULL),
          '[]'
        ) AS items
      FROM orders o
      LEFT JOIN order_items oi ON oi.order_id = o.order_id
      LEFT JOIN buyer_users b ON b.buyer_id = o.buyer_id
      WHERE o.assigned_delivery_agent_id = $1
      GROUP BY o.order_id, b.full_name, b.email, b.phone
      ORDER BY o.created_at DESC
      LIMIT $2 OFFSET $3`,
      [agentDbId, limit, offset],
    );

    const items = rows.map((row) => ({
      ...row,
      items: Array.isArray(row.items) ? row.items : JSON.parse(row.items || '[]'),
    })) as DeliveryOrder[];

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },

  async updateOrderStatus(agentDbId: number, orderId: string, nextStatus: string, otp?: string, notes?: string) {
    const current = await queryOne<OrderState>(
      'SELECT order_id, delivery_status, status, otp FROM orders WHERE order_id = $1 AND assigned_delivery_agent_id = $2',
      [orderId, agentDbId],
    );

    if (!current) {
      throw new AppError(404, 'Order not found for this agent.');
    }

    if (current.delivery_status === nextStatus) {
      throw new AppError(409, 'Order is already in that status.');
    }

    if (current.delivery_status === 'delivered') {
      throw new AppError(409, 'Order has already been delivered.');
    }

    const allowed = DELIVERY_TRANSITIONS[current.delivery_status] || [];
    if (!allowed.includes(nextStatus)) {
      throw new AppError(400, 'Invalid status transition.');
    }

    if (nextStatus === 'delivered') {
      if (!otp || otp !== current.otp) {
        throw new AppError(400, 'Invalid or missing OTP.');
      }
    }

    const statusValue = nextStatus === 'delivered' ? 'delivered' : 'out_for_delivery';

    const updated = await queryOne<DeliveryOrderRow>(
      `UPDATE orders
       SET delivery_status = $1,
           status = $2,
           delivery_notes = COALESCE($5, delivery_notes),
           updated_at = NOW()
       WHERE order_id = $3 AND assigned_delivery_agent_id = $4
       RETURNING order_id, buyer_id, shop_id, seller_id, total_amount::text AS total_amount,
                 status, payment_status, delivery_status, address, created_at, updated_at`,
      [nextStatus, statusValue, orderId, agentDbId, notes || null],
    );

    if (!updated) {
      throw new AppError(404, 'Order not found for this agent.');
    }

    return updated;
  },
};
