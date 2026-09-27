import { query, queryOne } from '../../db/pool';
import { AppError } from '../../utils/appError';

type DeliveryOrderRow = {
  order_id: string;
  buyer_id: string;
  shop_id: string | null;
  seller_id: string | null;
  total_amount: string;
  status: string;
  payment_status: string;
  delivery_status: string;
  payment_type: string | null;
  cod_amount: string | null;
  cod_collected_amount: string | null;
  delivery_distance_km: string | null;
  estimated_time_minutes: number | null;
  priority: string | null;
  address: Record<string, unknown> | null;
  pickup_location: Record<string, unknown> | null;
  proof_photo_url: string | null;
  proof_signature_name: string | null;
  proof_notes: string | null;
  customer_rating: number | null;
  created_at: string;
  updated_at: string;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  items: string;
};

type DeliveryStatusLogRow = {
  status: string;
  created_at: string;
  notes: string | null;
};

type OrderState = {
  order_id: string;
  delivery_status: string;
  status: string;
  otp?: string;
  payment_type?: string | null;
  cod_amount?: string | null;
};

const DELIVERY_FLOW = [
  'placed',
  'confirmed',
  'packed',
  'assigned',
  'accepted',
  'picked_up',
  'out_for_delivery',
  'reached_location',
  'delivered',
  'rejected',
  'failed',
];

const DELIVERY_TRANSITIONS: Record<string, string[]> = {
  pending: ['assigned'],
  placed: ['confirmed'],
  confirmed: ['packed'],
  packed: ['assigned'],
  assigned: ['accepted', 'rejected'],
  accepted: ['picked_up', 'rejected'],
  picked_up: ['out_for_delivery'],
  out_for_delivery: ['reached_location', 'failed'],
  reached_location: ['delivered', 'failed'],
  delivered: [],
  rejected: [],
  failed: ['out_for_delivery'],
};

function normalizeAddress(address: Record<string, unknown> | null) {
  const safe = address || {};
  return {
    line1: String(safe.addressLine || safe.line1 || safe.address_line || ''),
    line2: String(safe.line2 || safe.addressLine2 || ''),
    city: String(safe.city || ''),
    state: String(safe.state || ''),
    postalCode: String(safe.pincode || safe.postalCode || ''),
    country: String(safe.country || ''),
    latitude: safe.latitude ? Number(safe.latitude) : undefined,
    longitude: safe.longitude ? Number(safe.longitude) : undefined,
  };
}

function normalizePickup(pickup: Record<string, unknown> | null) {
  if (!pickup) {
    return null;
  }
  return {
    label: String(pickup.label || 'Warehouse'),
    address: String(pickup.address || ''),
    latitude: pickup.latitude ? Number(pickup.latitude) : undefined,
    longitude: pickup.longitude ? Number(pickup.longitude) : undefined,
  };
}

function buildTimeline(currentStatus: string, logs: DeliveryStatusLogRow[]) {
  const logMap = new Map<string, DeliveryStatusLogRow>();
  for (const log of logs) {
    if (!logMap.has(log.status)) {
      logMap.set(log.status, log);
    }
  }
  const currentIndex = DELIVERY_FLOW.indexOf(currentStatus);
  return DELIVERY_FLOW.map((status, index) => {
    const log = logMap.get(status);
    return {
      status,
      label: status,
      timestamp: log ? log.created_at : null,
      completed: index <= currentIndex,
    };
  });
}

