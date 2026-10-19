import { apiRequest } from './apiClient';
import { notifyBuyerRevalidation } from './revalidationNotifier';

export interface OperatingHours {
  openingTime?: string;
  closingTime?: string;
  workingDays?: 'mon_sat' | 'mon_sun' | 'custom' | string[];
  holidayMode?: boolean;
}

export interface StoreAddress {
  country?: string;
  state?: string;
  city?: string;
  pincode?: string;
  fullAddress?: string;
  latitude?: number;
  longitude?: number;
  altitude?: number;
  serviceAreas?: string[];
}

export interface ShopSettings {
  shop_id?: string;
  seller_id?: string;
  shop_name?: string;
  shop_type?: string;
  seller_space_categories?: string[];
  seller_space_subcategories?: string[];
  shop_logo_url?: string;
  shop_banner_url?: string;
  shop_images?: string[];
  shop_description?: string;
  established_year?: number;
  business_email?: string;
  business_phone?: string;
  customer_support_number?: string;
  shop_status?: string;
  location_type?: string;
  store_address?: StoreAddress;
  operating_hours?: OperatingHours;
  holiday_mode?: boolean;
}

export const getShopSettings = async ({ token }: { token: string }): Promise<{ shop: ShopSettings }> => {
  return apiRequest('/api/shop/me', {
    method: 'GET',
    token
  });
};

export const updateShopSettings = async ({
  token,
  payload
}: {
  token: string;
  payload: Partial<Omit<ShopSettings, 'shop_id' | 'seller_id'>>;
}): Promise<{ message: string; shop: ShopSettings }> => {
  const result = await apiRequest('/api/shop/me', {
    method: 'PUT',
    token,
    body: payload
  });
  notifyBuyerRevalidation('shops', 'providers');
  return result;
};

