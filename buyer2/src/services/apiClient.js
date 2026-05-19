import { clearAuthData, getRefreshToken, getToken, setAuthData } from '@/services/auth';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.VITE_API_BASE_URL ||
  '';

if (!API_BASE_URL) {
  throw new Error('Buyer API base URL is not configured.');
}

function cleanBaseUrl(value) {
  return String(value || '').replace(/\/+$/, '');
}

function buildApiError(response, payload) {
  const message = payload?.message || `Request failed with status ${response.status}`;
  const error = new Error(message);
  error.status = response.status;
  error.payload = payload;
  return error;
}

async function parsePayload(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function performRequest(path, options = {}, accessTokenOverride = null) {
  const {
    method = 'GET',
    body,
    headers = {},
    requiresAuth = true,
  } = options;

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

  const url = `${cleanBaseUrl(API_BASE_URL)}${path.startsWith('/') ? path : `/${path}`}`;
  const response = await fetch(url, {
    method,
    headers: requestHeaders,
    body: body ? JSON.stringify(body) : undefined,
  });

  const payload = await parsePayload(response);
  return { response, payload };
}

async function refreshAccessToken() {
  const refreshToken = getRefreshToken();

  if (!refreshToken) {
    return null;
  }

  const { response, payload } = await performRequest('/auth/refresh-token', {
    method: 'POST',
    body: {
      refresh_token: refreshToken,
    },
    requiresAuth: false,
  });

  if (!response.ok) {
    return null;
  }

  const nextToken = payload?.data?.token;

  if (!nextToken) {
    return null;
  }

  setAuthData(nextToken, payload?.data?.user, payload?.data?.refresh_token ?? refreshToken);
  return nextToken;
}

export async function apiClient(path, options = {}) {
  const firstAttempt = await performRequest(path, options);

  if (firstAttempt.response.ok) {
    return firstAttempt.payload;
  }

  if (firstAttempt.response.status === 401 && options.requiresAuth !== false) {
    const refreshed = await refreshAccessToken();

    if (refreshed) {
      const retryAttempt = await performRequest(path, options, refreshed);

      if (retryAttempt.response.ok) {
        return retryAttempt.payload;
      }

      if (retryAttempt.response.status === 401) {
        clearAuthData();
      }

      throw buildApiError(retryAttempt.response, retryAttempt.payload);
    }

    clearAuthData();
  }

  throw buildApiError(firstAttempt.response, firstAttempt.payload);
}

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
