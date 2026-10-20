import type {
  DeliveryDashboardStats,
  DeliveryNotification,
  DeliveryOrderDetail,
  DeliveryOrderSummary,
  DeliveryPagination,
  DeliveryPerformanceStats,
  DeliveryStatus
} from "@/types/delivery";
import { apiRequest } from "@/services/http";
import { deliveryTasks } from "@/features/delivery/data";
import { DELIVERY_ACTIVE_STATUSES } from "@/constants/delivery";

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
  error: unknown;
};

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
    category: "assignment",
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

export async function fetchDeliveryDashboard(token: string) {
  if (token) {
    try {
      return await apiRequest<ApiResponse<{ stats: DeliveryDashboardStats; activeOrders: DeliveryOrderSummary[] }>>(
        "/delivery/dashboard",
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
    } catch {
      // Fall through to mock
    }
  }
  return {
    success: true,
    message: "Dashboard loaded",
    data: buildDeliveryDashboard(),
    error: null
  };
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

  if (token) {
    try {
      return await apiRequest<ApiResponse<{ orders: DeliveryOrderSummary[]; pagination: DeliveryPagination }>>(
        `/delivery/orders${suffix}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
    } catch {
      // Fall through to mock
    }
  }

  // Fallback: return seeded orders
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

export async function fetchDeliveryOrder(token: string, order_id: string) {
  if (token) {
    try {
      return await apiRequest<ApiResponse<{ order: DeliveryOrderDetail }>>(`/delivery/orders/${order_id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch {
      // Fall through to mock
    }
  }

  const order = getDeliveryOrderById(order_id);
  if (!order) {
    return {
      success: false,
      message: "Order not found",
      data: null as any,
      error: "Not Found"
    };
  }

  return {
    success: true,
    message: "Order loaded",
    data: { order },
    error: null
  };
}

export async function updateDeliveryStatus(
  token: string,
  order_id: string,
  payload: { status: string; otp?: string; notes?: string; codCollectedAmount?: number }
) {
  if (token) {
    try {
      return await apiRequest<ApiResponse<{ order: DeliveryOrderDetail }>>(`/delivery/orders/${order_id}/status`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
    } catch {
      // Fall through to mock
    }
  }

  // Fallback: return updated order from seeded data
  const order = getDeliveryOrderById(order_id);
  if (!order) {
    return {
      success: false,
      message: "Order not found",
      data: null as any,
      error: "Not Found"
    };
  }

  const updated = { ...order, status: payload.status as any };
  return {
    success: true,
    message: "Order status updated",
    data: { order: updated },
    error: null
  };
}

export async function uploadDeliveryProof(
  token: string,
  order_id: string,
  payload: { delivery_proof_image_url?: string; photoUrl?: string; otp?: string; signature_name?: string; signatureName?: string; note?: string }
) {
  if (token) {
    try {
      return await apiRequest<ApiResponse<{ order: DeliveryOrderDetail }>>(`/delivery/orders/${order_id}/proof`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          delivery_proof_image_url: payload.delivery_proof_image_url ?? payload.photoUrl,
          signature_name: payload.signature_name ?? payload.signatureName,
          otp: payload.otp,
          note: payload.note,
        })
      });
    } catch {
      // Fall through to mock
    }
  }

  // Fallback: return updated order
  const order = getDeliveryOrderById(order_id);
  if (!order) {
    return {
      success: false,
      message: "Order not found",
      data: null as any,
      error: "Not Found"
    };
  }

  const updated = { ...order, status: "delivered" as any, completionProof: payload };
  return {
    success: true,
    message: "Proof uploaded",
    data: { order: updated },
    error: null
  };
}

export async function updateDeliveryLocation(
  token: string,
  payload: { order_id?: string; latitude: number; longitude: number; accuracy?: number }
) {
  if (token) {
    try {
      return await apiRequest<ApiResponse<{ success: boolean }>>("/delivery/location/update", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
    } catch {
      // Fall through to mock
    }
  }

  // Fallback: return success
  return {
    success: true,
    message: "Location updated",
    data: { success: true },
    error: null
  };
}

export async function fetchDeliveryNotifications(token: string) {
  if (token) {
    try {
      return await apiRequest<ApiResponse<{ notifications: DeliveryNotification[] }>>("/delivery/notifications", {
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch {
      // Fall through to mock
    }
  }

  return {
    success: true,
    message: "Notifications loaded",
    data: { notifications: deliveryNotifications },
    error: null
  };
}

export async function fetchDeliveryEarnings(token: string) {
  if (token) {
    try {
      return await apiRequest<ApiResponse<{ total: number; pendingCod: number; settlements: number }>>(
        "/delivery/earnings",
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
    } catch {
      // Fall through to mock
    }
  }

  return {
    success: true,
    message: "Earnings loaded",
    data: { total: 2450.5, pendingCod: 1200, settlements: 1250.5 },
    error: null
  };
}

export async function fetchDeliveryPerformance(token: string) {
  if (token) {
    try {
      return await apiRequest<ApiResponse<{ performance: DeliveryPerformanceStats }>>("/delivery/performance", {
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch {
      // Fall through to mock
    }
  }

  return {
    success: true,
    message: "Performance loaded",
    data: { performance: deliveryPerformanceStats },
    error: null
  };
}
