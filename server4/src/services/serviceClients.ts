import { env } from '../config/env';

const DEFAULT_INTERNAL_KEY = 'openedtrade-internal-service-key-2026';

export interface OrdersQueryOptions {
  seller_id?: string;
  seller_identifiers?: string[];
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface BookingsQueryOptions {
  seller_identifiers?: string[];
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, '');
}

function sanitizeKey(apiKey: string): string {
  return String(apiKey || DEFAULT_INTERNAL_KEY)
    .replace(/^["']|["']$/g, '')
    .trim();
}

function formatSafeUrlForLog(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return rawUrl.split('?')[0];
  }
}

async function fetchFromService<T = any>(
  baseUrl: string,
  path: string,
  apiKey: string,
  options: RequestInit = {},
): Promise<T | null> {
  const url = `${normalizeBaseUrl(baseUrl)}${path}`;
  const method = (options.method || 'GET').toUpperCase();
  const safeTarget = formatSafeUrlForLog(url);
  const timeoutSignal = AbortSignal.timeout(env.INTERNAL_SERVICE_TIMEOUT_MS);
  const signal = options.signal
    ? AbortSignal.any([options.signal, timeoutSignal])
    : timeoutSignal;

  try {
    const response = await fetch(url, {
      ...options,
      signal,
      headers: {
        'Content-Type': 'application/json',
        'x-internal-service-key': sanitizeKey(apiKey),
        ...(options.headers || {}),
      },
    });

    if (!response.ok) {
      console.warn(`[ServiceClient] ${method} ${safeTarget} responded with HTTP ${response.status}`);
      return null;
    }

    return (await response.json()) as T;
  } catch (error: any) {
    const reason = error?.name === 'TimeoutError'
      ? `timed out after ${env.INTERNAL_SERVICE_TIMEOUT_MS}ms`
      : error?.message || 'request failed';
    console.warn(`[ServiceClient] ${method} ${safeTarget} error: ${reason}`);
    return null;
  }
}

export const sellerApiClient = {
  async getSellers() {
    const data = await fetchFromService(env.SELLER_BACKEND_URL, '/api/internal/sellers', env.SELLER_INTERNAL_API_KEY);
    return data?.data || { sellers: [], shops: [] };
  },

  async getShops() {
    const data = await fetchFromService(env.SELLER_BACKEND_URL, '/api/internal/shops', env.SELLER_INTERNAL_API_KEY);
    return data?.data || { shops: [], products: [], services: [], sellers: [] };
  },

  async getProducts() {
    const data = await fetchFromService(env.SELLER_BACKEND_URL, '/api/internal/products', env.SELLER_INTERNAL_API_KEY);
    return data?.data || [];
  },

  async getServices() {
    const data = await fetchFromService(env.SELLER_BACKEND_URL, '/api/internal/services', env.SELLER_INTERNAL_API_KEY);
    return data?.data || [];
  },

  async getSellerById(id: string) {
    const data = await fetchFromService(
      env.SELLER_BACKEND_URL,
      `/api/internal/sellers/${encodeURIComponent(id)}`,
      env.SELLER_INTERNAL_API_KEY,
    );
    return data?.data || null;
  },

  async updateSeller(id: string, payload: Record<string, unknown>) {
    const data = await fetchFromService(
      env.SELLER_BACKEND_URL,
      `/api/internal/sellers/${encodeURIComponent(id)}`,
      env.SELLER_INTERNAL_API_KEY,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    );
    return data?.data || null;
  },

  async deleteSeller(id: string) {
    const data = await fetchFromService(
      env.SELLER_BACKEND_URL,
      `/api/internal/sellers/${encodeURIComponent(id)}`,
      env.SELLER_INTERNAL_API_KEY,
      {
        method: 'DELETE',
      },
    );
    return data?.status === 'success';
  },
};

export const buyerApiClient = {
  async getBuyers() {
    const data = await fetchFromService(env.BUYER_BACKEND_URL, '/api/internal/buyers', env.BUYER_INTERNAL_API_KEY);
    return data?.data?.buyers || [];
  },

  async getBuyerById(id: string) {
    const data = await fetchFromService(
      env.BUYER_BACKEND_URL,
      `/api/internal/buyers/${encodeURIComponent(id)}`,
      env.BUYER_INTERNAL_API_KEY,
    );
    return data?.data?.buyer || null;
  },

  async updateBuyer(id: string, payload: Record<string, unknown>) {
    const data = await fetchFromService(
      env.BUYER_BACKEND_URL,
      `/api/internal/buyers/${encodeURIComponent(id)}`,
      env.BUYER_INTERNAL_API_KEY,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    );
    return data?.data?.buyer || null;
  },

  async deleteBuyer(id: string) {
    const data = await fetchFromService(
      env.BUYER_BACKEND_URL,
      `/api/internal/buyers/${encodeURIComponent(id)}`,
      env.BUYER_INTERNAL_API_KEY,
      {
        method: 'DELETE',
      },
    );
    return data?.status === 'success';
  },

  async getStats() {
    const data = await fetchFromService(env.BUYER_BACKEND_URL, '/api/internal/stats', env.BUYER_INTERNAL_API_KEY);
    return data?.data || { totalBuyers: 0, totalOrders: 0, totalBookings: 0, totalRevenue: 0 };
  },

  async getOrdersWithMeta(options: OrdersQueryOptions = {}) {
    const searchParams = new URLSearchParams();
    if (options.seller_id) {
      searchParams.set('seller_id', options.seller_id);
    }
    if (options.seller_identifiers && options.seller_identifiers.length > 0) {
      searchParams.set('seller_identifiers', options.seller_identifiers.join(','));
    }
    if (options.status && options.status !== 'all') {
      searchParams.set('status', options.status);
    }
    if (options.search) {
      searchParams.set('search', options.search);
    }
    if (options.page) {
      searchParams.set('page', String(options.page));
    }
    if (options.limit) {
      searchParams.set('limit', String(options.limit));
    }

    const queryString = searchParams.toString();
    const path = queryString ? `/api/internal/orders?${queryString}` : '/api/internal/orders';
    const data = await fetchFromService(env.BUYER_BACKEND_URL, path, env.BUYER_INTERNAL_API_KEY);
    return {
      orders: Array.isArray(data?.data?.orders) ? data.data.orders : [],
      pagination: data?.data?.pagination || null,
      stats: data?.data?.stats || null,
    };
  },

  async getOrders(seller_id?: string) {
    const result = await this.getOrdersWithMeta(seller_id ? { seller_id } : {});
    return result.orders;
  },

  async getBookingsWithMeta(options: BookingsQueryOptions = {}) {
    const searchParams = new URLSearchParams();
    if (options.seller_identifiers && options.seller_identifiers.length > 0) {
      searchParams.set('seller_identifiers', options.seller_identifiers.join(','));
    }
    if (options.status && options.status !== 'all') {
      searchParams.set('status', options.status);
    }
    if (options.search) {
      searchParams.set('search', options.search);
    }
    if (options.page) {
      searchParams.set('page', String(options.page));
    }
    if (options.limit) {
      searchParams.set('limit', String(options.limit));
    }

    const queryString = searchParams.toString();
    const path = queryString ? `/api/internal/bookings?${queryString}` : '/api/internal/bookings';
    const data = await fetchFromService(env.BUYER_BACKEND_URL, path, env.BUYER_INTERNAL_API_KEY);
    return {
      bookings: Array.isArray(data?.data?.bookings) ? data.data.bookings : [],
      pagination: data?.data?.pagination || null,
      stats: data?.data?.stats || null,
    };
  },

  async getBookings(sellerIdentifiers?: string[]) {
    const result = await this.getBookingsWithMeta(
      sellerIdentifiers && sellerIdentifiers.length > 0
        ? { seller_identifiers: sellerIdentifiers }
        : {},
    );
    return result.bookings;
  },

  async getCmsPages() {
    const data = await fetchFromService(env.BUYER_BACKEND_URL, '/api/internal/cms/pages', env.BUYER_INTERNAL_API_KEY);
    return data?.data || { pages: [], count: 0 };
  },

  async getCmsPage(key: string) {
    const data = await fetchFromService(
      env.BUYER_BACKEND_URL,
      `/api/internal/cms/pages/${encodeURIComponent(key)}`,
      env.BUYER_INTERNAL_API_KEY,
    );
    return data?.data || null;
  },

  async updateCmsPage(key: string, payload: { title: string; content: string }) {
    const data = await fetchFromService(
      env.BUYER_BACKEND_URL,
      `/api/internal/cms/pages/${encodeURIComponent(key)}`,
      env.BUYER_INTERNAL_API_KEY,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
    );
    return data?.data || null;
  },

  async getReviews(params?: Record<string, string>) {
    const normalizedParams: Record<string, string> = {};
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (!value) continue;
        if (key === 'targetType') {
          normalizedParams.target_type = value;
        } else {
          normalizedParams[key] = value;
        }
      }
    }
    const query = Object.keys(normalizedParams).length > 0
      ? `?${new URLSearchParams(normalizedParams).toString()}`
      : '';
    const data = await fetchFromService(
      env.BUYER_BACKEND_URL,
      `/api/internal/reviews${query}`,
      env.BUYER_INTERNAL_API_KEY,
    );
    return data?.data || { items: [], pagination: { total: 0 } };
  },

  async updateReviewStatus(review_id: string, status: string) {
    const data = await fetchFromService(
      env.BUYER_BACKEND_URL,
      `/api/internal/reviews/${encodeURIComponent(review_id)}/status`,
      env.BUYER_INTERNAL_API_KEY,
      {
        method: 'PATCH',
        body: JSON.stringify({ review_status: status, status }),
      },
    );
    return data?.data || null;
  },
};

