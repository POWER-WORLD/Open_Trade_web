import { query, queryOne, safeReadOne, safeReadQuery, withTransaction } from '../../db/pool';
import { AppError } from '../../utils/appError';
import { normalizeCategories, normalizeSubcategories, parseTaxonomyQueryParam } from '../../utils/taxonomy';

type BookingRow = {
  booking_id: string;
  buyer_id: string;
  provider_id: string;
  service_id: string;
  booking_date: string;
  time_slot: string;
  price: string;
  status: string;
  payment_status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  service_address: Record<string, unknown> | null;
  service_status: string | null;
  assigned_executor_id: number | null;
};

type ServiceStatusLogRow = {
  status: string;
  created_at: string;
  notes: string | null;
};

function normalizeServiceAddress(raw: Record<string, unknown> | string | null | undefined) {
  let obj: Record<string, unknown> = {};
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return {
        label: 'Service Location',
        address: raw,
        latitude: undefined,
        longitude: undefined,
      };
    }
  } else if (raw && typeof raw === 'object') {
    obj = raw;
  }

  const formatted = [
    obj.address,
    obj.addressLine,
    obj.line1,
    obj.address_line,
    obj.city,
    obj.state,
    obj.pincode || obj.postalCode,
  ]
    .map((v) => (v == null ? '' : String(v).trim()))
    .filter(Boolean)
    .join(', ');

  return {
    label: String(obj.label || 'Service Location'),
    address: formatted,
    latitude: obj.latitude !== undefined ? Number(obj.latitude) : undefined,
    longitude: obj.longitude !== undefined ? Number(obj.longitude) : undefined,
  };
}

