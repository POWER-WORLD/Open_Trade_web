import { query, queryOne } from '../../db/pool';
import { AppError } from '../../utils/appError';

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

export const serviceExecutorService = {
  async listBookings(executorDbId: string | number, params: { status?: string; search?: string; page: number; limit: number }) {
    const offset = (params.page - 1) * params.limit;
    const filters: string[] = ['b.assigned_executor_id = $1'];
    const values: Array<string | number> = [executorDbId];

    if (params.status) {
      values.push(params.status);
      filters.push(`b.service_status = $${values.length}`);
    }

    if (params.search) {
      values.push(`%${params.search}%`);
      filters.push(`(b.booking_id::text ILIKE $${values.length} OR c.full_name ILIKE $${values.length} OR c.phone ILIKE $${values.length})`);
    }

    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';

    const countRows = await query<{ total: string }>(
      `SELECT COUNT(*)::text AS total FROM bookings b LEFT JOIN buyer_users c ON c.buyer_id = b.buyer_id ${where}`,
      values,
    );
    const total = Number(countRows[0]?.total ?? 0);

    const rows = await query<BookingRow>(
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
    );

    return {
      bookings: rows.map((r) => ({
        bookingId: r.booking_id,
        customerName: r.customer_name ?? 'Customer',
        customerPhone: r.customer_phone,
        serviceName: r.service_id,
        appointmentTime: r.booking_date,
        appointmentWindow: { start: r.time_slot, end: r.time_slot },
        customerAddress: r.service_address ? JSON.stringify(r.service_address) : '',
        status: r.service_status ?? 'booked',
        estimatedDurationMinutes: 60,
        paymentType: r.payment_status as any,
        priority: 'medium',
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      })),
      pagination: { page: params.page, limit: params.limit, total, totalPages: Math.max(1, Math.ceil(total / params.limit)) },
    };
  },

  async getBookingById(executorDbId: string | number, bookingId: string) {
    const row = await queryOne<BookingRow>(
      `SELECT b.booking_id, b.buyer_id, b.provider_id, b.service_id, b.booking_date, b.time_slot, b.price::text AS price,
              b.status, b.payment_status, b.notes, b.created_at, b.updated_at,
              c.full_name AS customer_name, c.email AS customer_email, c.phone AS customer_phone,
              b.service_address, b.service_status, b.assigned_executor_id
       FROM bookings b
       LEFT JOIN buyer_users c ON c.buyer_id = b.buyer_id
       WHERE b.booking_id = $1 AND b.assigned_executor_id = $2`,
      [bookingId, executorDbId],
    );

    if (!row) {
      throw new AppError(404, 'Booking not found for this executor.');
    }

    const logs = await query<{ status: string; created_at: string; notes: string | null }>(
      'SELECT status, created_at, notes FROM service_status_logs WHERE booking_id = $1 ORDER BY created_at ASC',
      [bookingId],
    );

    return {
      bookingId: row.booking_id,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      customerEmail: row.customer_email,
      serviceName: row.service_id,
      category: { name: row.service_id },
      appointmentTime: row.booking_date,
      appointmentWindow: { start: row.time_slot, end: row.time_slot },
      serviceAddress: row.service_address || null,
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
    const executor = await queryOne<{ status: string }>(
      'SELECT status FROM service_operators WHERE id = $1 OR operator_id = $1 LIMIT 1',
      [String(executorDbId)]
    );
    if (executor && ['inactive', 'deactivated', 'suspended', 'rejected', 'banned', 'blocked'].includes(String(executor.status || '').toLowerCase())) {
      throw new AppError(403, `Your service executor account is currently ${executor.status}. Operational service actions are disabled.`);
    }

    const current = await queryOne<{ booking_id: string; service_status: string | null; otp: string | null }>(
      'SELECT booking_id, service_status, otp FROM bookings WHERE booking_id = $1 AND assigned_executor_id = $2',
      [bookingId, executorDbId],
    );

    if (!current) {
      throw new AppError(404, 'Booking not found for this executor.');
    }

    if (current.service_status === nextStatus) {
      throw new AppError(409, 'Booking is already in that status.');
    }

    // Simple transition validation could be enhanced later

    if (nextStatus === 'completed' && current.otp && otp && otp !== current.otp) {
      throw new AppError(400, 'Invalid OTP.');
    }

    const updated = await queryOne<BookingRow>(
      `UPDATE bookings SET service_status = $1, updated_at = NOW(), completion_notes = COALESCE($3, completion_notes) WHERE booking_id = $2 AND assigned_executor_id = $4 RETURNING booking_id, booking_date, time_slot, price::text AS price, status, payment_status, notes, created_at, updated_at, service_address, service_status, assigned_executor_id, buyer_id`,
      [nextStatus, bookingId, notes || null, executorDbId],
    );

    if (!updated) {
      throw new AppError(404, 'Booking not found for this executor.');
    }

    await query('INSERT INTO service_status_logs (booking_id, executor_id, status, notes) VALUES ($1, $2, $3, $4)', [bookingId, executorDbId, nextStatus, notes || null]);

    const logs = await query<{ status: string; created_at: string; notes: string | null }>('SELECT status, created_at, notes FROM service_status_logs WHERE booking_id = $1 ORDER BY created_at ASC', [bookingId]);

    return { booking: { bookingId: updated.booking_id, status: updated.service_status, updatedAt: updated.updated_at }, timeline: logs };
  },

  async saveProof(executorDbId: string | number, bookingId: string, payload: { beforeImages?: string[]; afterImages?: string[]; otp?: string; signatureName?: string; note?: string }) {
    const current = await queryOne<{ booking_id: string; service_status: string | null; otp: string | null }>('SELECT booking_id, service_status, otp FROM bookings WHERE booking_id = $1 AND assigned_executor_id = $2', [bookingId, executorDbId]);
    if (!current) {
      throw new AppError(404, 'Booking not found for this executor.');
    }

    if (payload.otp && current.otp && payload.otp !== current.otp) {
      throw new AppError(400, 'Invalid OTP provided.');
    }

    await query('INSERT INTO service_proofs (booking_id, executor_id, before_images, after_images, otp, signature_name, note) VALUES ($1, $2, $3, $4, $5, $6, $7)', [bookingId, executorDbId, payload.beforeImages ? JSON.stringify(payload.beforeImages) : null, payload.afterImages ? JSON.stringify(payload.afterImages) : null, payload.otp || null, payload.signatureName || null, payload.note || null]);

    const updated = await queryOne<BookingRow>(`UPDATE bookings SET updated_at = NOW() WHERE booking_id = $1 RETURNING booking_id, booking_date, time_slot, price::text AS price, status, payment_status, notes, created_at, updated_at, service_address, service_status, assigned_executor_id, buyer_id`, [bookingId]);

    const logs = await query<{ status: string; created_at: string; notes: string | null }>('SELECT status, created_at, notes FROM service_status_logs WHERE booking_id = $1 ORDER BY created_at ASC', [bookingId]);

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
    const summaryRows = await query<{ status: string; total: string }>(`SELECT service_status AS status, COUNT(*)::text AS total FROM bookings WHERE assigned_executor_id = $1 GROUP BY service_status`, [executorDbId]);

    const stats = {
      todayBookings: 0,
      pendingBookings: 0,
      activeServices: 0,
      completedServices: 0,
      earningsToday: 0,
      customerRating: 0,
      completionRate: 0,
      averageCompletionMinutes: 0,
    } as any;

    for (const r of summaryRows) {
      if (r.status === 'completed') stats.completedServices += Number(r.total || 0);
      else stats.pendingBookings += Number(r.total || 0);
    }

    const todayRows = await query<{ total: string }>('SELECT COUNT(*)::text AS total FROM bookings WHERE assigned_executor_id = $1 AND created_at::date = CURRENT_DATE', [executorDbId]);
    stats.todayBookings = Number(todayRows[0]?.total ?? 0);

    const recent = await this.listBookings(executorDbId, { page: 1, limit: 5 });

    return { stats, activeBookings: recent.bookings };
  },

  async getNotifications(executorDbId: string | number) {
    const rows = await query<{ id: number; title: string; body: string; category: string; severity: string; is_read: boolean; created_at: string }>('SELECT id, title, body, category, severity, is_read, created_at FROM service_notifications WHERE executor_id = $1 ORDER BY created_at DESC LIMIT 50', [executorDbId]);
    return { notifications: rows.map((r) => ({ id: String(r.id), title: r.title, body: r.body, category: r.category, severity: r.severity, createdAt: r.created_at, isRead: r.is_read })) };
  },

  async getEarnings(executorDbId: string | number) {
    const rows = await query<{ total: string }>('SELECT COALESCE(SUM(total_amount), 0)::text AS total FROM service_executor_earnings WHERE executor_id = $1', [executorDbId]);
    return { total: Number(rows[0]?.total ?? 0) };
  },

  async getPerformance(executorDbId: string | number) {
    const totals = await query<{ total: string; completed: string; failed: string }>('SELECT COUNT(*)::text AS total, COUNT(*) FILTER (WHERE service_status = \'' + 'completed' + '\')::text AS completed, COUNT(*) FILTER (WHERE service_status = \'failed\')::text AS failed FROM bookings WHERE assigned_executor_id = $1', [executorDbId]);
    const total = Number(totals[0]?.total ?? 0);
    const completed = Number(totals[0]?.completed ?? 0);

    return { performance: { completedServices: completed, completionRate: total > 0 ? Math.round((completed / total) * 100) : 0 } };
  }
};
