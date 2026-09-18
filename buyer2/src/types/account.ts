export type BuyerProfile = {
  // Canonical fields (SSOT)
  buyer_id: string;
  buyer_full_name: string;
  buyer_email: string;
  buyer_phone_number: string;
  buyer_profile_image?: string;
  buyer_created_at?: string;
  buyer_updated_at?: string;

  // Legacy fields for backward compatibility
  user_id: string;
  full_name: string;
  email: string;
  phone: string;
  email_verified: boolean;
  phone_verified: boolean;
  created_at: string;
  updated_at: string;
};

export type BuyerActivitySummary = {
  cart_items: number;
  wishlist_items: number;
  total_orders: number;
};

export type BuyerAddress = {
  // Canonical fields (SSOT)
  address_id?: string;
  buyer_id: string;
  buyer_full_name?: string;
  buyer_phone_number?: string;
  address_line_1?: string;
  address_line_2?: string;
  address_city?: string;
  address_state?: string;
  address_country?: string;
  address_pin_code?: string;
  address_is_default?: boolean;

  // Legacy fields for backward compatibility
  id: string;
  full_name: string;
  phone: string;
  address_line: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
};

export type BuyerCartItem = {
  // Canonical fields (SSOT)
  product_id?: string;
  service_id?: string;
  order_item_name?: string;
  order_item_price?: number | null;
  order_item_quantity?: number;
  inventory_available_quantity?: number;

  item_id: string;
  item_type: 'product' | 'service';
  product_or_service: 'product' | 'service';
  ref_id: string;
  title: string;
  quantity: number;
  unit_price: number | null;
  currency: string | null;
  thumbnail: string | null;
  in_stock?: boolean;
  available_stock?: number;
  is_available?: boolean;
  availability_status?: 'in_stock' | 'out_of_stock' | 'unavailable' | 'discontinued';
  price_changed?: boolean;
  original_price?: number | null;
  price_difference?: number;
};

export type BuyerWatchlistItem = {
  item_id: string;
  item_type: 'product' | 'service' | 'shop' | 'provider';
  product_or_service: 'product' | 'service' | null;
  ref_id: string;
  title: string;
  thumbnail: string | null;
  created_at: string;
};