export const workforceApiClient = {
  async getStats() {
    const data = await fetchFromService(
      env.DELIVERY_BACKEND_URL,
      '/api/internal/workforce/stats',
      env.DELIVERY_INTERNAL_API_KEY,
    );
    return data?.data || { activeDeliveryAgents: 0, activeServiceOperators: 0 };
  },

  async getWorkers(type?: 'delivery' | 'service' | 'all') {
    const query = type ? `?type=${encodeURIComponent(type)}` : '';
    const data = await fetchFromService(
      env.DELIVERY_BACKEND_URL,
      `/api/internal/workforce/workers${query}`,
      env.DELIVERY_INTERNAL_API_KEY,
    );
    return data?.data || { deliveryWorkers: [], serviceWorkers: [] };
  },

  async getApplications() {
    const data = await fetchFromService(
      env.DELIVERY_BACKEND_URL,
      '/api/internal/workforce/applications',
      env.DELIVERY_INTERNAL_API_KEY,
    );
    return data?.data || { deliveryApplications: [], serviceApplications: [] };
  },

  async updateWorker(workerType: 'delivery' | 'service', employeeId: string, updatePayload: Record<string, unknown>) {
    const data = await fetchFromService(
      env.DELIVERY_BACKEND_URL,
      '/api/internal/workforce/worker/update',
      env.DELIVERY_INTERNAL_API_KEY,
      {
        method: 'POST',
        body: JSON.stringify({ workerType, employeeId, updatePayload }),
      },
    );
    return data?.data || null;
  },

  async createDeliveryAssignment(payload: Record<string, unknown>) {
    const url = `${normalizeBaseUrl(env.DELIVERY_BACKEND_URL)}/api/internal/workforce/assignments/delivery`;
    const response = await fetch(url, {
      method: 'POST',
      signal: AbortSignal.timeout(env.INTERNAL_SERVICE_TIMEOUT_MS),
      headers: {
        'Content-Type': 'application/json',
        'x-internal-service-key': sanitizeKey(env.DELIVERY_INTERNAL_API_KEY),
      },
      body: JSON.stringify(payload),
    });
    const json = (await response.json().catch(() => null)) as any;
    if (!response.ok) {
      const err = new Error(json?.message || `Delivery assignment failed (${response.status})`);
      (err as any).statusCode = response.status;
      throw err;
    }
    return json?.data || null;
  },

  async createServiceAssignment(payload: Record<string, unknown>) {
    const url = `${normalizeBaseUrl(env.DELIVERY_BACKEND_URL)}/api/internal/workforce/assignments/service`;
    const response = await fetch(url, {
      method: 'POST',
      signal: AbortSignal.timeout(env.INTERNAL_SERVICE_TIMEOUT_MS),
      headers: {
        'Content-Type': 'application/json',
        'x-internal-service-key': sanitizeKey(env.DELIVERY_INTERNAL_API_KEY),
      },
      body: JSON.stringify(payload),
    });
    const json = (await response.json().catch(() => null)) as any;
    if (!response.ok) {
      const err = new Error(json?.message || `Service assignment failed (${response.status})`);
      (err as any).statusCode = response.status;
      throw err;
    }
    return json?.data || null;
  },
};
