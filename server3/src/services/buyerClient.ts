import { rawEnv } from '../config/env';
import { logger } from '../config/logger';

function cleanKey(val: unknown): string {
  return String(val ?? '')
    .trim()
    .replace(/^["']|["']$/g, '');
}

const BUYER_BASE = rawEnv.BUYER_BACKEND_URL.replace(/\/+$/, '');
const SELLER_BASE = rawEnv.SELLER_BACKEND_URL.replace(/\/+$/, '');
const BUYER_KEY = cleanKey(rawEnv.BUYER_INTERNAL_API_KEY || rawEnv.INTERNAL_SERVICE_KEY);
const SELLER_KEY = cleanKey(rawEnv.SELLER_INTERNAL_API_KEY || rawEnv.INTERNAL_SERVICE_KEY);

async function requestInternal<T = any>(
  url: string,
  internalKey: string,
  options: RequestInit = {},
  timeoutMs = 8000,
): Promise<{ ok: boolean; status: number; data: T | null; message?: string }> {
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'x-internal-service-key': internalKey,
        ...(options.headers || {}),
      },
      signal: AbortSignal.timeout(timeoutMs),
    });

    const json = (await res.json().catch(() => null)) as any;
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        data: json,
        message: json?.message || json?.error || `Internal request failed (${res.status})`,
      };
    }

    return { ok: true, status: res.status, data: json as T };
  } catch (error: any) {
    logger.warn({ url, err: error?.message || String(error) }, '[buyerClient] Internal HTTP call failed');
    return {
      ok: false,
      status: 503,
      data: null,
      message: error?.message || 'Upstream internal service unavailable',
    };
  }
}

export const buyerInternalClient = {
  async getOrderById(order_id: string) {
    const res = await requestInternal<any>(
      `${BUYER_BASE}/api/internal/orders/${encodeURIComponent(order_id)}`,
      BUYER_KEY,
      { method: 'GET' },
    );
    return {
      ...res,
      order: res.data?.data?.order ?? null,
    };
  },

  async updateOrderStatus(
    order_id: string,
    payload: {
      order_status?: string;
      order_shipping_status?: string;
      order_payment_status?: string;
      delivery_id?: string | null;
      actor_type?: string;
      changed_by?: string;
      message?: string;
    },
  ) {
    const res = await requestInternal<any>(
      `${BUYER_BASE}/api/internal/orders/${encodeURIComponent(order_id)}/status`,
      BUYER_KEY,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    );
    return {
      ...res,
      order: res.data?.data?.order ?? null,
    };
  },

  async getBookingById(booking_id: string) {
    const res = await requestInternal<any>(
      `${BUYER_BASE}/api/internal/bookings/${encodeURIComponent(booking_id)}`,
      BUYER_KEY,
      { method: 'GET' },
    );
    return {
      ...res,
      booking: res.data?.data?.booking ?? null,
    };
  },

  async updateBookingStatus(
    booking_id: string,
    payload: {
      status?: string;
      completion_status?: string;
      payment_status?: string;
      executor_id?: string;
    },
  ) {
    const res = await requestInternal<any>(
      `${BUYER_BASE}/api/internal/bookings/${encodeURIComponent(booking_id)}/status`,
      BUYER_KEY,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    );
    return {
      ...res,
      booking: res.data?.data?.booking ?? null,
    };
  },
};

export const sellerInternalClient = {
  async getSellerOrShop(shopOrSellerId: string) {
    const res = await requestInternal<any>(
      `${SELLER_BASE}/api/internal/sellers/${encodeURIComponent(shopOrSellerId)}`,
      SELLER_KEY,
      { method: 'GET' },
      5000,
    );
    return {
      ...res,
      seller: res.data?.data?.seller ?? null,
      shop: res.data?.data?.shop ?? null,
    };
  },
};

