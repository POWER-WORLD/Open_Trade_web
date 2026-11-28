const sanitizeBaseUrl = (url: string): string => {
  const trimmed = (url || '').trim();
  return trimmed.endsWith('/') ? trimmed.slice(0, -1) : trimmed;
};

const API_BASE_URL = sanitizeBaseUrl(process.env.NEXT_PUBLIC_API_BASE_URL || '');
if (!API_BASE_URL && typeof window !== 'undefined') {
  console.warn('Warning: NEXT_PUBLIC_API_BASE_URL is not set. API calls will be made relative to the current origin.');
}

type UnauthorizedHandler = (error: Error & { status?: number; payload?: unknown }) => void | Promise<void>;

let unauthorizedHandler: UnauthorizedHandler | null = null;

export const setUnauthorizedHandler = (handler: UnauthorizedHandler | null): void => {
  unauthorizedHandler = handler;
};

type ApiRequestOptions = {
  token?: string | null;
  headers?: Record<string, string>;
  body?: unknown;
  method?: string;
  signal?: AbortSignal;
  cacheTtlMs?: number;
  skipCache?: boolean;
  [key: string]: unknown;
};

const DEFAULT_GET_CACHE_TTL_MS = 10_000;
const MAX_CACHE_ENTRIES = 200;
const NON_CACHEABLE_PATH_PREFIXES = ['/api/auth', '/api/financial'];

interface CacheEntry {
  data: unknown;
  expiresAt: number;
}

interface InFlightEntry {
  promise: Promise<unknown>;
  controller: AbortController;
  subscribers: number;
}

const getResponseCache = new Map<string, CacheEntry>();
const inFlightGetRequests = new Map<string, InFlightEntry>();

const isCacheableGetPath = (path: string): boolean => {
  const normalized = path.split('?')[0].toLowerCase();
  return !NON_CACHEABLE_PATH_PREFIXES.some((prefix) => normalized.startsWith(prefix));
};

const buildCacheKey = (path: string, token?: string | null): string => {
  return `${token || 'anon'}::${path}`;
};

const setBoundedCache = (key: string, data: unknown, ttlMs: number): void => {
  if (getResponseCache.size >= MAX_CACHE_ENTRIES && !getResponseCache.has(key)) {
    const oldestKey = getResponseCache.keys().next().value;
    if (oldestKey !== undefined) {
      getResponseCache.delete(oldestKey);
    }
  }
  getResponseCache.set(key, {
    data,
    expiresAt: Date.now() + ttlMs
  });
};

export const clearApiCache = (pathPrefix?: string): void => {
  if (!pathPrefix) {
    getResponseCache.clear();
    return;
  }
  const normalizedPrefix = pathPrefix.toLowerCase();
  for (const key of getResponseCache.keys()) {
    const sepIdx = key.indexOf('::');
    const cachedPath = (sepIdx >= 0 ? key.slice(sepIdx + 2) : key).toLowerCase();
    if (cachedPath.startsWith(normalizedPrefix)) {
      getResponseCache.delete(key);
    }
  }
};

export const isAbortError = (error: unknown): boolean => {
  return error instanceof Error && error.name === 'AbortError';
};

const createAbortError = (): Error => {
  const err = new Error('The operation was aborted.');
  err.name = 'AbortError';
  return err;
};

export const apiRequest = async (path: string, options: ApiRequestOptions = {}) => {
  const {
    token,
    headers = {},
    body,
    signal,
    cacheTtlMs = DEFAULT_GET_CACHE_TTL_MS,
    skipCache = false,
    ...rest
  } = options;

  const method = String(rest.method || 'GET').toUpperCase();

  if (signal?.aborted) {
    throw createAbortError();
  }

  if (method !== 'GET') {
    clearApiCache();
  }

  const canUseCache =
    method === 'GET' &&
    !skipCache &&
    cacheTtlMs > 0 &&
    isCacheableGetPath(path) &&
    Object.keys(headers).length === 0;

  const cacheKey = buildCacheKey(path, token);

  if (canUseCache) {
    const cached = getResponseCache.get(cacheKey);
    if (cached) {
      if (cached.expiresAt > Date.now()) {
        return cached.data;
      }
      getResponseCache.delete(cacheKey);
    }

    const existingInFlight = inFlightGetRequests.get(cacheKey);
    if (existingInFlight) {
      existingInFlight.subscribers += 1;
      if (!signal) {
        return existingInFlight.promise;
      }
      return new Promise((resolve, reject) => {
        const onAbort = () => {
          existingInFlight.subscribers -= 1;
          if (existingInFlight.subscribers <= 0) {
            existingInFlight.controller.abort();
            inFlightGetRequests.delete(cacheKey);
          }
          reject(createAbortError());
        };
        signal.addEventListener('abort', onAbort, { once: true });
        existingInFlight.promise.then(
          (res) => {
            signal.removeEventListener('abort', onAbort);
            resolve(res);
          },
          (err) => {
            signal.removeEventListener('abort', onAbort);
            reject(err);
          }
        );
      });
    }
  }

  const internalController = canUseCache ? new AbortController() : null;
  const effectiveSignal = internalController ? internalController.signal : signal;

  const executeFetch = async () => {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      method,
      signal: effectiveSignal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers
      },
      ...(body ? { body: JSON.stringify(body) } : {})
    });

    const contentType = response.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await response.json() : null;

    if (!response.ok) {
      const error = new Error(data?.message || 'Request failed') as Error & {
        status?: number;
        payload?: unknown;
      };
      error.status = response.status;
      error.payload = data;

      if (response.status === 401 && unauthorizedHandler) {
        await unauthorizedHandler(error);
      }

      throw error;
    }

    if (canUseCache) {
      setBoundedCache(cacheKey, data, cacheTtlMs);
    }

    return data;
  };

  if (!canUseCache || !internalController) {
    return executeFetch();
  }

  const promise = executeFetch().finally(() => {
    if (inFlightGetRequests.get(cacheKey)?.promise === promise) {
      inFlightGetRequests.delete(cacheKey);
    }
  });

  const entry: InFlightEntry = {
    promise,
    controller: internalController,
    subscribers: 1
  };
  inFlightGetRequests.set(cacheKey, entry);

  if (!signal) {
    return promise;
  }

  return new Promise((resolve, reject) => {
    const onAbort = () => {
      entry.subscribers -= 1;
      if (entry.subscribers <= 0) {
        entry.controller.abort();
        inFlightGetRequests.delete(cacheKey);
      }
      reject(createAbortError());
    };
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (res) => {
        signal.removeEventListener('abort', onAbort);
        resolve(res);
      },
      (err) => {
        signal.removeEventListener('abort', onAbort);
        reject(err);
      }
    );
  });
};

export const getApiBaseUrl = () => API_BASE_URL;
