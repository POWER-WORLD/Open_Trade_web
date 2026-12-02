/**
 * Client-side request utility for Admin BFF (`/api/admin/*`) endpoints.
 * Provides in-flight GET deduplication, bounded 20s TTL response caching,
 * AbortController/timeout support, automatic write invalidation, and
 * standardized paginated list payload extraction.
 */

export const DEFAULT_ADMIN_CACHE_TTL_MS = 20_000;
export const DEFAULT_ADMIN_TIMEOUT_MS = 12_000;
const MAX_CACHE_ENTRIES = 200;

export interface AdminRequestOptions extends Omit<RequestInit, 'method'> {
  method?: 'GET' | 'HEAD' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  ttlMs?: number;
  timeoutMs?: number;
  bypassCache?: boolean;
  dedupe?: boolean;
}

export interface PaginatedListResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  isPaginated: boolean;
  counts?: Record<string, unknown>;
  summary?: Record<string, unknown>;
}

interface CacheEntry {
  expiresAt: number;
  payload: unknown;
}

export class AdminApiError extends Error {
  readonly status: number;
  readonly payload: unknown;
  readonly isTimeout: boolean;
  readonly isAborted: boolean;

  constructor(
    message: string,
    status: number,
    payload: unknown = null,
    options: { isTimeout?: boolean; isAborted?: boolean } = {}
  ) {
    super(message);
    this.name = 'AdminApiError';
    this.status = status;
    this.payload = payload;
    this.isTimeout = Boolean(options.isTimeout);
    this.isAborted = Boolean(options.isAborted);
  }
}

const responseCache = new Map<string, CacheEntry>();
const inFlightGetRequests = new Map<string, Promise<unknown>>();

function createAbortError(message = 'Request was aborted.'): DOMException {
  return new DOMException(message, 'AbortError');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function pruneExpiredAndOverflowCache(now: number): void {
  for (const [key, entry] of responseCache.entries()) {
    if (entry.expiresAt <= now) {
      responseCache.delete(key);
    }
  }

  while (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (typeof oldestKey === 'string') {
      responseCache.delete(oldestKey);
    } else {
      break;
    }
  }
}

function setCachedResponse(cacheKey: string, payload: unknown, ttlMs: number): void {
  if (ttlMs <= 0) return;
  const now = Date.now();
  pruneExpiredAndOverflowCache(now);
  responseCache.set(cacheKey, {
    expiresAt: now + ttlMs,
    payload,
  });
}

function getCachedResponse<T>(cacheKey: string): T | undefined {
  const entry = responseCache.get(cacheKey);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    responseCache.delete(cacheKey);
    return undefined;
  }
  return entry.payload as T;
}

function raceWithSignal<T>(promise: Promise<T>, signal?: AbortSignal | null): Promise<T> {
  if (!signal) {
    return promise;
  }
  if (signal.aborted) {
    return Promise.reject(new AdminApiError('Request aborted.', 499, null, { isAborted: true }));
  }

  return new Promise<T>((resolve, reject) => {
    const onAbort = () => {
      reject(new AdminApiError('Request aborted.', 499, null, { isAborted: true }));
    };

    signal.addEventListener('abort', onAbort, { once: true });

    promise.then(
      (value) => {
        signal.removeEventListener('abort', onAbort);
        resolve(value);
      },
      (err: unknown) => {
        signal.removeEventListener('abort', onAbort);
        reject(err);
      }
    );
  });
}