export const serviceExecutorService = {
  async listBookings(
    executorDbId: string | number,
    params: { status?: string; categories?: string | string[]; subcategories?: string | string[]; search?: string; page: number; limit: number },
  ) {
    const offset = (params.page - 1) * params.limit;
    const filters: string[] = ['b.assigned_executor_id = $1'];
    const values: Array<string | number | string[]> = [executorDbId];

    if (params.status) {
      values.push(params.status);
      filters.push(`b.service_status = $${values.length}`);
    }

    const categoriesFilter = parseTaxonomyQueryParam(params.categories).filter((item) => item !== 'All Categories');
    if (categoriesFilter.length > 0) {
      values.push(categoriesFilter);
      filters.push(`b.service_id = ANY($${values.length}::text[])`);
    }

    if (params.search) {
      values.push(`%${params.search}%`);
      filters.push(`(b.booking_id::text ILIKE $${values.length} OR c.full_name ILIKE $${values.length} OR c.phone ILIKE $${values.length})`);
    }

    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
    const countSql = params.search
      ? `SELECT COUNT(*)::text AS total FROM bookings b LEFT JOIN buyer_users c ON c.buyer_id = b.buyer_id ${where}`
      : `SELECT COUNT(*)::text AS total FROM bookings b ${where}`;

    const [countRows, rows] = await Promise.all([
      safeReadQuery<{ total: string }>(countSql, values),
      safeReadQuery<BookingRow>(
        `SELECT b.booking_id, b.buyer_id, b.provider_id, b.service_id, b.booking_date, b.time_slot, b.price::text AS price,
                b.status, b.payment_status, b.notes, b.created_at, b.updated_at,
                c.full_name AS customer_name, c.email AS customer_email, c.phone AS customer_phone,
                b.service_address, b.service_status, b.assigned_executor_id
         FROM bookings b
         LEFT JOIN buyer_users c ON c.buyer_id = b.buyer_id
         ${where}
         ORDER BY b.created_at DESC
         LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
        [...values, params.limit, offset],
      ),
    ]);

    const total = Number(countRows[0]?.total ?? 0);

    return {
      bookings: rows.map((r) => {
        const normalizedAddr = normalizeServiceAddress(r.service_address);
        return {
          bookingId: r.booking_id,
          customerName: r.customer_name ?? 'Customer',
          customerPhone: r.customer_phone,
          serviceName: r.service_id,
          categories: normalizeCategories(r.service_id, ['general']),
          subcategories: [],
          appointmentTime: r.booking_date,
          appointmentWindow: { start: r.time_slot, end: r.time_slot },
          customerAddress: normalizedAddr.address,
          serviceAddress: normalizedAddr,
          status: r.service_status ?? 'booked',
          estimatedDurationMinutes: 60,
          paymentType: r.payment_status as any,
          priority: 'medium',
          createdAt: r.created_at,
          updatedAt: r.updated_at,
        };
      }),
      pagination: { page: params.page, limit: params.limit, total, totalPages: Math.max(1, Math.ceil(total / params.limit)) },
    };
  },

  async getBookingById(executorDbId: string | number, bookingId: string) {
    const [row, logs] = await Promise.all([
      safeReadOne<BookingRow>(
        `SELECT b.booking_id, b.buyer_id, b.provider_id, b.service_id, b.booking_date, b.time_slot, b.price::text AS price,
                b.status, b.payment_status, b.notes, b.created_at, b.updated_at,
                c.full_name AS customer_name, c.email AS customer_email, c.phone AS customer_phone,
                b.service_address, b.service_status, b.assigned_executor_id
         FROM bookings b
         LEFT JOIN buyer_users c ON c.buyer_id = b.buyer_id
         WHERE b.booking_id = $1 AND b.assigned_executor_id = $2`,
        [bookingId, executorDbId],
      ),
      safeReadQuery<ServiceStatusLogRow>(
        'SELECT status, created_at, notes FROM service_status_logs WHERE booking_id = $1 ORDER BY created_at ASC LIMIT 100',
        [bookingId],
      ),
    ]);

    if (!row) {
      throw new AppError(404, 'Booking not found for this executor.');
    }

    const normalizedAddr = normalizeServiceAddress(row.service_address);

    return {
      bookingId: row.booking_id,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      customerEmail: row.customer_email,
      serviceName: row.service_id,
      categories: normalizeCategories(row.service_id, ['general']),
      subcategories: [],
      appointmentTime: row.booking_date,
      appointmentWindow: { start: row.time_slot, end: row.time_slot },
      customerAddress: normalizedAddr.address,
      serviceAddress: normalizedAddr,
      status: row.service_status ?? 'booked',
      estimatedDurationMinutes: 60,
      paymentType: row.payment_status as any,
      priority: 'medium',
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      timeline: logs.map((l) => ({ status: l.status, label: l.status, timestamp: l.created_at, completed: true, note: l.notes })),
      workSession: { startTime: null, pauseTime: null, resumeTime: null, completionTime: null, totalDurationMinutes: 0, isActive: false },
      completionProof: { beforeImages: [], afterImages: [], otpRequired: false, otpConfirmed: false },
    };
  },

  async updateBookingStatus(executorDbId: string | number, bookingId: string, nextStatus: string, otp?: string, notes?: string) {
    const [executor, current, existingLogs] = await Promise.all([
      queryOne<{ status: string }>(
        'SELECT status FROM service_operators WHERE id = $1 OR operator_id = $1 LIMIT 1',
        [String(executorDbId)],
      ),
      queryOne<{ booking_id: string; service_status: string | null; otp: string | null }>(
        'SELECT booking_id, service_status, otp FROM bookings WHERE booking_id = $1 AND assigned_executor_id = $2',
        [bookingId, executorDbId],
      ),
      safeReadQuery<ServiceStatusLogRow>(
        'SELECT status, created_at, notes FROM service_status_logs WHERE booking_id = $1 ORDER BY created_at ASC LIMIT 100',
        [bookingId],
      ),
    ]);

    if (executor && ['inactive', 'deactivated', 'suspended', 'rejected', 'banned', 'blocked'].includes(String(executor.status || '').toLowerCase())) {
      throw new AppError(403, `Your service executor account is currently ${executor.status}. Operational service actions are disabled.`);
    }

    if (!current) {
      throw new AppError(404, 'Booking not found for this executor.');
    }

    if (current.service_status === nextStatus) {
      throw new AppError(409, 'Booking is already in that status.');
    }

    if (nextStatus === 'completed' && current.otp && otp && otp !== current.otp) {
      throw new AppError(400, 'Invalid OTP.');
    }

    const { updated, insertedLog } = await withTransaction(async (client) => {
      const updateRes = await client.query<BookingRow>(
        `UPDATE bookings
         SET service_status = $1, updated_at = NOW(), completion_notes = COALESCE($3, completion_notes)
         WHERE booking_id = $2 AND assigned_executor_id = $4 AND service_status IS NOT DISTINCT FROM $5
         RETURNING booking_id, booking_date, time_slot, price::text AS price, status, payment_status, notes, created_at, updated_at, service_address, service_status, assigned_executor_id, buyer_id`,
        [nextStatus, bookingId, notes || null, executorDbId, current.service_status],
      );

      const updatedRow = updateRes.rows[0];
      if (!updatedRow) {
        throw new AppError(409, 'Booking status changed concurrently or booking not found.');
      }

      const logRes = await client.query<ServiceStatusLogRow>(
        'INSERT INTO service_status_logs (booking_id, executor_id, status, notes) VALUES ($1, $2, $3, $4) RETURNING status, created_at, notes',
        [bookingId, executorDbId, nextStatus, notes || null],
      );

      return { updated: updatedRow, insertedLog: logRes.rows[0] };
    });

    const logs = insertedLog ? [...existingLogs, insertedLog] : existingLogs;
    return { booking: { bookingId: updated.booking_id, status: updated.service_status, updatedAt: updated.updated_at }, timeline: logs };
  },

  async saveProof(executorDbId: string | number, bookingId: string, payload: { beforeImages?: string[]; afterImages?: string[]; otp?: string; signatureName?: string; note?: string }) {
    const [current, logs] = await Promise.all([
      queryOne<{ booking_id: string; service_status: string | null; otp: string | null }>(
        'SELECT booking_id, service_status, otp FROM bookings WHERE booking_id = $1 AND assigned_executor_id = $2',
        [bookingId, executorDbId],
      ),
      safeReadQuery<ServiceStatusLogRow>(
        'SELECT status, created_at, notes FROM service_status_logs WHERE booking_id = $1 ORDER BY created_at ASC LIMIT 100',
        [bookingId],
      ),
    ]);

    if (!current) {
      throw new AppError(404, 'Booking not found for this executor.');
    }

    if (payload.otp && current.otp && payload.otp !== current.otp) {
      throw new AppError(400, 'Invalid OTP provided.');
    }

    const updated = await withTransaction(async (client) => {
      await client.query(
        'INSERT INTO service_proofs (booking_id, executor_id, before_images, after_images, otp, signature_name, note) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [
          bookingId,
          executorDbId,
          payload.beforeImages ? JSON.stringify(payload.beforeImages) : null,
          payload.afterImages ? JSON.stringify(payload.afterImages) : null,
          payload.otp || null,
          payload.signatureName || null,
          payload.note || null,
        ],
      );

      const updateRes = await client.query<BookingRow>(
        `UPDATE bookings SET updated_at = NOW() WHERE booking_id = $1 AND assigned_executor_id = $2
         RETURNING booking_id, booking_date, time_slot, price::text AS price, status, payment_status, notes, created_at, updated_at, service_address, service_status, assigned_executor_id, buyer_id`,
        [bookingId, executorDbId],
      );

      return updateRes.rows[0] ?? null;
    });

    return { booking: { bookingId: updated?.booking_id }, timeline: logs };
  },

  async saveLocation(executorDbId: string | number, bookingId: string, latitude: number, longitude: number, accuracy?: number) {
    const booking = await queryOne<{ booking_id: string }>('SELECT booking_id FROM bookings WHERE booking_id = $1 AND assigned_executor_id = $2', [bookingId, executorDbId]);
    if (!booking) {
      throw new AppError(404, 'Booking not found for this executor.');
    }

    await query('INSERT INTO service_locations (executor_id, booking_id, latitude, longitude, accuracy_meters) VALUES ($1, $2, $3, $4, $5)', [executorDbId, bookingId, latitude, longitude, accuracy ?? null]);
  },

  async getDashboard(executorDbId: string | number) {
    const [aggRow, recent] = await Promise.all([
      safeReadOne<{
        completed_services: string;
        pending_bookings: string;
        today_bookings: string;
      }>(
        `SELECT
          COUNT(*) FILTER (WHERE service_status = 'completed')::text AS completed_services,
          COUNT(*) FILTER (WHERE service_status IS DISTINCT FROM 'completed')::text AS pending_bookings,
          COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE AND created_at < CURRENT_DATE + INTERVAL '1 day')::text AS today_bookings
         FROM bookings
         WHERE assigned_executor_id = $1`,
        [executorDbId],
      ),
      this.listBookings(executorDbId, { page: 1, limit: 5 }),
    ]);

    const stats = {
      todayBookings: Number(aggRow?.today_bookings ?? 0),
      pendingBookings: Number(aggRow?.pending_bookings ?? 0),
      activeServices: 0,
      completedServices: Number(aggRow?.completed_services ?? 0),
      earningsToday: 0,
      customerRating: 0,
      completionRate: 0,
      averageCompletionMinutes: 0,
    };

    return { stats, activeBookings: recent.bookings };
  },

  async getNotifications(executorDbId: string | number) {
    const rows = await safeReadQuery<{
      id: number;
      title: string;
      body: string;
      categories: string[] | null;
      subcategories: string[] | null;
      severity: string;
      is_read: boolean;
      created_at: string;
    }>(
      'SELECT id, title, body, categories, subcategories, severity, is_read, created_at FROM service_notifications WHERE executor_id = $1 ORDER BY created_at DESC LIMIT 50',
      [executorDbId],
    );
    return {
      notifications: rows.map((r) => ({
        id: String(r.id),
        title: r.title,
        body: r.body,
        categories: normalizeCategories(r.categories, ['general']),
        subcategories: normalizeSubcategories(r.subcategories, []),
        severity: r.severity,
        createdAt: r.created_at,
        isRead: r.is_read,
      })),
    };
  },

  async getEarnings(executorDbId: string | number) {
    const rows = await safeReadQuery<{ total: string }>(
      'SELECT COALESCE(SUM(total_amount), 0)::text AS total FROM service_executor_earnings WHERE executor_id = $1',
      [executorDbId],
    );
    return { total: Number(rows[0]?.total ?? 0) };
  },

  async getPerformance(executorDbId: string | number) {
    const totals = await safeReadOne<{ total: string; completed: string; failed: string }>(
      `SELECT
        COUNT(*)::text AS total,
        COUNT(*) FILTER (WHERE service_status = 'completed')::text AS completed,
        COUNT(*) FILTER (WHERE service_status = 'failed')::text AS failed
       FROM bookings
       WHERE assigned_executor_id = $1`,
      [executorDbId],
    );
    const total = Number(totals?.total ?? 0);
    const completed = Number(totals?.completed ?? 0);

    return { performance: { completedServices: completed, completionRate: total > 0 ? Math.round((completed / total) * 100) : 0 } };
  },
};
