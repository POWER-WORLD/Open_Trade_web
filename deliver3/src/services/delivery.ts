import type {
  DeliveryDashboardStats,
  DeliveryNotification,
  DeliveryOrderDetail,
  DeliveryOrderSummary,
  DeliveryPagination,
  DeliveryPerformanceStats,
  DeliveryStatus
} from "@/types/delivery";
import { ApiError, apiRequest } from "@/services/http";
import { deliveryTasks } from "@/features/delivery/data";
import { DELIVERY_ACTIVE_STATUSES } from "@/constants/delivery";
import { normalizeOtpRequestResult, normalizeOtpStatus } from "@/lib/workforceNormalizers";
import type { OtpRequestResult } from "@/types/workforce";

function normalizeDeliveryOrder<T extends DeliveryOrderSummary>(order: T): T {
  const otpStatus = normalizeOtpStatus(order);
  return otpStatus ? { ...order, otpStatus } : order;
}

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
  error: unknown;
};

const ENABLE_MOCK_FALLBACK = process.env.NEXT_PUBLIC_ENABLE_MOCK_FALLBACK === "true";

function shouldUseMockFallback(error: unknown): boolean {
  return ENABLE_MOCK_FALLBACK && !(error instanceof ApiError);
}

function mapTaskStatusToDeliveryStatus(status: string): DeliveryStatus {
  switch (status) {
    case "assigned":
      return "assigned";
    case "accepted":
      return "accepted";
    case "en_route":
      return "out_for_delivery";
    case "arrived":
      return "reached_location";
    case "in_progress":
      return "picked_up";
    case "completed":
      return "delivered";
    case "blocked":
      return "failed";
    default:
      return "confirmed";
  }
}

function buildOrderSummaryFromTask(task: (typeof deliveryTasks)[number]): DeliveryOrderSummary {
  const now = new Date().toISOString();
  return {
    // Canonical fields (SSOT)
    order_id: task.reference,
    buyer_full_name: task.customerName,
    buyer_phone_number: null,
    order_status: mapTaskStatusToDeliveryStatus(task.status),
    order_total_amount: 350,
    order_payment_method: "cod",
    order_created_at: now,
    order_updated_at: now,

    buyerName: task.customerName,
    buyerPhone: null,
    deliveryAddress: {
      address_line_1: task.location.address,
      address_city: "Metro City",
      address_state: "Central",
      address_pin_code: "000000",
      address_country: "India",
      line1: task.location.address,
      city: "Metro City",
      state: "Central",
      country: "India"
    },
    pickupLocation: {
      label: task.location.label,
      address: task.location.address
    },
    status: mapTaskStatusToDeliveryStatus(task.status),
    paymentType: "cod",
    codAmount: 350,
    distanceKm: 8,
    etaMinutes: 30,
    priority: task.priority,
    createdAt: now,
    updatedAt: now
  };
}

function getDeliveryOrderSummaries(): DeliveryOrderSummary[] {
  return deliveryTasks.filter((task) => task.type === "delivery").map(buildOrderSummaryFromTask);
}

function getDeliveryOrderById(order_id: string): DeliveryOrderDetail | undefined {
  const summary = getDeliveryOrderSummaries().find((order) => order.order_id === order_id);
  if (!summary) {
    return undefined;
  }

  return {
    ...summary,
    seller_id: "SELLER-001",
    shop_id: "SHOP-001",
    sellerName: "openedtrade Seller",
    sellerPhone: "+91-9000000000",
    items: [
      {
        product_id: "PRD-001",
        name: "Fulfillment Package",
        quantity: 1,
        price: summary.codAmount,
        totalPrice: summary.codAmount
      }
    ],
    timeline: [
      { status: "assigned", label: "Assigned", timestamp: summary.createdAt, completed: true },
      { status: "picked_up", label: "Picked Up", timestamp: null, completed: false },
      { status: "out_for_delivery", label: "Out for Delivery", timestamp: null, completed: false },
      { status: "delivered", label: "Delivered", timestamp: null, completed: false }
    ],
    proof: {
      otpRequired: summary.paymentType === "cod",
      photoUrl: null,
      signatureName: null,
      note: null
    },
    codSummary: {
      amountDue: summary.codAmount,
      amountCollected: 0,
      settlementStatus: "pending",
      collectedAt: null
    },
    notes: null
  };
}

