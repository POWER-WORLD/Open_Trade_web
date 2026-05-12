export type DeliveryStatus =
  | "placed"
  | "confirmed"
  | "packed"
  | "assigned"
  | "accepted"
  | "picked_up"
  | "out_for_delivery"
  | "reached_location"
  | "delivered"
  | "rejected"
  | "failed";

export type PaymentType = "prepaid" | "cod";

export type DeliveryPriority = "low" | "medium" | "high" | "urgent";

export interface DeliveryAddress {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  latitude?: number;
  longitude?: number;
}

export interface DeliveryLocation {
  label: string;
  address: string;
  latitude?: number;
  longitude?: number;
}

export interface DeliveryOrderItem {
  productId: string;
  name: string;
  quantity: number;
  price: number;
  totalPrice: number;
  sku?: string;
  thumbnail?: string;
}

export interface DeliveryTimelineStep {
  status: DeliveryStatus;
  label: string;
  timestamp: string | null;
  completed: boolean;
}

export interface DeliveryCODSummary {
  amountDue: number;
  amountCollected: number;
  settlementStatus: "pending" | "submitted" | "settled";
  collectedAt?: string | null;
}

export interface DeliveryProof {
  photoUrl?: string | null;
  otpRequired: boolean;
  signatureName?: string | null;
  note?: string | null;
}

export interface DeliveryOrderSummary {
  orderId: string;
  buyerName: string;
  buyerPhone?: string | null;
  deliveryAddress: DeliveryAddress;
  pickupLocation?: DeliveryLocation | null;
  status: DeliveryStatus;
  paymentType: PaymentType;
  codAmount: number;
  distanceKm?: number | null;
  etaMinutes?: number | null;
  priority: DeliveryPriority;
  createdAt: string;
  updatedAt: string;
}

export interface DeliveryOrderDetail extends DeliveryOrderSummary {
  sellerId?: string | null;
  shopId?: string | null;
  sellerName?: string | null;
  sellerPhone?: string | null;
  items: DeliveryOrderItem[];
  timeline: DeliveryTimelineStep[];
  proof: DeliveryProof;
  codSummary: DeliveryCODSummary;
  notes?: string | null;
}

export interface DeliveryDashboardStats {
  todayDeliveries: number;
  pendingDeliveries: number;
  completedDeliveries: number;
  activeDeliveries: number;
  codPending: number;
  earningsToday: number;
  customerRating: number;
  performanceScore: number;
}

export interface DeliveryPerformanceStats {
  completedDeliveries: number;
  averageDeliveryMinutes: number;
  totalEarnings: number;
  customerRating: number;
  completionRate: number;
  failedDeliveries: number;
}

export interface DeliveryPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface DeliveryNotification {
  id: string;
  title: string;
  body: string;
  category: string;
  severity: "info" | "warning" | "urgent";
  createdAt: string;
  isRead: boolean;
}
