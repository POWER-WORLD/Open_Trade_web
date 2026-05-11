import { apiRequest } from "./apiClient";

export const bookingService = {
  getBookings: async ({ token, page = 1, limit = 10, status = 'all', search = '' }) => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      status: String(status),
      search: String(search)
    });
    return apiRequest(`/api/seller/bookings?${params.toString()}`, { method: "GET", token });
  },

  getBookingById: async ({ token, bookingId }) => {
    const response = await apiRequest("/api/seller/bookings", { method: "GET", token });
    const bookings = response?.data?.bookings || [];
    const booking = bookings.find(b => String(b.booking_id) === String(bookingId));
    if (!booking) throw new Error("Booking not found");
    return { data: { booking } };
  },

  updateBookingStatus: async ({ token, bookingId, status }) => {
    return apiRequest(`/api/seller/bookings/${bookingId}/status`, { method: "PATCH", token, body: { status } });
  },
};