function mapOrderSummary(row: DeliveryOrderRow) {
  const statusValue = row.delivery_status === 'pending' ? 'assigned' : row.delivery_status;
  const address = normalizeAddress(row.address);
  const pickupLocation = normalizePickup(row.pickup_location);
  const codAmount = Number(row.cod_amount ?? 0);
  const totalAmount = Number(row.total_amount ?? 0);
  const paymentType = (row.payment_type ?? 'prepaid') as any;

  return {
    order_id: row.order_id,
    orderId: row.order_id,
    buyer_id: row.buyer_id,
    buyer_full_name: row.customer_name ?? 'Customer',
    buyerName: row.customer_name ?? 'Customer',
    buyer_phone_number: row.customer_phone,
    buyerPhone: row.customer_phone,
    delivery_address: address,
    deliveryAddress: address,
    pickup_location: pickupLocation,
    pickupLocation: pickupLocation,
    delivery_status: statusValue,
    order_status: statusValue,
    status: statusValue,
    payment_method: paymentType,
    paymentType,
    order_total_amount: totalAmount,
    cod_amount: codAmount,
    codAmount,
    delivery_distance_km: row.delivery_distance_km ? Number(row.delivery_distance_km) : null,
    distanceKm: row.delivery_distance_km ? Number(row.delivery_distance_km) : null,
    delivery_estimated_time_minutes: row.estimated_time_minutes ?? null,
    etaMinutes: row.estimated_time_minutes ?? null,
    priority: (row.priority ?? 'medium') as any,
    order_created_at: row.created_at,
    createdAt: row.created_at,
    order_updated_at: row.updated_at,
    updatedAt: row.updated_at,
  };
}

function mapOrderDetail(row: DeliveryOrderRow, logs: DeliveryStatusLogRow[]) {
  const statusValue = row.delivery_status === 'pending' ? 'assigned' : row.delivery_status;
  const items = Array.isArray(row.items) ? row.items : JSON.parse(row.items || '[]');
  const codAmount = Number(row.cod_amount ?? 0);
  const collectedAmount = Number(row.cod_collected_amount ?? 0);
  const settlementStatus = collectedAmount >= codAmount && codAmount > 0 ? 'submitted' : 'pending';

  return {
    ...mapOrderSummary({ ...row, delivery_status: statusValue }),
    seller_id: row.seller_id,
    sellerId: row.seller_id,
    shop_id: row.shop_id,
    shopId: row.shop_id,
    sellerName: row.shop_id ? `Shop ${row.shop_id}` : null,
    sellerPhone: null,
    items: items.map((item: any) => ({
      order_item_id: String(item.order_item_id ?? item.id ?? item.product_id ?? item.productId ?? ''),
      product_id: String(item.product_id ?? item.productId ?? ''),
      productId: String(item.product_id ?? item.productId ?? ''),
      order_item_name: String(item.order_item_name ?? item.name ?? 'Product'),
      name: String(item.order_item_name ?? item.name ?? 'Product'),
      order_item_quantity: Number(item.order_item_quantity ?? item.quantity ?? 0),
      quantity: Number(item.order_item_quantity ?? item.quantity ?? 0),
      order_item_price: Number(item.order_item_price ?? item.price ?? 0),
      price: Number(item.order_item_price ?? item.price ?? 0),
      order_item_total_amount: Number(item.order_item_total_amount ?? item.total_price ?? item.totalPrice ?? 0),
      totalPrice: Number(item.order_item_total_amount ?? item.total_price ?? item.totalPrice ?? 0),
      sku: item.sku ? String(item.sku) : undefined,
      thumbnail: item.thumbnail ? String(item.thumbnail) : undefined,
    })),
    timeline: buildTimeline(statusValue, logs),
    proof: {
      photoUrl: row.proof_photo_url,
      otpRequired: Boolean(row.delivery_status === 'reached_location' || row.delivery_status === 'out_for_delivery'),
      signatureName: row.proof_signature_name,
      note: row.proof_notes,
    },
    codSummary: {
      amountDue: codAmount,
      amountCollected: collectedAmount,
      settlementStatus,
      collectedAt: null,
    },
    notes: row.proof_notes,
  };
}

