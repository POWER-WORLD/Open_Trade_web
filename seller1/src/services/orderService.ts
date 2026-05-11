import { apiRequest } from "./apiClient";

export const orderService = {
  getOrders: async ({ token, page = 1, limit = 10, status = 'all', search = '' }) => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      status: String(status),
      search: String(search)
    });
    return apiRequest(`/api/seller/orders?${params.toString()}`, { method: "GET", token });
  },

  getOrderById: async ({ token, orderId }) => {
    const response = await apiRequest("/api/seller/orders", { method: "GET", token });
    const orders = response?.data?.orders || [];
    const order = orders.find(o => String(o.order_id) === String(orderId));
    if (!order) throw new Error("Order not found");
    return { data: { order } };
  },

  updateOrderStatus: async ({ token, orderId, status }) => {
    return apiRequest(`/api/seller/orders/${orderId}/status`, { method: "PATCH", token, body: { status } });
  },
};
