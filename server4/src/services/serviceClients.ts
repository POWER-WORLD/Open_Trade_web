import { env } from '../config/env';

async function fetchFromService(url: string, apiKey: string, options: RequestInit = {}) {
  try {
    const cleanedKey = String(apiKey || 'openedtrade-internal-service-key-2026').replace(/^["']|["']$/g, '').trim();
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'x-internal-service-key': cleanedKey,
        ...(options.headers || {}),
      },
    });

    if (!response.ok) {
      const errorText = await response.text();

      return null;
    }

    return await response.json();
  } catch (error) {

    return null;
  }
}

export const sellerApiClient = {
  async getSellers() {
    const baseUrl = env.SELLER_BACKEND_URL.replace(/\/+$/, '');
    const data = await fetchFromService(`${baseUrl}/api/internal/sellers`, env.SELLER_INTERNAL_API_KEY);
    return data?.data || { sellers: [], shops: [] };
  },

  async getShops() {
    const baseUrl = env.SELLER_BACKEND_URL.replace(/\/+$/, '');
    const data = await fetchFromService(`${baseUrl}/api/internal/shops`, env.SELLER_INTERNAL_API_KEY);
    return data?.data || { shops: [], products: [], services: [], sellers: [] };
  },

  async getProducts() {
    const baseUrl = env.SELLER_BACKEND_URL.replace(/\/+$/, '');
    const data = await fetchFromService(`${baseUrl}/api/internal/products`, env.SELLER_INTERNAL_API_KEY);
    return data?.data || [];
  },

  async getServices() {
    const baseUrl = env.SELLER_BACKEND_URL.replace(/\/+$/, '');
    const data = await fetchFromService(`${baseUrl}/api/internal/services`, env.SELLER_INTERNAL_API_KEY);
    return data?.data || [];
  },

  async getSellerById(id: string) {
    const baseUrl = env.SELLER_BACKEND_URL.replace(/\/+$/, '');
    const data = await fetchFromService(`${baseUrl}/api/internal/sellers/${encodeURIComponent(id)}`, env.SELLER_INTERNAL_API_KEY);
    return data?.data || null;
  },

  async updateSeller(id: string, payload: Record<string, unknown>) {
    const baseUrl = env.SELLER_BACKEND_URL.replace(/\/+$/, '');
    const data = await fetchFromService(`${baseUrl}/api/internal/sellers/${encodeURIComponent(id)}`, env.SELLER_INTERNAL_API_KEY, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return data?.data || null;
  },

  async deleteSeller(id: string) {
    const baseUrl = env.SELLER_BACKEND_URL.replace(/\/+$/, '');
    const data = await fetchFromService(`${baseUrl}/api/internal/sellers/${encodeURIComponent(id)}`, env.SELLER_INTERNAL_API_KEY, {
      method: 'DELETE',
    });
    return data?.status === 'success';
  },
};

export const buyerApiClient = {
  async getBuyers() {
    const baseUrl = env.BUYER_BACKEND_URL.replace(/\/+$/, '');
    const data = await fetchFromService(`${baseUrl}/api/internal/buyers`, env.BUYER_INTERNAL_API_KEY);
    return data?.data?.buyers || [];
  },

  async getBuyerById(id: string) {
    const baseUrl = env.BUYER_BACKEND_URL.replace(/\/+$/, '');
    const data = await fetchFromService(`${baseUrl}/api/internal/buyers/${encodeURIComponent(id)}`, env.BUYER_INTERNAL_API_KEY);
    return data?.data?.buyer || null;
  },

  async updateBuyer(id: string, payload: Record<string, unknown>) {
    const baseUrl = env.BUYER_BACKEND_URL.replace(/\/+$/, '');
    const data = await fetchFromService(`${baseUrl}/api/internal/buyers/${encodeURIComponent(id)}`, env.BUYER_INTERNAL_API_KEY, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return data?.data?.buyer || null;
  },

  async deleteBuyer(id: string) {
    const baseUrl = env.BUYER_BACKEND_URL.replace(/\/+$/, '');
    const data = await fetchFromService(`${baseUrl}/api/internal/buyers/${encodeURIComponent(id)}`, env.BUYER_INTERNAL_API_KEY, {
      method: 'DELETE',
    });
    return data?.status === 'success';
  },

  async getStats() {
    const baseUrl = env.BUYER_BACKEND_URL.replace(/\/+$/, '');
    const data = await fetchFromService(`${baseUrl}/api/internal/stats`, env.BUYER_INTERNAL_API_KEY);
    return data?.data || { totalBuyers: 0, totalOrders: 0, totalBookings: 0, totalRevenue: 0 };
  },

  async getOrders(seller_id?: string) {
    const baseUrl = env.BUYER_BACKEND_URL.replace(/\/+$/, '');
    const query = seller_id ? `?seller_id=${encodeURIComponent(seller_id)}` : '';
    const data = await fetchFromService(`${baseUrl}/api/internal/orders${query}`, env.BUYER_INTERNAL_API_KEY);
    return data?.data?.orders || [];
  },

  async getBookings(sellerIdentifiers?: string[]) {
    const baseUrl = env.BUYER_BACKEND_URL.replace(/\/+$/, '');
    const query = sellerIdentifiers && sellerIdentifiers.length > 0 ? `?seller_identifiers=${encodeURIComponent(sellerIdentifiers.join(','))}` : '';
    const data = await fetchFromService(`${baseUrl}/api/internal/bookings${query}`, env.BUYER_INTERNAL_API_KEY);
    return data?.data?.bookings || [];
  },

  async getCmsPages() {
    const baseUrl = env.BUYER_BACKEND_URL.replace(/\/+$/, '');
    const data = await fetchFromService(`${baseUrl}/api/internal/cms/pages`, env.BUYER_INTERNAL_API_KEY);
    return data?.data || { pages: [], count: 0 };
  },

  async getCmsPage(key: string) {
    const baseUrl = env.BUYER_BACKEND_URL.replace(/\/+$/, '');
    const data = await fetchFromService(`${baseUrl}/api/internal/cms/pages/${key}`, env.BUYER_INTERNAL_API_KEY);
    return data?.data || null;
  },

  async updateCmsPage(key: string, payload: { title: string; content: string }) {
    const baseUrl = env.BUYER_BACKEND_URL.replace(/\/+$/, '');
    const data = await fetchFromService(`${baseUrl}/api/internal/cms/pages/${key}`, env.BUYER_INTERNAL_API_KEY, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    return data?.data || null;
  },

  async getReviews(params?: Record<string, string>) {
    const baseUrl = env.BUYER_BACKEND_URL.replace(/\/+$/, '');
    const query = params && Object.keys(params).length > 0 ? `?${new URLSearchParams(params).toString()}` : '';
    const data = await fetchFromService(`${baseUrl}/api/internal/reviews${query}`, env.BUYER_INTERNAL_API_KEY);
    return data?.data || { items: [], pagination: { total: 0 } };
  },

  async updateReviewStatus(review_id: string, status: string) {
    const baseUrl = env.BUYER_BACKEND_URL.replace(/\/+$/, '');
    const data = await fetchFromService(`${baseUrl}/api/internal/reviews/${encodeURIComponent(review_id)}/status`, env.BUYER_INTERNAL_API_KEY, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status }),
    });
    return data?.data || null;
  },
};

