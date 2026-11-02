import { clearAuthData, getRefreshToken, getToken, setAuthData } from '@/services/auth';
import type {
  BuyerAddress,
  BuyerBooking,
  BuyerCartItem,
  BuyerOrder,
  BuyerOrderTracking,
  BuyerProfile,
  BuyerWatchlistItem,
  DeleteBuyerAccountInput,
  UpdateBuyerProfileInput,
  BuyerPreferences,
  BuyerUser,
} from '@/types/account';

export function getApiBaseUrl(): string {
  const nextPublicUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (nextPublicUrl) {
    return nextPublicUrl.replace(/\/+$/, "");
  }

  const buyerApiUrl = process.env.BUYER_API_URL?.trim() || process.env.BUYER_BACKEND_URL?.trim();
  if (buyerApiUrl) {
    const clean = buyerApiUrl.replace(/\/+$/, "");
    return clean.endsWith("/api") ? clean : `${clean}/api`;
  }

  return "http://localhost:5002/api";
}

export const API_BASE_URL = getApiBaseUrl();

export const CART_UPDATED_EVENT_NAME = 'buyer:cart-updated';

function notifyCartUpdated(): void {
  if (typeof window === 'undefined') {
    return;
  }

  window.dispatchEvent(new CustomEvent(CART_UPDATED_EVENT_NAME));
}

export interface ApiRequestOptions {
  method?: string;
  body?: unknown;
  requiresAuth?: boolean;
  headers?: Record<string, string>;
  skipAuthRefresh?: boolean;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data: T;
  error?: {
    code?: string;
    details?: unknown;
  };
}

export interface ApiError extends Error {
  status?: number;
  payload?: unknown;
}

const inFlightRequests = new Map<string, Promise<unknown>>();

export function invalidateApiCache(prefix = ''): void {
  if (!prefix) {
    inFlightRequests.clear();
    return;
  }
  for (const key of inFlightRequests.keys()) {
    if (key.includes(prefix)) {
      inFlightRequests.delete(key);
    }
  }
}

export async function apiRequest<T = unknown>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const isGet = method === 'GET';
  const cacheKey = isGet ? `${path}:${options.requiresAuth !== false}` : null;

  if (isGet && cacheKey && inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey) as Promise<T>;
  }

  const execution = (async () => {
    const { response, payload } = await performRequest(path, options);

    if (response.ok) {
      return payload as T;
    }

    if (response.status === 401 && options.requiresAuth && !options.skipAuthRefresh) {
      const refreshedToken = await refreshAccessToken();

      if (refreshedToken) {
        const retry = await performRequest(path, { ...options, skipAuthRefresh: true }, refreshedToken);

        if (retry.response.ok) {
          return retry.payload as T;
        }

        if (retry.response.status === 401) {
          clearAuthData();
        }

        throw buildApiError(retry.response, retry.payload);
      }

      clearAuthData();
    }

    throw buildApiError(response, payload);
  })();

  if (isGet && cacheKey) {
    inFlightRequests.set(cacheKey, execution);
    setTimeout(() => {
      if (inFlightRequests.get(cacheKey) === execution) {
        inFlightRequests.delete(cacheKey);
      }
    }, 600);
  } else {
    if (path.includes('/cart')) invalidateApiCache('/cart');
    if (path.includes('/addresses')) invalidateApiCache('/addresses');
    if (path.includes('/profile')) invalidateApiCache('/profile');
    if (path.includes('/orders')) invalidateApiCache('/orders');
    if (path.includes('/watchlist')) invalidateApiCache('/watchlist');
    if (path.includes('/bookings')) invalidateApiCache('/bookings');
  }

  return execution;
}

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken();

  if (!refreshToken) {
    return null;
  }

  const { response, payload } = await performRequest(
    '/auth/refresh-token',
    {
      method: 'POST',
      body: {
        refresh_token: refreshToken,
      },
      skipAuthRefresh: true,
    },
  );

  if (!response.ok) {
    return null;
  }

  const payloadObj = payload as { data?: { token?: string; user?: unknown; refresh_token?: string } };
  const token = payloadObj?.data?.token;

  if (!token) {
    return null;
  }

  setAuthData(token, payloadObj?.data?.user as BuyerUser, payloadObj?.data?.refresh_token ?? refreshToken);
  return token;
}

