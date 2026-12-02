/**
 * Shared TypeScript types for Admin user detail views and subcomponents.
 */

export type UserRole = 'seller' | 'buyer' | 'user';
export type AccountStatus = 'active' | 'inactive' | 'suspended' | 'banned';
export type UserDetailTab = 'profile' | 'storefront' | 'orders' | 'raw';

export interface UserAddressRecord {
  address_recipient_name?: string;
  address_is_default?: boolean;
  address_line_1?: string;
  address_line_2?: string;
  address_city?: string;
  address_state?: string;
  address_pin_code?: string;
  address_phone_number?: string;
}

export interface UserOrderRecord {
  order_id?: string;
  order_total_amount?: number | string;
  order_status?: string;
  order_payment_status?: string;
  order_created_at?: string;
}

export interface UserRecord {
  record_type?: string;
  user_id?: string;
  seller_id?: string;
  buyer_id?: string;
  shop_id?: string;
  seller_full_name?: string;
  buyer_full_name?: string;
  fullName?: string;
  seller_email?: string;
  buyer_email?: string;
  email?: string;
  seller_phone_number?: string;
  buyer_phone_number?: string;
  phone?: string;
  city?: string;
  state?: string;
  seller_email_verified?: boolean;
  buyer_email_verified?: boolean;
  email_verified?: boolean;
  emailVerified?: boolean;
  seller_phone_verified?: boolean;
  buyer_phone_verified?: boolean;
  phone_verified?: boolean;
  phoneVerified?: boolean;
  seller_account_status?: string;
  buyer_account_status?: string;
  account_status?: string;
  seller_verification_status?: string;
  shop_name?: string;
  shopName?: string;
  shop_type?: string;
  shopType?: string;
  shop_status?: string;
  seller_space_categories?: string[];
  seller_space_subcategories?: string[];
  buyer_created_at?: string;
  seller_created_at?: string;
  created_at?: string;
  createdAt?: string;
  addresses?: UserAddressRecord[];
  orders?: UserOrderRecord[];
  [key: string]: unknown;
}

export interface UserFormData {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  accountStatus: string;
  verificationStatus: string;
  shopName: string;
  shopType: string;
  shopStatus: string;
  seller_space_categories: string[];
  seller_space_subcategories: string[];
  newCategoryInput: string;
  newSubcategoryInput: string;
}

export type UpdateUserFieldFn = <K extends keyof UserFormData>(
  field: K,
  value: UserFormData[K]
) => void;

