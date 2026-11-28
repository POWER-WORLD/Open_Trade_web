import { apiRequest } from "./apiClient";

export const bookingService = {
  getBookings: async ({
    token,
    page = 1,
    limit = 10,
    status = 'all',
    search = '',
    executor = 'all',
    payment_status = 'all',
    signal
  }: {
    token?: string;
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
    executor?: string;
    payment_status?: string;
    signal?: AbortSignal;
  }) => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      status: String(status),
      search: String(search)
    });

    const optionalParams: Record<string, string> = {
      executor: String(executor),
      payment_status: String(payment_status)
    };

    Object.entries(optionalParams).forEach(([key, value]) => {
      if (!value || value === 'all') return;
      params.set(key, value);
    });

    return apiRequest(`/api/seller/bookings?${params.toString()}`, { method: "GET", token, signal });
  },

  getBookingById: async ({ token, booking_id }: { token?: string; booking_id: string }) => {
    return apiRequest(`/api/seller/bookings/${booking_id}`, { method: "GET", token });
  },

  updateBookingStatus: async ({
    token,
    booking_id,
    status
  }: {
    token?: string;
    booking_id: string;
    status: string;
  }) => {
    return apiRequest(`/api/seller/bookings/${booking_id}/status`, { method: "PATCH", token, body: { status } });
  },
};