const deliveryNotifications: DeliveryNotification[] = [
  {
    id: "NTF-1",
    title: "New COD Delivery Assigned",
    body: "ORD-92144 assigned and awaiting pickup.",
    categories: ["assignment"],
    subcategories: [],
    severity: "info",
    createdAt: new Date().toISOString(),
    isRead: false
  }
];

const deliveryPerformanceStats: DeliveryPerformanceStats = {
  completedDeliveries: 148,
  averageDeliveryMinutes: 34,
  totalEarnings: 2450.5,
  customerRating: 4.8,
  completionRate: 97.4,
  failedDeliveries: 3
};

function buildDeliveryDashboard(): { stats: DeliveryDashboardStats; activeOrders: DeliveryOrderSummary[] } {
  const orders = getDeliveryOrderSummaries().filter((order) => DELIVERY_ACTIVE_STATUSES.includes(order.status)).slice(0, 3);
  const stats: DeliveryDashboardStats = {
    todayDeliveries: 9,
    pendingDeliveries: orders.filter((order) => DELIVERY_ACTIVE_STATUSES.includes(order.status)).length,
    completedDeliveries: 5,
    activeDeliveries: orders.length,
    codPending: 1200,
    earningsToday: 2450.5,
    customerRating: 4.8,
    performanceScore: 95.2
  };
  return { stats, activeOrders: orders };
}

export async function fetchDeliveryDashboard(token: string, signal?: AbortSignal) {
  if (!token) {
    if (ENABLE_MOCK_FALLBACK) {
      return {
        success: true,
        message: "Dashboard loaded",
        data: buildDeliveryDashboard(),
        error: null
      };
    }
    throw new ApiError("Authentication required", 401);
  }

  try {
    return await apiRequest<ApiResponse<{ stats: DeliveryDashboardStats; activeOrders: DeliveryOrderSummary[] }>>(
      "/delivery/dashboard",
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
        signal,
      }
    );
  } catch (error) {
    if (shouldUseMockFallback(error)) {
      return {
        success: true,
        message: "Dashboard loaded",
        data: buildDeliveryDashboard(),
        error: null
      };
    }
    throw error;
  }
}

export async function fetchDeliveryOrders(
  token: string,
  params: { status?: string; search?: string; page?: number; limit?: number },
  signal?: AbortSignal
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

  if (!token) {
    if (ENABLE_MOCK_FALLBACK) {
      const orders = getDeliveryOrderSummaries();
      return {
        success: true,
        message: "Orders loaded",
        data: {
          orders,
          pagination: { page: params.page || 1, limit: params.limit || 10, total: orders.length, totalPages: 1 }
        },
        error: null
      };
    }
    throw new ApiError("Authentication required", 401);
  }

  try {
    const response = await apiRequest<ApiResponse<{ orders: DeliveryOrderSummary[]; pagination: DeliveryPagination }>>(
      `/delivery/orders${suffix}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
        signal,
      }
    );
    return {
      ...response,
      data: {
        ...response.data,
        orders: Array.isArray(response.data.orders)
          ? response.data.orders.map((order) => normalizeDeliveryOrder(order))
          : [],
      },
    };
  } catch (error) {
    if (shouldUseMockFallback(error)) {
      const orders = getDeliveryOrderSummaries();
      return {
        success: true,
        message: "Orders loaded",
        data: {
          orders,
          pagination: { page: params.page || 1, limit: params.limit || 10, total: orders.length, totalPages: 1 }
        },
        error: null
      };
    }
    throw error;
  }
}

export async function fetchDeliveryOrder(token: string, order_id: string, signal?: AbortSignal) {
  if (!token) {
    if (ENABLE_MOCK_FALLBACK) {
      const order = getDeliveryOrderById(order_id);
      if (!order) {
        throw new ApiError("Order not found", 404);
      }
      return {
        success: true,
        message: "Order loaded",
        data: { order },
        error: null
      };
    }
    throw new ApiError("Authentication required", 401);
  }

  try {
    const response = await apiRequest<ApiResponse<{ order: DeliveryOrderDetail }>>(
      `/delivery/orders/${encodeURIComponent(order_id)}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
        signal,
      }
    );
    return {
      ...response,
      data: {
        order: normalizeDeliveryOrder(response.data.order),
      },
    };
  } catch (error) {
    if (shouldUseMockFallback(error)) {
      const order = getDeliveryOrderById(order_id);
      if (!order) {
        throw new ApiError("Order not found", 404);
      }
      return {
        success: true,
        message: "Order loaded",
        data: { order },
        error: null
      };
    }
    throw error;
  }
}

