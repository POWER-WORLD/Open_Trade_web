import { apiRequest } from "./apiClient";

export const bookingService = {
  getBookings: async ({ token, page = 1, limit = 10, status = 'all', search = '', executor = 'all', paymentStatus = 'all' }) => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      status: String(status),
      search: String(search)
    });

    const optionalParams: Record<string, string> = {
      executor: String(executor),
      paymentStatus: String(paymentStatus)
    };

    Object.entries(optionalParams).forEach(([key, value]) => {
      if (!value || value === 'all') return;
      params.set(key, value);
    });

    return apiRequest(`/api/seller/bookings?${params.toString()}`, { method: "GET", token });
  },

  getBookingById: async ({ token, bookingId }) => {
    return apiRequest(`/api/seller/bookings/${bookingId}`, { method: "GET", token });
  },

  updateBookingStatus: async ({ token, bookingId, status }) => {
    return apiRequest(`/api/seller/bookings/${bookingId}/status`, { method: "PATCH", token, body: { status } });
  },
};
