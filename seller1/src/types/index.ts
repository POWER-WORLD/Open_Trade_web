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
  product_id: string;
  product_name: string;
  product_price: number;
  order_id: string;
  sku: string;
  quantity: number;
  total_price: number;
  thumbnail?: string;
  currency?: string;
}

export interface Order {
  order_id: string;
  buyer_id: string;
  seller_id: string;
  shop_id: string;
  delivery_id?: string;
  order_status: OrderStatus;
  order_total_amount: number;
  order_payment_status: string;
  order_payment_method: string;
  order_shipping_status: string;
  order_tracking_id?: string;
  order_tracking_number?: string;
  order_shipping_provider?: string;
  order_expected_delivery_at?: string;
  order_return_status?: string;
  order_created_at: string;
  order_updated_at?: string;
  buyer_full_name?: string;
  buyer_phone_number?: string;
  buyer_name?: string;
  buyer_phone?: string;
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
  booking_id: string;
  buyer_id: string;
  service_id: string;
  service_name: string;
  provider_id: string;
  buyer_full_name?: string;
  buyer_phone_number?: string;
  buyer_name?: string;
  buyer_phone?: string;
  service_image?: string;
  service_category?: string;
  executor_id?: string;
  executor_name?: string;
  executor_phone?: string;
  booking_status: BookingStatus;
  notes?: string;
  booking_date?: string;
  time_slot?: string;
  location?: string;
  payment_status?: string;
}

export interface User {
  seller_id?: string;
  seller_full_name?: string;
  seller_email?: string;
  seller_phone_number?: string;
  seller_profile_image?: string;
  shop_id?: string;
  shop_name?: string;
  seller_space_categories?: string[];
  seller_space_subcategories?: string[];
  [key: string]: any;
}
