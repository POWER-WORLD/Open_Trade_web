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
  shopId?: string;
  seller_id?: string;
  sellerId?: string;
  shop_name?: string;
  spaceName?: string;
  shop_type?: string;
  spaceType?: string;
  categories?: string[];
  subcategories?: string[];
  shop_logo_url?: string;
  shopLogo?: string;
  shop_banner_url?: string;
  coverBannerImage?: string;
  shopImages?: string[];
  shop_description?: string;
  shopDescription?: string;
  established_year?: number;
  establishedYear?: number;
  business_email?: string;
  businessEmail?: string;
  business_phone?: string;
  businessPhone?: string;
  customer_support_number?: string;
  customerSupportNumber?: string;
  shop_status?: string;
  status?: string;
  location_type?: string;
  locationType?: string;
  storeAddress?: StoreAddress;
  operatingHours?: OperatingHours;
  holidayMode?: boolean;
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
  payload: Partial<Omit<ShopSettings, 'shopId' | 'sellerId'>>;
}): Promise<{ message: string; shop: ShopSettings }> => {
  const result = await apiRequest('/api/shop/me', {
    method: 'PUT',
    token,
    body: payload
  });
  notifyBuyerRevalidation('shops', 'providers');
  return result;
};

