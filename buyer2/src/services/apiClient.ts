import { apiRequest } from '@/services/api';
import type { ApiRequestOptions } from '@/services/api';

/**
 * Standardized API client for communication and auxiliary services.
 * Reuses the resilient request pipeline and in-flight deduplication from api.ts.
 */
export async function apiClient<T = Record<string, unknown>>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  return apiRequest<T>(path, {
    requiresAuth: true,
    ...options,
  });
}

/**
 * Converts a params dictionary into a URL query string, omitting null/undefined/empty values.
 */
export function toQueryString(params: Record<string, unknown> = {}): string {
  const urlParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return;
    }

    urlParams.set(key, String(value));
  });

  const query = urlParams.toString();
  return query ? `?${query}` : '';
}
