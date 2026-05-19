export type BuyerProfile = {
  user_id: string;
  buyer_id: string;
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
  id: string;
  buyer_id: string;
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
  item_id: string;
  item_type: 'product' | 'service';
  product_or_service: 'product' | 'service';
  ref_id: string;
  title: string;
  quantity: number;
  unit_price: number | null;
  currency: string | null;
  thumbnail: string | null;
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