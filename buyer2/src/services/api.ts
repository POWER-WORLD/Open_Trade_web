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

export const DEFAULT_REQUEST_TIMEOUT_MS = 15000;

export interface ApiRequestOptions {
  method?: string;
  body?: unknown;
  requiresAuth?: boolean;
  headers?: Record<string, string>;
  skipAuthRefresh?: boolean;
  signal?: AbortSignal;
  timeoutMs?: number;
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
    const inFlightPromise = inFlightRequests.get(cacheKey) as Promise<T>;
    if (!options.signal) {
      return inFlightPromise;
    }
    if (options.signal.aborted) {
      return Promise.reject(options.signal.reason ?? new DOMException('The user aborted a request.', 'AbortError'));
    }
    return new Promise<T>((resolve, reject) => {
      const onCallerAbort = () => {
        reject(options.signal?.reason ?? new DOMException('The user aborted a request.', 'AbortError'));
      };
      options.signal?.addEventListener('abort', onCallerAbort, { once: true });
      inFlightPromise.then(
        (val) => {
          options.signal?.removeEventListener('abort', onCallerAbort);
          resolve(val);
        },
        (err) => {
          options.signal?.removeEventListener('abort', onCallerAbort);
          reject(err);
        },
      );
    });
  }

  const execution = (async () => {
    const timeoutMs = options.timeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
    const controller = new AbortController();
    let isTimedOut = false;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    if (timeoutMs > 0 && timeoutMs < Number.POSITIVE_INFINITY) {
      timeoutId = setTimeout(() => {
        isTimedOut = true;
        controller.abort(new Error(`Request timed out after ${timeoutMs}ms for [${method}] ${path}`));
      }, timeoutMs);
    }

    const onUserAbort = () => {
      controller.abort(options.signal?.reason);
    };

    if (options.signal) {
      if (options.signal.aborted) {
        controller.abort(options.signal.reason);
      } else {
        options.signal.addEventListener('abort', onUserAbort, { once: true });
      }
    }

    try {
      const { response, payload } = await performRequest(path, options, null, controller.signal);

      if (response.ok) {
        return payload as T;
      }

      if (response.status === 401 && options.requiresAuth && !options.skipAuthRefresh) {
        const refreshedToken = await refreshAccessToken(controller.signal);

        if (refreshedToken) {
          const retry = await performRequest(path, { ...options, skipAuthRefresh: true }, refreshedToken, controller.signal);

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
    } catch (error: unknown) {
      if (isTimedOut) {
        const timeoutError: ApiError = new Error(`Request timed out after ${timeoutMs}ms for [${method}] ${path}`);
        timeoutError.status = 408;
        timeoutError.payload = { code: 'REQUEST_TIMEOUT', timeoutMs, path };
        throw timeoutError;
      }
      throw error;
    } finally {
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }
      if (options.signal) {
        options.signal.removeEventListener('abort', onUserAbort);
      }
    }
  })();

  if (isGet && cacheKey) {
    inFlightRequests.set(cacheKey, execution);

    const cleanupCache = () => {
      if (inFlightRequests.get(cacheKey) === execution) {
        inFlightRequests.delete(cacheKey);
      }
    };

    if (options.signal) {
      if (options.signal.aborted) {
        cleanupCache();
      } else {
        options.signal.addEventListener('abort', cleanupCache, { once: true });
      }
    }

    execution
      .then(() => {
        setTimeout(cleanupCache, 600);
      })
      .catch(() => {
        cleanupCache();
      });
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

async function refreshAccessToken(signal?: AbortSignal): Promise<string | null> {
  const refreshToken = getRefreshToken();

  if (!refreshToken) {
    return null;
  }

  try {
    const { response, payload } = await performRequest(
      '/auth/refresh-token',
      {
        method: 'POST',
        body: {
          refresh_token: refreshToken,
        },
        skipAuthRefresh: true,
      },
      null,
      signal,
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
  } catch {
    return null;
  }
}

async function performRequest(
  path: string,
  options: ApiRequestOptions = {},
  accessTokenOverride: string | null = null,
  signal?: AbortSignal,
) {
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
    signal,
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
  getProfile: (requestOptions?: Partial<ApiRequestOptions>) =>
    apiRequest<ApiResponse<{ profile: BuyerProfile }>>('/buyer/profile', {
      requiresAuth: true,
      ...requestOptions,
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

  getAddresses: (requestOptions?: Partial<ApiRequestOptions>) =>
    apiRequest<ApiResponse<{ items: BuyerAddress[]; addresses?: BuyerAddress[]; total_items: number }>>('/buyer/addresses', {
      requiresAuth: true,
      ...requestOptions,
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

  getCart: (requestOptions?: Partial<ApiRequestOptions>) =>
    apiRequest<ApiResponse<{
      items: BuyerCartItem[];
      total_items: number;
      total_estimated_price: number;
      currency: string;
      has_price_changes?: boolean;
      unavailable_count?: number;
    }>>('/buyer/cart', {
      requiresAuth: true,
      ...requestOptions,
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

  getWatchlist: (requestOptions?: Partial<ApiRequestOptions>) =>
    apiRequest<ApiResponse<{ items: BuyerWatchlistItem[]; total_items: number }>>('/buyer/watchlist', {
      requiresAuth: true,
      ...requestOptions,
    }),

  getWishlist: (requestOptions?: Partial<ApiRequestOptions>) =>
    apiRequest<ApiResponse<{ items: BuyerWatchlistItem[]; total_items: number }>>('/buyer/watchlist', {
      requiresAuth: true,
      ...requestOptions,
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

  getOrders: (requestOptions?: Partial<ApiRequestOptions>) =>
    apiRequest<ApiResponse<{ items: BuyerOrder[]; total_items: number }>>('/buyer/orders', {
      requiresAuth: true,
      ...requestOptions,
    }),

  getOrderById: (order_id: string, requestOptions?: Partial<ApiRequestOptions>) =>
    apiRequest<ApiResponse<{ order: BuyerOrder }>>(`/buyer/orders/${encodeURIComponent(order_id)}`, {
      requiresAuth: true,
      ...requestOptions,
    }),

  getOrderTracking: (order_id: string, requestOptions?: Partial<ApiRequestOptions>) =>
    apiRequest<ApiResponse<BuyerOrderTracking>>(`/buyer/orders/${encodeURIComponent(order_id)}/tracking`, {
      requiresAuth: true,
      ...requestOptions,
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

  getBookings: (requestOptions?: Partial<ApiRequestOptions>) =>
    apiRequest<ApiResponse<{ items: BuyerBooking[]; bookings?: BuyerBooking[]; total_items: number }>>('/buyer/bookings', {
      requiresAuth: true,
      ...requestOptions,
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
