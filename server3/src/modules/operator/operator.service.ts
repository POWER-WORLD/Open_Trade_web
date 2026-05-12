import { query, queryOne } from '../../db/pool';
import { AppError } from '../../utils/appError';

export type OperatorBooking = {
  booking_id: string;
  buyer_id: string;
  provider_id: string;
  service_id: string;
  booking_date: string;
  time_slot: string;
  price: string;
  status: string;
  completion_status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
};

type BookingState = {
  booking_id: string;
  completion_status: string;
  status: string;
  otp?: string;
};

const COMPLETION_TRANSITIONS: Record<string, string[]> = {
  pending: ['in_progress'],
  in_progress: ['completed'],
  completed: [],
};

export const operatorService = {
  async getAssignedBookings(operatorDbId: number, page: number, limit: number) {
    const offset = (page - 1) * limit;

    const countRows = await query<{ total: string }>(
      'SELECT COUNT(*)::text AS total FROM bookings WHERE assigned_operator_id = $1',
      [operatorDbId],
    );
    const total = Number(countRows[0]?.total ?? 0);

    const items = await query<OperatorBooking>(
      `SELECT
        b.booking_id,
        b.buyer_id,
        b.provider_id,
        b.service_id,
        b.booking_date,
        b.time_slot,
        b.price::text AS price,
        b.status,
        b.completion_status,
        b.notes,
        b.created_at,
        b.updated_at,
        u.full_name AS customer_name,
        u.email AS customer_email,
        u.phone AS customer_phone
      FROM bookings b
      LEFT JOIN buyer_users u ON u.buyer_id = b.buyer_id
      WHERE b.assigned_operator_id = $1
      ORDER BY b.booking_date DESC
      LIMIT $2 OFFSET $3`,
      [operatorDbId, limit, offset],
    );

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

  async updateBookingStatus(operatorDbId: number, bookingId: string, nextStatus: string, otp?: string, notes?: string) {
    const current = await queryOne<BookingState>(
      'SELECT booking_id, completion_status, status, otp FROM bookings WHERE booking_id = $1 AND assigned_operator_id = $2',
      [bookingId, operatorDbId],
    );

    if (!current) {
      throw new AppError(404, 'Booking not found for this operator.');
    }

    if (current.completion_status === nextStatus) {
      throw new AppError(409, 'Booking is already in that status.');
    }

    if (current.completion_status === 'completed') {
      throw new AppError(409, 'Booking is already completed.');
    }

    const allowed = COMPLETION_TRANSITIONS[current.completion_status] || [];
    if (!allowed.includes(nextStatus)) {
      throw new AppError(400, 'Invalid status transition.');
    }

    if (nextStatus === 'completed') {
      if (!otp || otp !== current.otp) {
        throw new AppError(400, 'Invalid or missing OTP.');
      }
    }

    const statusValue = nextStatus === 'completed' ? 'completed' : 'in_progress';

    const updated = await queryOne<OperatorBooking>(
      `UPDATE bookings
       SET completion_status = $1,
           status = $2,
           completion_notes = COALESCE($5, completion_notes),
           updated_at = NOW()
       WHERE booking_id = $3 AND assigned_operator_id = $4
       RETURNING booking_id, buyer_id, provider_id, service_id, booking_date, time_slot, price::text AS price,
                 status, completion_status, notes, created_at, updated_at`,
      [nextStatus, statusValue, bookingId, operatorDbId, notes || null],
    );

    if (!updated) {
      throw new AppError(404, 'Booking not found for this operator.');
    }

    return updated;
  },

  async getDashboard(operatorDbId: number) {
    const summaryRows = await query<{ completion_status: string; total: string }>(
      `SELECT completion_status, COUNT(*)::text AS total
       FROM bookings
       WHERE assigned_operator_id = $1
       GROUP BY completion_status`,
      [operatorDbId],
    );

    const stats = {
      pending: 0,
      in_progress: 0,
      completed: 0,
    };

    for (const row of summaryRows) {
      const key = row.completion_status as keyof typeof stats;
      if (key in stats) {
        stats[key] = Number(row.total || 0);
      }
    }

    const recent = await operatorService.getAssignedBookings(operatorDbId, 1, 5);

    return {
      stats,
      recentBookings: recent.items,
    };
  },

  async getNotifications(operatorDbId: number) {
    return {
      unread: 0,
      items: [],
      meta: { operatorId: operatorDbId },
    };
  },
};
