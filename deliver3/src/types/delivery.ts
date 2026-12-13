import type { OtpStatus } from "@/types/workforce";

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
  address_line_1: string;
  address_line_2?: string;
  address_city: string;
  address_state: string;
  address_pin_code: string;
  address_country: string;

  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  country?: string;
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
  // Canonical fields (SSOT)
  product_id: string;
  order_item_id?: string;
  order_item_name?: string;
  order_item_quantity?: number;
  order_item_price?: number;
  order_item_total_amount?: number;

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
  delivery_proof_image_url?: string | null;
  photoUrl?: string | null;
  otpRequired: boolean;
  signature_name?: string | null;
  signatureName?: string | null;
  note?: string | null;
}

export interface DeliveryOrderSummary {
  // Canonical fields (SSOT)
  order_id: string;
  buyer_id?: string;
  buyer_full_name?: string;
  buyer_phone_number?: string | null;
  delivery_id?: string;
  order_status?: DeliveryStatus;
  order_total_amount?: number;
  order_payment_method?: PaymentType;
  order_created_at?: string;
  order_updated_at?: string;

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
  otpStatus?: OtpStatus;
  createdAt: string;
  updatedAt: string;
}

export interface DeliveryOrderDetail extends DeliveryOrderSummary {
  // Canonical fields (SSOT)
  shop_id: string | null;
  seller_id: string | null;
  delivery_status?: DeliveryStatus;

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
  // Canonical fields (SSOT)
  notification_id?: string;
  notification_title?: string;
  notification_content?: string;
  notification_severity?: "info" | "warning" | "urgent";
  notification_is_read?: boolean;
  notification_created_at?: string;

  id: string;
  title: string;
  body: string;
  categories: string[];
  subcategories: string[];
  severity: "info" | "warning" | "urgent";
  createdAt: string;
  isRead: boolean;
}
