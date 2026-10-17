import { apiRequest } from '@/services/api';

/**
 * Standardized API client for communication and auxiliary services.
 * Reuses the core resilient request pipeline and in-flight deduplication from api.js.
 */
export async function apiClient(path, options = {}) {
  return apiRequest(path, {
    requiresAuth: true,
    ...options,
  });
}

/**
 * Converts a params dictionary into a URL query string, omitting null/undefined/empty values.
 */
export function toQueryString(params = {}) {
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
