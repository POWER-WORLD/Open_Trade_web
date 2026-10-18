import { clearAuthData, getRefreshToken, getToken, setAuthData } from '@/services/auth';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  '';

if (!API_BASE_URL) {
  throw new Error('Buyer API base URL is not configured.');
}
const CART_UPDATED_EVENT_NAME = 'buyer:cart-updated';

function notifyCartUpdated() {
  if (typeof window === 'undefined') {
    return;
  }

  window.dispatchEvent(new CustomEvent(CART_UPDATED_EVENT_NAME));
}

const inFlightRequests = new Map();

export function invalidateApiCache(prefix = '') {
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

export async function apiRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const isGet = method === 'GET';
  const cacheKey = isGet ? `${path}:${options.requiresAuth !== false}` : null;

  if (isGet && inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey);
  }

  const execution = (async () => {
    const { response, payload } = await performRequest(path, options);

    if (response.ok) {
      return payload;
    }

    if (response.status === 401 && options.requiresAuth && !options.skipAuthRefresh) {
      const refreshedToken = await refreshAccessToken();

      if (refreshedToken) {
        const retry = await performRequest(path, { ...options, skipAuthRefresh: true }, refreshedToken);

        if (retry.response.ok) {
          return retry.payload;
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

  if (isGet) {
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

async function refreshAccessToken() {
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

  const token = payload?.data?.token;

  if (!token) {
    return null;
  }

  setAuthData(token, payload?.data?.user, payload?.data?.refresh_token ?? refreshToken);
  return token;
}

async function performRequest(path, options = {}, accessTokenOverride = null) {
  const { method = 'GET', body, requiresAuth = false, headers = {} } = options;

  const requestHeaders = {
    'Content-Type': 'application/json',
    ...headers,
  };

  if (requiresAuth) {
    const token = accessTokenOverride ?? getToken();

    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: requestHeaders,
    body: body ? JSON.stringify(body) : undefined,
  });

  let payload = null;

  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  return { response, payload };
}

function buildApiError(response, payload) {
  const message = payload?.message || `Request failed with status ${response.status}`;
  const error = new Error(message);
  error.status = response.status;
  error.payload = payload;

  return error;
}

export const authApi = {
  sendSignupOtp: (input) =>
    apiRequest('/auth/signup/send-otp', {
      method: 'POST',
      body: input,
    }),

  signup: (input) =>
    apiRequest('/auth/signup', {
      method: 'POST',
      body: input,
    }),

  login: (input) =>
    apiRequest('/auth/login', {
      method: 'POST',
      body: input,
    }),

  refreshToken: (refreshToken) =>
    apiRequest('/auth/refresh-token', {
      method: 'POST',
      body: {
        refresh_token: refreshToken,
      },
      skipAuthRefresh: true,
    }),

  sendOtp: (input) =>
    apiRequest('/auth/send-otp', {
      method: 'POST',
      body: input,
    }),

  verifyOtp: (input) =>
    apiRequest('/auth/verify-otp', {
      method: 'POST',
      body: input,
    }),

  resendOtp: (input) =>
    apiRequest('/auth/resend-otp', {
      method: 'POST',
      body: input,
    }),

  forgotPassword: (input) =>
    apiRequest('/auth/forgot-password', {
      method: 'POST',
      body: input,
    }),

  resetPassword: (input) =>
    apiRequest('/auth/reset-password', {
      method: 'POST',
      body: input,
    }),
};

export const buyerApi = {
  getProfile: () =>
    apiRequest('/buyer/profile', {
      requiresAuth: true,
    }),

  sendUpdateProfileOtp: (input) =>
    apiRequest('/buyer/profile/send-update-otp', {
      method: 'POST',
      requiresAuth: true,
      body: input,
    }),

  updateProfile: (input) =>
    apiRequest('/buyer/profile', {
      method: 'PUT',
      requiresAuth: true,
      body: input,
    }),

  changePassword: (input) =>
    apiRequest('/buyer/profile/change-password', {
      method: 'POST',
      requiresAuth: true,
      body: input,
    }),

  updatePreferences: (input) =>
    apiRequest('/buyer/preferences', {
      method: 'PUT',
      requiresAuth: true,
      body: input,
    }),

  deleteAccount: (input) =>
    apiRequest('/buyer/account', {
      method: 'DELETE',
      requiresAuth: true,
      body: input,
    }),

  getAddresses: () =>
    apiRequest('/buyer/addresses', {
      requiresAuth: true,
    }),

  addAddress: (input) =>
    apiRequest('/buyer/addresses', {
      method: 'POST',
      requiresAuth: true,
      body: input,
    }),

  updateAddress: (address_id, input) =>
    apiRequest(`/buyer/addresses/${encodeURIComponent(address_id)}`, {
      method: 'PUT',
      requiresAuth: true,
      body: input,
    }),

  deleteAddress: (address_id) =>
    apiRequest(`/buyer/addresses/${encodeURIComponent(address_id)}`, {
      method: 'DELETE',
      requiresAuth: true,
    }),

  setDefaultAddress: (address_id) =>
    apiRequest(`/buyer/addresses/${encodeURIComponent(address_id)}/default`, {
      method: 'PATCH',
      requiresAuth: true,
    }),

  getCart: () =>
    apiRequest('/buyer/cart', {
      requiresAuth: true,
    }),

  addCartItem: async (input) => {
    const payload = await apiRequest('/buyer/cart/items', {
      method: 'POST',
      requiresAuth: true,
      body: input,
    });

    notifyCartUpdated();
    return payload;
  },

  updateCartItemQuantity: async (item_id, order_item_quantity) => {
    const payload = await apiRequest(`/buyer/cart/items/${encodeURIComponent(item_id)}`, {
      method: 'PATCH',
      requiresAuth: true,
      body: {
        order_item_quantity,
      },
    });

    notifyCartUpdated();
    return payload;
  },

  removeCartItem: async (item_id) => {
    const payload = await apiRequest(`/buyer/cart/items/${encodeURIComponent(item_id)}`, {
      method: 'DELETE',
      requiresAuth: true,
    });

    notifyCartUpdated();
    return payload;
  },

  clearUnavailableCartItems: async () => {
    const payload = await apiRequest('/buyer/cart/unavailable', {
      method: 'DELETE',
      requiresAuth: true,
    });

    notifyCartUpdated();
    return payload;
  },

  getWatchlist: () =>
    apiRequest('/buyer/watchlist', {
      requiresAuth: true,
    }),

  getWishlist: () =>
    apiRequest('/buyer/watchlist', {
      requiresAuth: true,
    }),

  addWatchlistItem: (input) =>
    apiRequest('/buyer/watchlist/items', {
      method: 'POST',
      requiresAuth: true,
      body: input,
    }),

  addWishlistItem: (input) =>
    apiRequest('/buyer/watchlist/items', {
      method: 'POST',
      requiresAuth: true,
      body: input,
    }),

  removeWatchlistItem: (item_id) =>
    apiRequest(`/buyer/watchlist/items/${encodeURIComponent(item_id)}`, {
      method: 'DELETE',
      requiresAuth: true,
    }),

  removeWishlistItem: (item_id) =>
    apiRequest(`/buyer/watchlist/items/${encodeURIComponent(item_id)}`, {
      method: 'DELETE',
      requiresAuth: true,
    }),

  moveWatchlistItemToCart: async (item_id) => {
    const payload = await apiRequest(`/buyer/watchlist/items/${encodeURIComponent(item_id)}/move-to-cart`, {
      method: 'POST',
      requiresAuth: true,
    });

    notifyCartUpdated();
    return payload;
  },

  getOrders: () =>
    apiRequest('/buyer/orders', {
      requiresAuth: true,
    }),

  getOrderById: (order_id) =>
    apiRequest(`/buyer/orders/${encodeURIComponent(order_id)}`, {
      requiresAuth: true,
    }),

  getOrderTracking: (order_id) =>
    apiRequest(`/buyer/orders/${encodeURIComponent(order_id)}/tracking`, {
      requiresAuth: true,
    }),

  createOrder: (input) =>
    apiRequest('/buyer/orders', {
      method: 'POST',
      requiresAuth: true,
      body: input,
    }),

  cancelOrder: (order_id) =>
    apiRequest(`/buyer/orders/${encodeURIComponent(order_id)}/cancel`, {
      method: 'PATCH',
      requiresAuth: true,
    }),

  getBookings: () =>
    apiRequest('/buyer/bookings', {
      requiresAuth: true,
    }),

  createBooking: (input) =>
    apiRequest('/buyer/bookings', {
      method: 'POST',
      requiresAuth: true,
      body: input,
    }),

  cancelBooking: (booking_id) =>
    apiRequest(`/buyer/bookings/${encodeURIComponent(booking_id)}/cancel`, {
      method: 'PATCH',
      requiresAuth: true,
    }),
};