export async function updateDeliveryStatus(
  token: string,
  order_id: string,
  payload: { status: string; otp?: string; notes?: string; codCollectedAmount?: number }
) {
  if (!token) {
    if (ENABLE_MOCK_FALLBACK) {
      const order = getDeliveryOrderById(order_id);
      if (!order) {
        throw new ApiError("Order not found", 404);
      }
      const updated: DeliveryOrderDetail = { ...order, status: payload.status as DeliveryStatus };
      return {
        success: true,
        message: "Order status updated",
        data: { order: updated },
        error: null
      };
    }
    throw new ApiError("Authentication required", 401);
  }

  const response = await apiRequest<ApiResponse<{ order: DeliveryOrderDetail }>>(
    `/delivery/orders/${encodeURIComponent(order_id)}/status`,
    {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        ...payload,
        delivery_status: payload.status,
      }),
    }
  );
  return {
    ...response,
    data: {
      order: normalizeDeliveryOrder(response.data.order),
    },
  };
}

export async function requestDeliveryCompletionOtp(
  token: string,
  order_id: string
): Promise<ApiResponse<OtpRequestResult>> {
  if (!token) {
    throw new ApiError("Authentication required", 401);
  }

  const response = await apiRequest<ApiResponse<Record<string, unknown>>>(
    `/delivery/orders/${encodeURIComponent(order_id)}/otp/request`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({}),
    }
  );

  return {
    ...response,
    data: normalizeOtpRequestResult(response.data),
  };
}

export async function completeDeliveryWithOtp(
  token: string,
  order_id: string,
  payload: {
    otp: string;
    notes?: string;
    codCollectedAmount?: number;
    photoUrl?: string;
    signatureName?: string;
  }
) {
  if (!token) {
    throw new ApiError("Authentication required", 401);
  }

  const response = await apiRequest<ApiResponse<{ order: DeliveryOrderDetail }>>(
    `/delivery/orders/${encodeURIComponent(order_id)}/complete`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        otp: payload.otp.trim(),
        notes: payload.notes,
        codCollectedAmount: payload.codCollectedAmount,
        photoUrl: payload.photoUrl,
        signatureName: payload.signatureName,
      }),
    }
  );

  return {
    ...response,
    data: {
      order: normalizeDeliveryOrder(response.data.order),
    },
  };
}

