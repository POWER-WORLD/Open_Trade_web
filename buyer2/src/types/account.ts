export type BuyerPreferences = {
  theme?: 'light' | 'dark' | 'system';
  language?: string;
  notifications?: {
    email?: boolean;
    push?: boolean;
    sms?: boolean;
  };
};

export type BuyerUser = {
  buyer_id: string;
  user_id?: string;
  buyer_full_name?: string;
  buyer_email?: string;
  buyer_phone_number?: string;
  buyer_profile_image?: string | null;
  buyer_email_verified?: boolean;
  buyer_phone_verified?: boolean;
  buyer_account_status?: string;
  buyer_created_at?: string;
  buyer_updated_at?: string;
  buyer_loyalty_tier?: string;
  buyer_loyalty_points?: number;
  full_name?: string;
  fullName?: string;
  name?: string;
  email?: string;
};

export type BuyerProfile = {
  buyer_id: string;
  user_id: string;
  buyer_full_name: string;
  buyer_email: string;
  buyer_phone_number: string;
  buyer_profile_image?: string | null;
  buyer_email_verified: boolean;
  buyer_phone_verified: boolean;
  buyer_account_status: string;
  buyer_created_at: string;
  buyer_updated_at: string;
  buyer_loyalty_tier?: string;
  buyer_loyalty_points?: number;
  preferences?: BuyerPreferences;
  activity_summary?: BuyerActivitySummary;
};

export type BuyerActivitySummary = {
  cart_items: number;
  wishlist_items: number;
  total_orders: number;
  total_bookings?: number;
  total_addresses?: number;
  total_reviews?: number;
};

export type DeleteBuyerAccountInput = {
  current_password: string;
  confirmation_phrase?: string;
  reason?: string;
};

export type UpdateBuyerProfileInput = {
  buyer_full_name?: string;
  buyer_email?: string;
  buyer_phone_number?: string;
  buyer_profile_image?: string | null;
  buyer_email_otp?: string;
  buyer_phone_otp?: string;
  preferences?: BuyerPreferences;
};

export type BuyerAddress = {
  address_id: string;
  buyer_id: string;
  address_recipient_name: string;
  address_phone_number: string;
  address_line_1: string;
  address_line_2?: string | null;
  address_city: string;
  address_state: string;
  address_country: string;
  address_pin_code: string;
  address_is_default: boolean;
  address_created_at?: string;
  address_updated_at?: string;
};

export type BuyerCartItem = {
  item_id: string;
  item_type: 'product' | 'service';
  product_or_service: 'product' | 'service';
  ref_id: string;
  order_item_name: string;
  order_item_quantity: number;
  order_item_price: number | null;
  order_item_currency: string | null;
  order_item_thumbnail: string | null;
  in_stock?: boolean;
  inventory_available_quantity?: number;
  seller_id?: string | null;
  shop_id?: string | null;
  is_available?: boolean;
  availability_status?: 'in_stock' | 'out_of_stock' | 'unavailable' | 'discontinued';
  price_changed?: boolean;
  original_price?: number | null;
  price_difference?: number;
  cart_created_at?: string;
  cart_updated_at?: string;
};

export type BuyerWatchlistItem = {
  item_id: string;
  item_type: 'product' | 'service' | 'shop' | 'provider';
  product_or_service: 'product' | 'service' | null;
  ref_id: string;
  order_item_name: string;
  order_item_thumbnail: string | null;
  order_item_price?: number | null;
  order_item_currency?: string | null;
  in_stock?: boolean;
  is_available?: boolean;
  cart_created_at?: string;
};

export type BuyerOrderItem = {
  order_item_id: string;
  order_id: string;
  product_id: string;
  order_item_name: string;
  order_item_quantity: number;
  order_item_price: number;
  order_item_total_amount: number;
  order_item_thumbnail?: string | null;
  order_item_currency?: string | null;
  item_type: string;
};

export type BuyerOrderEvent = {
  event_id: string;
  order_id: string;
  previous_status?: string | null;
  status: string;
  new_status?: string;
  actor_type: string;
  changed_by?: string | null;
  message?: string | null;
  timestamp?: string;
  created_at: string;
};

export type BuyerOrder = {
  order_id: string;
  order_number?: string;
  buyer_id: string;
  seller_id: string;
  shop_id?: string | null;
  delivery_id?: string | null;
  delivery_otp?: string | null;
  delivery_otp_expires_at?: string | null;
  delivery_agent_name?: string | null;
  order_total_amount: number;
  order_status: string;
  order_payment_method: string;
  order_payment_status: string;
  order_shipping_status: string;
  order_shipping_address: BuyerAddress;
  order_created_at: string;
  order_updated_at: string;
  order_items: BuyerOrderItem[];
  order_events?: BuyerOrderEvent[];
  invoice_id?: string;
  invoiceId?: string;
  shipping_fee?: number;
  shippingFee?: number;
  tax_amount?: number;
  taxAmount?: number;
  shop_name?: string;
  seller_name?: string;
  sellerName?: string;
  buyer_name?: string;
  buyerName?: string;
  buyer_phone?: string;
  buyerPhone?: string;
};

export type TrackingTimelineStep = {
  key: string;
  label: string;
  description: string;
  completed: boolean;
  current: boolean;
  timestamp?: string | null;
  message?: string | null;
};

export type BuyerOrderTracking = {
  order_id: string;
  order_number: string;
  order_status: string;
  order_shipping_status: string;
  delivery_id?: string | null;
  delivery_otp?: string | null;
  delivery_otp_expires_at?: string | null;
  delivery_agent_name?: string | null;
  timeline?: TrackingTimelineStep[];
  milestones?: Array<{
    key: string;
    label: string;
    is_completed?: boolean;
    is_current?: boolean;
    completed?: boolean;
    current?: boolean;
  }>;
  events: BuyerOrderEvent[];
  shipment?: {
    carrier_name?: string;
    tracking_number?: string;
    estimated_delivery?: string;
    status?: string;
  } | null;
};

export type BuyerBooking = {
  booking_id: string;
  buyer_id: string;
  provider_id: string;
  service_id: string;
  service_name?: string | null;
  booking_date: string;
  time_slot: string;
  price: number;
  notes?: string | null;
  status: string;
  payment_status: string;
  completion_status: string;
  service_otp?: string | null;
  service_otp_expires_at?: string | null;
  executor_name?: string | null;
  executor_phone?: string | null;
  booking_created_at: string;
  booking_updated_at: string;
};