import type {
  DeliveryDashboardStats,
  DeliveryNotification,
  DeliveryOrderDetail,
  DeliveryOrderSummary,
  DeliveryPagination,
  DeliveryPerformanceStats
} from "@/types/delivery";
import { apiRequest } from "@/services/http";

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
  error: unknown;
};

export async function fetchDeliveryDashboard(token: string) {
  return apiRequest<ApiResponse<{ stats: DeliveryDashboardStats; activeOrders: DeliveryOrderSummary[] }>>(
    "/delivery/dashboard",
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );
}

export async function fetchDeliveryOrders(
  token: string,
  params: { status?: string; search?: string; page?: number; limit?: number }
) {
  const query = new URLSearchParams();
  if (params.status) {
    query.set("status", params.status);
  }
  if (params.search) {
    query.set("search", params.search);
  }
  if (params.page) {
    query.set("page", String(params.page));
  }
  if (params.limit) {
    query.set("limit", String(params.limit));
  }

  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiRequest<ApiResponse<{ orders: DeliveryOrderSummary[]; pagination: DeliveryPagination }>>(
    `/delivery/orders${suffix}`,
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );
}

export async function fetchDeliveryOrder(token: string, orderId: string) {
  return apiRequest<ApiResponse<{ order: DeliveryOrderDetail }>>(`/delivery/orders/${orderId}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
}

export async function updateDeliveryStatus(
  token: string,
  orderId: string,
  payload: { status: string; otp?: string; notes?: string; codCollectedAmount?: number }
) {
  return apiRequest<ApiResponse<{ order: DeliveryOrderDetail }>>(`/delivery/orders/${orderId}/status`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload)
  });
}

export async function uploadDeliveryProof(
  token: string,
  orderId: string,
  payload: { photoUrl?: string; otp?: string; signatureName?: string; note?: string }
) {
  return apiRequest<ApiResponse<{ order: DeliveryOrderDetail }>>(`/delivery/orders/${orderId}/proof`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload)
  });
}

export async function updateDeliveryLocation(
  token: string,
  payload: { orderId: string; latitude: number; longitude: number; accuracy?: number }
) {
  return apiRequest<ApiResponse<{ success: boolean }>>("/delivery/location/update", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload)
  });
}

export async function fetchDeliveryNotifications(token: string) {
  return apiRequest<ApiResponse<{ notifications: DeliveryNotification[] }>>("/delivery/notifications", {
    headers: { Authorization: `Bearer ${token}` }
  });
}

export async function fetchDeliveryEarnings(token: string) {
  return apiRequest<ApiResponse<{ total: number; pendingCod: number; settlements: number }>>("/delivery/earnings", {
    headers: { Authorization: `Bearer ${token}` }
  });
}

export async function fetchDeliveryPerformance(token: string) {
  return apiRequest<ApiResponse<{ performance: DeliveryPerformanceStats }>>("/delivery/performance", {
    headers: { Authorization: `Bearer ${token}` }
  });
}