async function performRequest(path: string, options: ApiRequestOptions = {}, accessTokenOverride: string | null = null) {
  const { method = 'GET', body, requiresAuth = false, headers = {} } = options;

  const requestHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...headers,
  };

  if (requiresAuth) {
    const token = accessTokenOverride ?? getToken();

    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }
  }

  const baseUrl = getApiBaseUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const response = await fetch(`${baseUrl}${normalizedPath}`, {
    method,
    headers: requestHeaders,
    body: body ? JSON.stringify(body) : undefined,
  });

  let payload: unknown = null;

  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  return { response, payload };
}

function buildApiError(response: Response, payload: unknown): ApiError {
  const payloadObj = payload as { message?: string } | null;
  const message = payloadObj?.message || `Request failed with status ${response.status}`;
  const error: ApiError = new Error(message);
  error.status = response.status;
  error.payload = payload;

  return error;
}

export interface SignupInput {
  buyer_full_name: string;
  buyer_email: string;
  buyer_phone_number: string;
  buyer_password?: string;
  password?: string;
  buyer_email_otp?: string;
}

export interface LoginInput {
  identifier?: string;
  buyer_email?: string;
  buyer_phone_number?: string;
  buyer_password?: string;
  password?: string;
}

export interface AddressInput {
  address_recipient_name: string;
  address_phone_number: string;
  address_line_1: string;
  address_line_2?: string | null;
  address_city: string;
  address_state: string;
  address_country: string;
  address_pin_code: string;
  address_is_default?: boolean;
}

export interface AddCartItemInput {
  item_id: string;
  item_type?: 'product' | 'service';
  product_or_service?: 'product' | 'service';
  order_item_quantity?: number;
  quantity?: number;
  order_item_name?: string;
  title?: string;
  order_item_price?: number;
  price?: number;
  unit_price?: number;
  order_item_currency?: string;
  currency?: string;
  order_item_thumbnail?: string;
  thumbnail?: string;
  seller_id?: string | null;
  shop_id?: string | null;
}

export interface AddWishlistItemInput {
  item_id: string;
  item_type?: 'product' | 'service' | 'shop' | 'provider';
  product_or_service?: 'product' | 'service';
  order_item_name?: string;
  title?: string;
  order_item_thumbnail?: string;
  thumbnail?: string;
  order_item_price?: number;
  price?: number;
  order_item_currency?: string;
  seller_id?: string | null;
  shop_id?: string | null;
}

export interface CreateOrderInput {
  address_id: string;
  order_payment_method?: string;
  seller_id?: string;
  shop_id?: string | null;
  idempotency_key?: string;
  cart_item_ids?: string[];
  buy_now_item?: {
    item_id: string;
    order_item_name?: string;
    order_item_thumbnail?: string;
    order_item_quantity: number;
    order_item_price?: number;
    order_item_currency?: string;
    item_type?: string;
  };
}

export interface CreateBookingInput {
  provider_id: string;
  service_id: string;
  seller_id?: string;
  service_name?: string;
  booking_date: string;
  time_slot: string;
  price: number;
  notes?: string;
}

export const authApi = {
  sendSignupOtp: (input: { buyer_email: string; buyer_phone_number?: string }) =>
    apiRequest<ApiResponse<{ message: string }>>('/auth/signup/send-otp', {
      method: 'POST',
      body: input,
    }),

  signup: (input: SignupInput) =>
    apiRequest<ApiResponse<{ token: string; refresh_token: string; user: BuyerUser }>>('/auth/signup', {
      method: 'POST',
      body: input,
    }),

  login: (input: LoginInput) =>
    apiRequest<ApiResponse<{ token: string; refresh_token: string; user: BuyerUser }>>('/auth/login', {
      method: 'POST',
      body: input,
    }),

  refreshToken: (refreshToken: string) =>
    apiRequest<ApiResponse<{ token: string; refresh_token: string; user: BuyerUser }>>('/auth/refresh-token', {
      method: 'POST',
      body: {
        refresh_token: refreshToken,
      },
      skipAuthRefresh: true,
    }),

  sendOtp: (input: { email: string; purpose: 'signup' | 'login' | 'password_reset' | 'email_change' }) =>
    apiRequest<ApiResponse<{ message: string }>>('/auth/send-otp', {
      method: 'POST',
      body: input,
    }),

  verifyOtp: (input: { email: string; otp: string; purpose: 'signup' | 'login' | 'password_reset' | 'email_change' }) =>
    apiRequest<ApiResponse<{ verified: boolean }>>('/auth/verify-otp', {
      method: 'POST',
      body: input,
    }),

  resendOtp: (input: { email: string; purpose: 'signup' | 'login' | 'password_reset' | 'email_change' }) =>
    apiRequest<ApiResponse<{ message: string }>>('/auth/resend-otp', {
      method: 'POST',
      body: input,
    }),

  forgotPassword: (input: { email: string }) =>
    apiRequest<ApiResponse<{ message: string }>>('/auth/forgot-password', {
      method: 'POST',
      body: input,
    }),

  resetPassword: (input: { email: string; otp: string; password: string }) =>
    apiRequest<ApiResponse<{ message: string }>>('/auth/reset-password', {
      method: 'POST',
      body: input,
    }),
};