export async function uploadDeliveryProof(
  token: string,
  order_id: string,
  payload: { delivery_proof_image_url?: string; photoUrl?: string; otp?: string; signature_name?: string; signatureName?: string; note?: string }
) {
  if (!token) {
    if (ENABLE_MOCK_FALLBACK) {
      const order = getDeliveryOrderById(order_id);
      if (!order) {
        throw new ApiError("Order not found", 404);
      }
      const updated: DeliveryOrderDetail = {
        ...order,
        status: "delivered",
        proof: {
          ...order.proof,
          delivery_proof_image_url: payload.delivery_proof_image_url ?? payload.photoUrl ?? order.proof.delivery_proof_image_url,
          photoUrl: payload.photoUrl ?? payload.delivery_proof_image_url ?? order.proof.photoUrl,
          signature_name: payload.signature_name ?? payload.signatureName ?? order.proof.signature_name,
          signatureName: payload.signatureName ?? payload.signature_name ?? order.proof.signatureName,
          note: payload.note ?? order.proof.note,
        }
      };
      return {
        success: true,
        message: "Proof uploaded",
        data: { order: updated },
        error: null
      };
    }
    throw new ApiError("Authentication required", 401);
  }

  return apiRequest<ApiResponse<{ order: DeliveryOrderDetail }>>(
    `/delivery/orders/${encodeURIComponent(order_id)}/proof`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        delivery_proof_image_url: payload.delivery_proof_image_url ?? payload.photoUrl,
        signature_name: payload.signature_name ?? payload.signatureName,
        otp: payload.otp,
        note: payload.note,
      })
    }
  );
}

export async function updateDeliveryLocation(
  token: string,
  payload: { order_id?: string; latitude: number; longitude: number; accuracy?: number }
) {
  if (!token) {
    if (ENABLE_MOCK_FALLBACK) {
      return {
        success: true,
        message: "Location updated",
        data: { success: true },
        error: null
      };
    }
    throw new ApiError("Authentication required", 401);
  }

  return apiRequest<ApiResponse<{ success: boolean }>>("/delivery/location/update", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload)
  });
}

export async function fetchDeliveryNotifications(token: string, signal?: AbortSignal) {
  if (!token) {
    if (ENABLE_MOCK_FALLBACK) {
      return {
        success: true,
        message: "Notifications loaded",
        data: { notifications: deliveryNotifications },
        error: null
      };
    }
    throw new ApiError("Authentication required", 401);
  }

  try {
    return await apiRequest<ApiResponse<{ notifications: DeliveryNotification[] }>>("/delivery/notifications", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal,
    });
  } catch (error) {
    if (shouldUseMockFallback(error)) {
      return {
        success: true,
        message: "Notifications loaded",
        data: { notifications: deliveryNotifications },
        error: null
      };
    }
    throw error;
  }
}

export async function fetchDeliveryEarnings(token: string, signal?: AbortSignal) {
  if (!token) {
    if (ENABLE_MOCK_FALLBACK) {
      return {
        success: true,
        message: "Earnings loaded",
        data: { total: 2450.5, pendingCod: 1200, settlements: 1250.5 },
        error: null
      };
    }
    throw new ApiError("Authentication required", 401);
  }

  try {
    return await apiRequest<ApiResponse<{ total: number; pendingCod: number; settlements: number }>>(
      "/delivery/earnings",
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
        signal,
      }
    );
  } catch (error) {
    if (shouldUseMockFallback(error)) {
      return {
        success: true,
        message: "Earnings loaded",
        data: { total: 2450.5, pendingCod: 1200, settlements: 1250.5 },
        error: null
      };
    }
    throw error;
  }
}

export async function fetchDeliveryPerformance(token: string, signal?: AbortSignal) {
  if (!token) {
    if (ENABLE_MOCK_FALLBACK) {
      return {
        success: true,
        message: "Performance loaded",
        data: { performance: deliveryPerformanceStats },
        error: null
      };
    }
    throw new ApiError("Authentication required", 401);
  }

  try {
    return await apiRequest<ApiResponse<{ performance: DeliveryPerformanceStats }>>("/delivery/performance", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal,
    });
  } catch (error) {
    if (shouldUseMockFallback(error)) {
      return {
        success: true,
        message: "Performance loaded",
        data: { performance: deliveryPerformanceStats },
        error: null
      };
    }
    throw error;
  }
}