function buildCompositeSignal(
  callerSignal: AbortSignal | null | undefined,
  timeoutMs: number
): { signal?: AbortSignal; cleanup: () => void; didTimeout: () => boolean } {
  const hasTimeout = Number.isFinite(timeoutMs) && timeoutMs > 0;
  if (!callerSignal && !hasTimeout) {
    return { signal: undefined, cleanup: () => {}, didTimeout: () => false };
  }

  const controller = new AbortController();
  let timedOut = false;
  let timerId: ReturnType<typeof setTimeout> | undefined;

  const onCallerAbort = () => {
    controller.abort(callerSignal?.reason ?? createAbortError());
  };

  if (callerSignal) {
    if (callerSignal.aborted) {
      controller.abort(callerSignal.reason ?? createAbortError());
    } else {
      callerSignal.addEventListener('abort', onCallerAbort, { once: true });
    }
  }

  if (hasTimeout && !controller.signal.aborted) {
    timerId = setTimeout(() => {
      timedOut = true;
      controller.abort(new DOMException('Request timed out.', 'TimeoutError'));
    }, timeoutMs);
  }

  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup: () => {
      if (timerId !== undefined) clearTimeout(timerId);
      if (callerSignal) {
        callerSignal.removeEventListener('abort', onCallerAbort);
      }
    },
  };
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (isRecord(payload)) {
    const errText = payload.error ?? payload.message;
    if (typeof errText === 'string' && errText.trim()) {
      return errText.trim();
    }
  }
  return fallback;
}

async function executeFetchJson<T>(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  callerSignal?: AbortSignal | null
): Promise<T> {
  const { signal, cleanup, didTimeout } = buildCompositeSignal(callerSignal, timeoutMs);

  try {
    const response = await fetch(url, {
      ...init,
      signal,
      cache: init.cache ?? 'no-store',
    });

    const rawText = await response.text();
    let payload: unknown = null;
    if (rawText) {
      try {
        payload = JSON.parse(rawText);
      } catch {
        payload = rawText;
      }
    }

    if (!response.ok) {
      throw new AdminApiError(
        extractErrorMessage(payload, `Request failed with status ${response.status}.`),
        response.status,
        payload,
        { isTimeout: response.status === 504 }
      );
    }

    return payload as T;
  } catch (err: unknown) {
    if (err instanceof AdminApiError) {
      throw err;
    }
    if (didTimeout() || (err instanceof DOMException && err.name === 'TimeoutError')) {
      throw new AdminApiError('Upstream request timed out.', 504, null, { isTimeout: true });
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new AdminApiError('Request aborted.', 499, null, { isAborted: true });
    }
    const message = err instanceof Error ? err.message : 'Network request failed.';
    throw new AdminApiError(message, 500, null);
  } finally {
    cleanup();
  }
}

/**
 * Invalidates cached GET responses. When `urlPrefix` is omitted, clears the entire cache.
 */
export function invalidateAdminCache(urlPrefix?: string): void {
  if (!urlPrefix) {
    responseCache.clear();
    return;
  }

  for (const key of responseCache.keys()) {
    if (key.startsWith(urlPrefix)) {
      responseCache.delete(key);
    }
  }
}

/**
 * Resets both cached responses and in-flight tracking (intended for unit tests).
 */
export function clearAdminClientState(): void {
  responseCache.clear();
  inFlightGetRequests.clear();
}

/**
 * Returns current cache entry count (intended for observability and unit tests).
 */
export function getAdminCacheSize(): number {
  return responseCache.size;
}

/**
 * Performs a JSON request against the Admin BFF with GET caching/dedup and write invalidation.
 */
export async function adminFetchJson<T = unknown>(
  url: string,
  options: AdminRequestOptions = {}
): Promise<T> {
  const {
    method = 'GET',
    ttlMs = DEFAULT_ADMIN_CACHE_TTL_MS,
    timeoutMs = DEFAULT_ADMIN_TIMEOUT_MS,
    bypassCache = false,
    dedupe = true,
    signal,
    ...restInit
  } = options;

  if (signal?.aborted) {
    throw new AdminApiError('Request aborted.', 499, null, { isAborted: true });
  }

  const normalizedMethod = method.toUpperCase();
  const isMutation =
    normalizedMethod === 'POST' ||
    normalizedMethod === 'PATCH' ||
    normalizedMethod === 'PUT' ||
    normalizedMethod === 'DELETE';

  if (isMutation) {
    invalidateAdminCache();
    const result = await executeFetchJson<T>(
      url,
      { ...restInit, method: normalizedMethod },
      timeoutMs,
      signal
    );
    invalidateAdminCache();
    return result;
  }

  const canCacheGet = normalizedMethod === 'GET' && ttlMs > 0 && restInit.cache !== 'no-store';
  if (canCacheGet && !bypassCache) {
    const cached = getCachedResponse<T>(url);
    if (cached !== undefined) {
      return cached;
    }
  }

  if (normalizedMethod === 'GET' && dedupe) {
    const existing = inFlightGetRequests.get(url);
    if (existing && !bypassCache) {
      return raceWithSignal(existing as Promise<T>, signal);
    }

    const requestPromise = executeFetchJson<T>(
      url,
      { ...restInit, method: 'GET' },
      timeoutMs
    ).then((payload) => {
      if (ttlMs > 0 && restInit.cache !== 'no-store') {
        setCachedResponse(url, payload, ttlMs);
      }
      return payload;
    }).finally(() => {
      if (inFlightGetRequests.get(url) === requestPromise) {
        inFlightGetRequests.delete(url);
      }
    });

    inFlightGetRequests.set(url, requestPromise);
    return raceWithSignal(requestPromise, signal);
  }

  const payload = await executeFetchJson<T>(
    url,
    { ...restInit, method: normalizedMethod },
    timeoutMs,
    signal
  );

  if (canCacheGet) {
    setCachedResponse(url, payload, ttlMs);
  }

  return payload;
}

