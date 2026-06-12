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
  id?: string;
  email?: string;
  shopId?: string;
  shop_id?: string;
  subcategories?: string[];
  [key: string]: any;
}