export const deliveryService = {
  async getAssignedOrders(agentDbId: string | number, page: number, limit: number) {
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
        o.payment_type,
        o.cod_amount::text AS cod_amount,
        o.cod_collected_amount::text AS cod_collected_amount,
        o.delivery_distance_km::text AS delivery_distance_km,
        o.estimated_time_minutes,
        o.priority,
        o.address,
        o.pickup_location,
        o.proof_photo_url,
        o.proof_signature_name,
        o.proof_notes,
        o.customer_rating,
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

    return {
      items: rows.map(mapOrderSummary),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },

  async listOrders(agentDbId: string | number, queryParams: { status?: string; search?: string; page: number; limit: number }) {
    const offset = (queryParams.page - 1) * queryParams.limit;
    const filters: string[] = ['o.assigned_delivery_agent_id = $1'];
    const values: Array<string | number> = [agentDbId];

    if (queryParams.status) {
      if (queryParams.status === 'assigned') {
        values.push('assigned', 'pending');
        filters.push(`o.delivery_status IN ($${values.length - 1}, $${values.length})`);
      } else {
        values.push(queryParams.status);
        filters.push(`o.delivery_status = $${values.length}`);
      }
    }

    if (queryParams.search) {
      values.push(`%${queryParams.search}%`);
      const placeholder = `$${values.length}`;
      filters.push(`(o.order_id::text ILIKE ${placeholder} OR b.full_name ILIKE ${placeholder} OR b.phone ILIKE ${placeholder})`);
    }

    const whereClause = filters.length ? `WHERE ${filters.join(' AND ')}` : '';

    const countRows = await query<{ total: string }>(
      `SELECT COUNT(*)::text AS total FROM orders o LEFT JOIN buyer_users b ON b.buyer_id = o.buyer_id ${whereClause}`,
      values,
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
        o.payment_type,
        o.cod_amount::text AS cod_amount,
        o.cod_collected_amount::text AS cod_collected_amount,
        o.delivery_distance_km::text AS delivery_distance_km,
        o.estimated_time_minutes,
        o.priority,
        o.address,
        o.pickup_location,
        o.proof_photo_url,
        o.proof_signature_name,
        o.proof_notes,
        o.customer_rating,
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
      ${whereClause}
      GROUP BY o.order_id, b.full_name, b.email, b.phone
      ORDER BY o.created_at DESC
      LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, queryParams.limit, offset],
    );

    return {
      orders: rows.map(mapOrderSummary),
      pagination: {
        page: queryParams.page,
        limit: queryParams.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / queryParams.limit)),
      },
    };
  },

  async getOrderById(agentDbId: string | number, orderId: string) {
    const row = await queryOne<DeliveryOrderRow>(
      `SELECT
        o.order_id,
        o.buyer_id,
        o.shop_id,
        o.seller_id,
        o.total_amount::text AS total_amount,
        o.status,
        o.payment_status,
        o.delivery_status,
        o.payment_type,
        o.cod_amount::text AS cod_amount,
        o.cod_collected_amount::text AS cod_collected_amount,
        o.delivery_distance_km::text AS delivery_distance_km,
        o.estimated_time_minutes,
        o.priority,
        o.address,
        o.pickup_location,
        o.proof_photo_url,
        o.proof_signature_name,
        o.proof_notes,
        o.customer_rating,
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
      WHERE o.order_id = $1 AND o.assigned_delivery_agent_id = $2
      GROUP BY o.order_id, b.full_name, b.email, b.phone`,
      [orderId, agentDbId],
    );

    if (!row) {
      throw new AppError(404, 'Order not found for this agent.');
    }

    const logs = await query<DeliveryStatusLogRow>(
      'SELECT status, created_at, notes FROM delivery_status_logs WHERE order_id = $1 ORDER BY created_at ASC',
      [orderId],
    );

    return mapOrderDetail(row, logs);
  },

  async updateOrderStatus(
    agentDbId: string | number,
    orderId: string,
    nextStatus: string,
    otp?: string,
    notes?: string,
    codCollectedAmount?: number,
  ) {
    const agent = await queryOne<{ status: string }>(
      'SELECT status FROM delivery_agents WHERE id = $1 OR agent_id = $1 LIMIT 1',
      [String(agentDbId)]
    );
    if (agent && ['inactive', 'deactivated', 'suspended', 'rejected', 'banned', 'blocked'].includes(String(agent.status || '').toLowerCase())) {
      throw new AppError(403, `Your delivery agent account is currently ${agent.status}. Operational delivery actions are disabled.`);
    }

    const current = await queryOne<OrderState>(
      `SELECT order_id, delivery_status, status, otp, payment_type, cod_amount
       FROM orders WHERE order_id = $1 AND assigned_delivery_agent_id = $2`,
      [orderId, agentDbId],
    );

    if (!current) {
      throw new AppError(404, 'Order not found for this agent.');
    }

    if (current.delivery_status === nextStatus) {
      throw new AppError(409, 'Order is already in that status.');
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

    const statusValue =
      nextStatus === 'delivered'
        ? 'delivered'
        : nextStatus === 'rejected'
        ? 'cancelled'
        : nextStatus === 'failed'
        ? 'failed'
        : 'in_progress';

    const timestampColumn =
      nextStatus === 'accepted'
        ? 'accepted_at'
        : nextStatus === 'picked_up'
        ? 'picked_up_at'
        : nextStatus === 'out_for_delivery'
        ? 'out_for_delivery_at'
        : nextStatus === 'reached_location'
        ? 'reached_location_at'
        : nextStatus === 'delivered'
        ? 'delivered_at'
        : nextStatus === 'rejected'
        ? 'rejected_at'
        : nextStatus === 'failed'
        ? 'failed_at'
        : null;

    const updates: string[] = [
      'delivery_status = $1',
      'status = $2',
      'delivery_notes = COALESCE($5, delivery_notes)',
      'delivery_status_updated_at = NOW()',
      'updated_at = NOW()',
    ];

    if (timestampColumn) {
      updates.push(`${timestampColumn} = NOW()`);
    }

    if (typeof codCollectedAmount === 'number') {
      updates.push('cod_collected_amount = $6', 'cod_collected_at = NOW()', "cod_settlement_status = 'submitted'");
    }

    const updateSql = `UPDATE orders SET ${updates.join(', ')} WHERE order_id = $3 AND assigned_delivery_agent_id = $4
       RETURNING order_id, buyer_id, shop_id, seller_id, total_amount::text AS total_amount,
                 status, payment_status, delivery_status, payment_type, cod_amount::text AS cod_amount,
                 cod_collected_amount::text AS cod_collected_amount, delivery_distance_km::text AS delivery_distance_km,
                 estimated_time_minutes, priority, address, pickup_location, proof_photo_url, proof_signature_name,
                 proof_notes, customer_rating, created_at, updated_at`;

    const updated = await queryOne<DeliveryOrderRow>(updateSql, [
      nextStatus,
      statusValue,
      orderId,
      agentDbId,
      notes || null,
      typeof codCollectedAmount === 'number' ? codCollectedAmount : null,
    ]);

    if (!updated) {
      throw new AppError(404, 'Order not found for this agent.');
    }

    await query(
      'INSERT INTO delivery_status_logs (order_id, agent_id, status, notes) VALUES ($1, $2, $3, $4)',
      [orderId, agentDbId, nextStatus, notes || null],
    );

    const logs = await query<DeliveryStatusLogRow>(
      'SELECT status, created_at, notes FROM delivery_status_logs WHERE order_id = $1 ORDER BY created_at ASC',
      [orderId],
    );

    return mapOrderDetail(updated, logs);
  },

  async saveProof(agentDbId: string | number, orderId: string, payload: { photoUrl?: string; otp?: string; signatureName?: string; note?: string }) {
    const current = await queryOne<OrderState>(
      'SELECT order_id, delivery_status, otp FROM orders WHERE order_id = $1 AND assigned_delivery_agent_id = $2',
      [orderId, agentDbId],
    );

    if (!current) {
      throw new AppError(404, 'Order not found for this agent.');
    }

    if (payload.otp && payload.otp !== current.otp) {
      throw new AppError(400, 'Invalid OTP provided.');
    }

    await query(
      `INSERT INTO delivery_proofs (order_id, agent_id, photo_url, signature_name, note)
       VALUES ($1, $2, $3, $4, $5)`,
      [orderId, agentDbId, payload.photoUrl || null, payload.signatureName || null, payload.note || null],
    );

    const updated = await queryOne<DeliveryOrderRow>(
      `UPDATE orders
       SET proof_photo_url = COALESCE($1, proof_photo_url),
           proof_signature_name = COALESCE($2, proof_signature_name),
           proof_notes = COALESCE($3, proof_notes),
           proof_status = 'submitted',
           updated_at = NOW()
       WHERE order_id = $4 AND assigned_delivery_agent_id = $5
       RETURNING order_id, buyer_id, shop_id, seller_id, total_amount::text AS total_amount,
                 status, payment_status, delivery_status, payment_type, cod_amount::text AS cod_amount,
                 cod_collected_amount::text AS cod_collected_amount, delivery_distance_km::text AS delivery_distance_km,
                 estimated_time_minutes, priority, address, pickup_location, proof_photo_url, proof_signature_name,
                 proof_notes, customer_rating, created_at, updated_at`,
      [payload.photoUrl || null, payload.signatureName || null, payload.note || null, orderId, agentDbId],
    );

    if (!updated) {
      throw new AppError(404, 'Order not found for this agent.');
    }

    const logs = await query<DeliveryStatusLogRow>(
      'SELECT status, created_at, notes FROM delivery_status_logs WHERE order_id = $1 ORDER BY created_at ASC',
      [orderId],
    );

    return mapOrderDetail(updated, logs);
  },

  async saveLocation(agentDbId: string | number, orderId: string, latitude: number, longitude: number, accuracy?: number) {
    const order = await queryOne<{ order_id: string }>(
      'SELECT order_id FROM orders WHERE order_id = $1 AND assigned_delivery_agent_id = $2',
      [orderId, agentDbId],
    );

    if (!order) {
      throw new AppError(404, 'Order not found for this agent.');
    }

    await query(
      `INSERT INTO delivery_locations (agent_id, order_id, latitude, longitude, accuracy_meters)
       VALUES ($1, $2, $3, $4, $5)`,
      [agentDbId, orderId, latitude, longitude, accuracy ?? null],
    );
  },

  async getDashboard(agentDbId: string | number) {
    const summaryRows = await query<{ status: string; total: string }>(
      `SELECT delivery_status AS status, COUNT(*)::text AS total
       FROM orders
       WHERE assigned_delivery_agent_id = $1
       GROUP BY delivery_status`,
      [agentDbId],
    );

    const stats = {
      todayDeliveries: 0,
      pendingDeliveries: 0,
      completedDeliveries: 0,
      activeDeliveries: 0,
      codPending: 0,
      earningsToday: 0,
      customerRating: 0,
      performanceScore: 0,
    };

    for (const row of summaryRows) {
      if (row.status === 'delivered') {
        stats.completedDeliveries += Number(row.total || 0);
      } else if (row.status === 'failed' || row.status === 'rejected') {
        stats.pendingDeliveries += 0;
      } else {
        stats.pendingDeliveries += Number(row.total || 0);
        stats.activeDeliveries += Number(row.total || 0);
      }
    }

    const todayRows = await query<{ total: string }>(
      `SELECT COUNT(*)::text AS total
       FROM orders
       WHERE assigned_delivery_agent_id = $1 AND created_at::date = CURRENT_DATE`,
      [agentDbId],
    );
    stats.todayDeliveries = Number(todayRows[0]?.total ?? 0);

    const codRows = await query<{ total: string }>(
      `SELECT COALESCE(SUM(cod_amount - COALESCE(cod_collected_amount, 0)), 0)::text AS total
       FROM orders
       WHERE assigned_delivery_agent_id = $1 AND payment_type = 'cod'`,
      [agentDbId],
    );
    stats.codPending = Number(codRows[0]?.total ?? 0);

    const earningsRows = await query<{ total: string }>(
      `SELECT COALESCE(SUM(delivery_fee), 0)::text AS total
       FROM orders
       WHERE assigned_delivery_agent_id = $1 AND delivery_status = 'delivered' AND delivered_at::date = CURRENT_DATE`,
      [agentDbId],
    );
    stats.earningsToday = Number(earningsRows[0]?.total ?? 0);

    const ratingRows = await query<{ avg: string }>(
      `SELECT COALESCE(AVG(customer_rating), 0)::text AS avg
       FROM orders
       WHERE assigned_delivery_agent_id = $1 AND customer_rating IS NOT NULL`,
      [agentDbId],
    );
    stats.customerRating = Number(ratingRows[0]?.avg ?? 0);

    stats.performanceScore = stats.completedDeliveries + stats.customerRating > 0
      ? Math.min(100, Math.round((stats.completedDeliveries / Math.max(1, stats.pendingDeliveries + stats.completedDeliveries)) * 100))
      : 0;

    const recent = await deliveryService.listOrders(agentDbId, { page: 1, limit: 5 });

    return {
      stats,
      activeOrders: recent.orders,
    };
  },

  async getNotifications(agentDbId: string | number) {
    const rows = await query<{
      id: number;
      title: string;
      body: string;
      category: string;
      severity: string;
      is_read: boolean;
      created_at: string;
    }>(
      `SELECT id, title, body, category, severity, is_read, created_at
       FROM delivery_notifications
       WHERE agent_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [agentDbId],
    );

    return {
      notifications: rows.map((row) => ({
        id: String(row.id),
        title: row.title,
        body: row.body,
        category: row.category,
        severity: row.severity as 'info' | 'warning' | 'urgent',
        createdAt: row.created_at,
        isRead: row.is_read,
      })),
    };
  },

  async getEarnings(agentDbId: string | number) {
    const rows = await query<{ total: string; pending: string }>(
      `SELECT
        COALESCE(SUM(delivery_fee), 0)::text AS total,
        COALESCE(SUM(cod_amount - COALESCE(cod_collected_amount, 0)), 0)::text AS pending
       FROM orders
       WHERE assigned_delivery_agent_id = $1`,
      [agentDbId],
    );

    const settlements = await query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM delivery_cod_records WHERE agent_id = $1 AND status = 'settled'`,
      [agentDbId],
    );

    return {
      total: Number(rows[0]?.total ?? 0),
      pendingCod: Number(rows[0]?.pending ?? 0),
      settlements: Number(settlements[0]?.count ?? 0),
    };
  },

  async getPerformance(agentDbId: string | number) {
    const totals = await query<{ total: string; completed: string; failed: string }>(
      `SELECT
        COUNT(*)::text AS total,
        COUNT(*) FILTER (WHERE delivery_status = 'delivered')::text AS completed,
        COUNT(*) FILTER (WHERE delivery_status = 'failed')::text AS failed
       FROM orders
       WHERE assigned_delivery_agent_id = $1`,
      [agentDbId],
    );

    const times = await query<{ avg: string }>(
      `SELECT COALESCE(AVG(EXTRACT(EPOCH FROM (delivered_at - picked_up_at)) / 60), 0)::text AS avg
       FROM orders
       WHERE assigned_delivery_agent_id = $1 AND delivered_at IS NOT NULL AND picked_up_at IS NOT NULL`,
      [agentDbId],
    );

    const ratingRows = await query<{ avg: string }>(
      `SELECT COALESCE(AVG(customer_rating), 0)::text AS avg
       FROM orders
       WHERE assigned_delivery_agent_id = $1 AND customer_rating IS NOT NULL`,
      [agentDbId],
    );

    const earningsRows = await query<{ total: string }>(
      `SELECT COALESCE(SUM(delivery_fee), 0)::text AS total
       FROM orders
       WHERE assigned_delivery_agent_id = $1 AND delivery_status = 'delivered'`,
      [agentDbId],
    );

    const total = Number(totals[0]?.total ?? 0);
    const completed = Number(totals[0]?.completed ?? 0);

    return {
      performance: {
        completedDeliveries: completed,
        averageDeliveryMinutes: Math.round(Number(times[0]?.avg ?? 0)),
        totalEarnings: Number(earningsRows[0]?.total ?? 0),
        customerRating: Number(ratingRows[0]?.avg ?? 0),
        completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
        failedDeliveries: Number(totals[0]?.failed ?? 0),
      },
    };
  },
};
