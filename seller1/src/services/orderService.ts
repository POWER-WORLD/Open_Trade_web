import { apiRequest } from "./apiClient";

export const orderService = {
  getOrders: async ({
    token,
    page = 1,
    limit = 10,
    status = 'all',
    search = '',
    paymentStatus = 'all',
    paymentType = 'all',
    deliveryStatus = 'all',
    fulfillment = 'all',
    channel = 'all',
    priority = 'all',
    returnStatus = 'all',
    deliveryPartner = '',
    region = '',
    dateRange = 'all',
    dateFrom = '',
    dateTo = '',
    minValue = '',
    maxValue = ''
  }) => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      status: String(status),
      search: String(search)
    });

    const optionalParams: Record<string, string> = {
      paymentStatus: String(paymentStatus),
      paymentType: String(paymentType),
      deliveryStatus: String(deliveryStatus),
      fulfillment: String(fulfillment),
      channel: String(channel),
      priority: String(priority),
      returnStatus: String(returnStatus),
      deliveryPartner: String(deliveryPartner),
      region: String(region),
      dateRange: String(dateRange),
      dateFrom: String(dateFrom),
      dateTo: String(dateTo),
      minValue: String(minValue),
      maxValue: String(maxValue)
    };

    Object.entries(optionalParams).forEach(([key, value]) => {
      if (!value || value === 'all') return;
      params.set(key, value);
    });

    return apiRequest(`/api/seller/orders?${params.toString()}`, { method: "GET", token });
  },

  getOrderById: async ({ token, orderId }) => {
    return apiRequest(`/api/seller/orders/${orderId}`, { method: "GET", token });
  },

  updateOrderStatus: async ({
    token,
    orderId,
    status,
    message
  }: {
    token?: string;
    orderId: string;
    status: string;
    message?: string;
  }) => {
    return apiRequest(`/api/seller/orders/${orderId}/status`, {
      method: "PATCH",
      token,
      body: { status, message }
    });
  },
};