/**
 * Builds an Admin API URL with non-empty query parameters deterministically ordered.
 */
export function buildAdminQueryUrl(
  basePath: string,
  params: Record<string, string | number | boolean | undefined | null>
): string {
  const searchParams = new URLSearchParams();
  const entries = Object.entries(params).sort(([a], [b]) => a.localeCompare(b));

  for (const [key, rawValue] of entries) {
    if (rawValue === undefined || rawValue === null) continue;
    const text = String(rawValue).trim();
    if (!text) continue;
    searchParams.set(key, text);
  }

  const queryString = searchParams.toString();
  return queryString ? `${basePath}?${queryString}` : basePath;
}

/**
 * Normalizes paginated or legacy unpaginated array payloads from server4 endpoints.
 */
export function extractPaginatedList<T>(
  payload: unknown,
  candidateKeys: string[],
  fallbackPage = 1,
  fallbackLimit = 25
): PaginatedListResult<T> {
  if (Array.isArray(payload)) {
    const items = payload as T[];
    const total = items.length;
    return {
      items,
      total,
      page: fallbackPage,
      limit: fallbackLimit,
      totalPages: Math.max(1, Math.ceil(total / Math.max(1, fallbackLimit))),
      isPaginated: false,
    };
  }

  if (!isRecord(payload)) {
    return {
      items: [],
      total: 0,
      page: fallbackPage,
      limit: fallbackLimit,
      totalPages: 1,
      isPaginated: false,
    };
  }

  let items: T[] = [];
  for (const key of candidateKeys) {
    const candidate = payload[key];
    if (Array.isArray(candidate)) {
      items = candidate as T[];
      break;
    }
  }

  const pagination = isRecord(payload.pagination) ? payload.pagination : null;
  const rawTotal = payload.total ?? pagination?.total ?? payload.count;
  const rawPage = payload.page ?? pagination?.page;
  const rawLimit = payload.limit ?? pagination?.limit;
  const rawTotalPages = payload.totalPages ?? pagination?.totalPages ?? payload.pages;

  const hasPaginationMetadata =
    typeof rawTotal === 'number' ||
    typeof rawPage === 'number' ||
    typeof rawTotalPages === 'number';

  const limit =
    typeof rawLimit === 'number' && rawLimit > 0 ? rawLimit : fallbackLimit;
  const total =
    typeof rawTotal === 'number' && rawTotal >= 0 ? rawTotal : items.length;
  const page =
    typeof rawPage === 'number' && rawPage > 0 ? rawPage : fallbackPage;
  const totalPages =
    typeof rawTotalPages === 'number' && rawTotalPages > 0
      ? rawTotalPages
      : Math.max(1, Math.ceil(total / Math.max(1, limit)));

  return {
    items,
    total,
    page,
    limit,
    totalPages,
    isPaginated: hasPaginationMetadata,
    counts: isRecord(payload.counts) ? payload.counts : undefined,
    summary: isRecord(payload.summary) ? payload.summary : undefined,
  };
}
