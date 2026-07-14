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
  shopId: string;
  sellerId: string;
  spaceName: string;
  spaceType: string;
  categories: string[];
  subcategories: string[];
  shopLogo?: string;
  coverBannerImage?: string;
  shopImages: string[];
  shopDescription?: string;
  establishedYear?: number;
  businessEmail?: string;
  businessPhone?: string;
  customerSupportNumber?: string;
  status: string;
  locationType: string;
  storeAddress: StoreAddress;
  operatingHours: OperatingHours;
  holidayMode: boolean;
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