export const buyerApi = {
  getProfile: () =>
    apiRequest<ApiResponse<{ profile: BuyerProfile }>>('/buyer/profile', {
      requiresAuth: true,
    }),

  sendUpdateProfileOtp: (input: { buyer_email?: string; buyer_phone_number?: string }) =>
    apiRequest<ApiResponse<{ message: string }>>('/buyer/profile/send-update-otp', {
      method: 'POST',
      requiresAuth: true,
      body: input,
    }),

  updateProfile: (input: UpdateBuyerProfileInput) =>
    apiRequest<ApiResponse<{ profile: BuyerProfile }>>('/buyer/profile', {
      method: 'PUT',
      requiresAuth: true,
      body: input,
    }),

  changePassword: (input: { current_password: string; new_password: string }) =>
    apiRequest<ApiResponse<{ message: string }>>('/buyer/profile/change-password', {
      method: 'POST',
      requiresAuth: true,
      body: input,
    }),

  updatePreferences: (input: BuyerPreferences | { preferences: BuyerPreferences }) =>
    apiRequest<ApiResponse<{ preferences: BuyerPreferences }>>('/buyer/preferences', {
      method: 'PUT',
      requiresAuth: true,
      body: 'preferences' in input ? input.preferences : input,
    }),

  deleteAccount: (input: DeleteBuyerAccountInput) =>
    apiRequest<ApiResponse<{ message: string }>>('/buyer/account', {
      method: 'DELETE',
      requiresAuth: true,
      body: input,
    }),

  getAddresses: () =>
    apiRequest<ApiResponse<{ items: BuyerAddress[]; addresses?: BuyerAddress[]; total_items: number }>>('/buyer/addresses', {
      requiresAuth: true,
    }),

  addAddress: (input: AddressInput) =>
    apiRequest<ApiResponse<{ address: BuyerAddress; item?: BuyerAddress }>>('/buyer/addresses', {
      method: 'POST',
      requiresAuth: true,
      body: input,
    }),

  updateAddress: (address_id: string | number, input: AddressInput) =>
    apiRequest<ApiResponse<{ address: BuyerAddress; item?: BuyerAddress }>>(`/buyer/addresses/${encodeURIComponent(String(address_id))}`, {
      method: 'PUT',
      requiresAuth: true,
      body: input,
    }),

  deleteAddress: (address_id: string | number) =>
    apiRequest<ApiResponse<{ message: string }>>(`/buyer/addresses/${encodeURIComponent(String(address_id))}`, {
      method: 'DELETE',
      requiresAuth: true,
    }),

  setDefaultAddress: (address_id: string | number) =>
    apiRequest<ApiResponse<{ address: BuyerAddress }>>(`/buyer/addresses/${encodeURIComponent(String(address_id))}/default`, {
      method: 'PATCH',
      requiresAuth: true,
    }),

  getCart: () =>
    apiRequest<ApiResponse<{
      items: BuyerCartItem[];
      total_items: number;
      total_estimated_price: number;
      currency: string;
      has_price_changes?: boolean;
      unavailable_count?: number;
    }>>('/buyer/cart', {
      requiresAuth: true,
    }),

  addCartItem: async (input: AddCartItemInput) => {
    const payload = await apiRequest<ApiResponse<{ item: BuyerCartItem }>>('/buyer/cart/items', {
      method: 'POST',
      requiresAuth: true,
      body: input,
    });

    notifyCartUpdated();
    return payload;
  },

  updateCartItemQuantity: async (item_id: string, order_item_quantity: number) => {
    const payload = await apiRequest<ApiResponse<{ item: BuyerCartItem }>>(`/buyer/cart/items/${encodeURIComponent(item_id)}`, {
      method: 'PATCH',
      requiresAuth: true,
      body: {
        order_item_quantity,
      },
    });

    notifyCartUpdated();
    return payload;
  },

  removeCartItem: async (item_id: string) => {
    const payload = await apiRequest<ApiResponse<{ message: string }>>(`/buyer/cart/items/${encodeURIComponent(item_id)}`, {
      method: 'DELETE',
      requiresAuth: true,
    });

    notifyCartUpdated();
    return payload;
  },

  clearUnavailableCartItems: async () => {
    const payload = await apiRequest<ApiResponse<{ removed_count: number }>>('/buyer/cart/unavailable', {
      method: 'DELETE',
      requiresAuth: true,
    });

    notifyCartUpdated();
    return payload;
  },

  getWatchlist: () =>
    apiRequest<ApiResponse<{ items: BuyerWatchlistItem[]; total_items: number }>>('/buyer/watchlist', {
      requiresAuth: true,
    }),

  getWishlist: () =>
    apiRequest<ApiResponse<{ items: BuyerWatchlistItem[]; total_items: number }>>('/buyer/watchlist', {
      requiresAuth: true,
    }),

  addWatchlistItem: (input: AddWishlistItemInput) =>
    apiRequest<ApiResponse<{ item: BuyerWatchlistItem }>>('/buyer/watchlist/items', {
      method: 'POST',
      requiresAuth: true,
      body: input,
    }),

  addWishlistItem: (input: AddWishlistItemInput) =>
    apiRequest<ApiResponse<{ item: BuyerWatchlistItem }>>('/buyer/watchlist/items', {
      method: 'POST',
      requiresAuth: true,
      body: input,
    }),

  removeWatchlistItem: (item_id: string) =>
    apiRequest<ApiResponse<{ message: string }>>(`/buyer/watchlist/items/${encodeURIComponent(item_id)}`, {
      method: 'DELETE',
      requiresAuth: true,
    }),

  removeWishlistItem: (item_id: string) =>
    apiRequest<ApiResponse<{ message: string }>>(`/buyer/watchlist/items/${encodeURIComponent(item_id)}`, {
      method: 'DELETE',
      requiresAuth: true,
    }),

  moveWatchlistItemToCart: async (item_id: string) => {
    const payload = await apiRequest<ApiResponse<{ item: BuyerCartItem }>>(`/buyer/watchlist/items/${encodeURIComponent(item_id)}/move-to-cart`, {
      method: 'POST',
      requiresAuth: true,
    });

    notifyCartUpdated();
    return payload;
  },

  getOrders: () =>
    apiRequest<ApiResponse<{ items: BuyerOrder[]; total_items: number }>>('/buyer/orders', {
      requiresAuth: true,
    }),

  getOrderById: (order_id: string) =>
    apiRequest<ApiResponse<{ order: BuyerOrder }>>(`/buyer/orders/${encodeURIComponent(order_id)}`, {
      requiresAuth: true,
    }),

  getOrderTracking: (order_id: string) =>
    apiRequest<ApiResponse<BuyerOrderTracking>>(`/buyer/orders/${encodeURIComponent(order_id)}/tracking`, {
      requiresAuth: true,
    }),

  createOrder: (input: CreateOrderInput) =>
    apiRequest<ApiResponse<{ order: BuyerOrder }>>('/buyer/orders', {
      method: 'POST',
      requiresAuth: true,
      body: input,
    }),

  cancelOrder: (order_id: string) =>
    apiRequest<ApiResponse<{ order: BuyerOrder }>>(`/buyer/orders/${encodeURIComponent(order_id)}/cancel`, {
      method: 'PATCH',
      requiresAuth: true,
    }),

  getBookings: () =>
    apiRequest<ApiResponse<{ items: BuyerBooking[]; bookings?: BuyerBooking[]; total_items: number }>>('/buyer/bookings', {
      requiresAuth: true,
    }),

  createBooking: (input: CreateBookingInput) =>
    apiRequest<ApiResponse<{ booking: BuyerBooking }>>('/buyer/bookings', {
      method: 'POST',
      requiresAuth: true,
      body: input,
    }),

  cancelBooking: (booking_id: string) =>
    apiRequest<ApiResponse<{ booking: BuyerBooking }>>(`/buyer/bookings/${encodeURIComponent(booking_id)}/cancel`, {
      method: 'PATCH',
      requiresAuth: true,
    }),
};
