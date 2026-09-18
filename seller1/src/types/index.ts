export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'packed'
  | 'pickup_requested'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'returned'
  | 'refunded';

export type OrderFilterStatus = OrderStatus | 'all';

export interface OrderItem {
  // Canonical fields (SSOT)
  product_id?: string;
  product_name?: string;
  product_price?: number;
  order_id?: string;

  // Legacy fields
  id: string;
  productId: string;
  title: string;
  sku: string;
  quantity: number;
  price: number;
  totalPrice: number;
  thumbnail?: string;
  currency?: string;
}

export interface Order {
  // Canonical fields (SSOT)
  order_id?: string;
  buyer_id?: string;
  seller_id?: string;
  shop_id?: string;
  delivery_id?: string;
  order_status?: OrderStatus;
  order_total_amount?: number;
  order_payment_status?: string;
  order_payment_method?: string;
  order_shipping_status?: string;
  order_created_at?: string;

  // Legacy fields
  id: string;
  invoiceId: string;
  trackingId: string;
  buyerId: string;
  buyerName: string;
  buyerPhone: string;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: string;
  deliveryStatus: string;
  shippingProvider: string;
  trackingNumber: string;
  expectedDeliveryAt: string;
  returnStatus: string;
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
  address: Record<string, unknown> | null;
  items: OrderItem[];
}

export type BookingStatus =
  | 'pending'
  | 'confirmed'
  | 'executor_assigned'
  | 'in_progress'
  | 'paused'
  | 'completed'
  | 'cancelled'
  | 'failed';

export type BookingFilterStatus = BookingStatus | 'all';

export interface Booking {
  // Canonical fields (SSOT)
  booking_id?: string;
  buyer_id?: string;
  service_id?: string;
  service_name?: string;
  provider_id?: string;

  // Legacy fields
  id: string;
  buyerId: string;
  serviceId: string;
  buyerName: string;
  buyerPhone: string;
  serviceName: string;
  serviceImage: string;
  serviceCategory: string;
  executorId: string;
  executorName: string;
  executorPhone: string;
  status: BookingStatus;
  notes: string;
  bookingDate: string;
  timeSlot: string;
  location: string;
  paymentStatus: string;
}

export interface User {
  // Canonical fields (SSOT)
  seller_id?: string;
  seller_full_name?: string;
  seller_email?: string;
  seller_phone_number?: string;
  seller_profile_image?: string;
  shop_id?: string;
  shop_name?: string;

  // Legacy fields
  id?: string;
  email?: string;
  shopId?: string;
  subcategories?: string[];
  [key: string]: any;
}
