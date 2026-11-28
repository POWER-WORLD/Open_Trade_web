import { apiRequest } from "./apiClient";

export const orderService = {
  getOrders: async ({
    token,
    page = 1,
    limit = 10,
    status = 'all',
    search = '',
    payment_status = 'all',
    payment_type = 'all',
    delivery_status = 'all',
    fulfillment = 'all',
    channel = 'all',
    priority = 'all',
    return_status = 'all',
    delivery_partner = '',
    region = '',
    date_range = 'all',
    date_from = '',
    date_to = '',
    min_value = '',
    max_value = '',
    signal
  }: {
    token?: string;
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
    payment_status?: string;
    payment_type?: string;
    delivery_status?: string;
    fulfillment?: string;
    channel?: string;
    priority?: string;
    return_status?: string;
    delivery_partner?: string;
    region?: string;
    date_range?: string;
    date_from?: string;
    date_to?: string;
    min_value?: string;
    max_value?: string;
    signal?: AbortSignal;
  }) => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      status: String(status),
      search: String(search)
    });

    const optionalParams: Record<string, string> = {
      payment_status: String(payment_status),
      payment_type: String(payment_type),
      delivery_status: String(delivery_status),
      fulfillment: String(fulfillment),
      channel: String(channel),
      priority: String(priority),
      return_status: String(return_status),
      delivery_partner: String(delivery_partner),
      region: String(region),
      date_range: String(date_range),
      date_from: String(date_from),
      date_to: String(date_to),
      min_value: String(min_value),
      max_value: String(max_value)
    };

    Object.entries(optionalParams).forEach(([key, value]) => {
      if (!value || value === 'all') return;
      params.set(key, value);
    });

    return apiRequest(`/api/seller/orders?${params.toString()}`, { method: "GET", token, signal });
  },

  getOrderById: async ({ token, order_id }: { token?: string; order_id: string }) => {
    return apiRequest(`/api/seller/orders/${order_id}`, { method: "GET", token });
  },

  updateOrderStatus: async ({
    token,
    order_id,
    status,
    message
  }: {
    token?: string;
    order_id: string;
    status: string;
    message?: string;
  }) => {
    return apiRequest(`/api/seller/orders/${order_id}/status`, {
      method: "PATCH",
      token,
      body: { status, message }
    });
  },
};