export const workforceApiClient = {
  async getStats() {
    const baseUrl = env.DELIVERY_BACKEND_URL.replace(/\/+$/, '');
    const data = await fetchFromService(`${baseUrl}/api/internal/workforce/stats`, env.DELIVERY_INTERNAL_API_KEY);
    return data?.data || { activeDeliveryAgents: 0, activeServiceOperators: 0 };
  },

  async getWorkers(type?: 'delivery' | 'service' | 'all') {
    const baseUrl = env.DELIVERY_BACKEND_URL.replace(/\/+$/, '');
    const query = type ? `?type=${type}` : '';
    const data = await fetchFromService(`${baseUrl}/api/internal/workforce/workers${query}`, env.DELIVERY_INTERNAL_API_KEY);
    return data?.data || { deliveryWorkers: [], serviceWorkers: [] };
  },

  async getApplications() {
    const baseUrl = env.DELIVERY_BACKEND_URL.replace(/\/+$/, '');
    const data = await fetchFromService(`${baseUrl}/api/internal/workforce/applications`, env.DELIVERY_INTERNAL_API_KEY);
    return data?.data || { deliveryApplications: [], serviceApplications: [] };
  },

  async updateWorker(workerType: 'delivery' | 'service', employeeId: string, updatePayload: Record<string, unknown>) {
    const baseUrl = env.DELIVERY_BACKEND_URL.replace(/\/+$/, '');
    const data = await fetchFromService(`${baseUrl}/api/internal/workforce/worker/update`, env.DELIVERY_INTERNAL_API_KEY, {
      method: 'POST',
      body: JSON.stringify({ workerType, employeeId, updatePayload }),
    });
    return data?.data || null;
  },

  async createDeliveryAssignment(payload: Record<string, unknown>) {
    const baseUrl = env.DELIVERY_BACKEND_URL.replace(/\/+$/, '');
    const data = await fetchFromService(`${baseUrl}/api/internal/workforce/assignments/delivery`, env.DELIVERY_INTERNAL_API_KEY, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data?.data || null;
  },

  async createServiceAssignment(payload: Record<string, unknown>) {
    const baseUrl = env.DELIVERY_BACKEND_URL.replace(/\/+$/, '');
    const data = await fetchFromService(`${baseUrl}/api/internal/workforce/assignments/service`, env.DELIVERY_INTERNAL_API_KEY, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data?.data || null;
  },
};
