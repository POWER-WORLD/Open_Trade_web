/**
 * Marketplace API Client
 *
 * Provides a resilient data-fetching layer for the buyer storefront.
 * Directly unpacks canonical backend API envelopes without intermediary normalization.
 *
 * Supported response shapes:
 *   1. { success: true, items: [...], total, page, limit, totalPages } — paginated root envelope
 *   2. { success: true, data: { items: [...] } }                      — canonical envelope
 *   3. { [resourceKey]: [...] }                                        — keyed collection
 *   4. Raw array [...]                                                 — direct array response
 *   5. { success: true, data: [...] }                                  — data-as-array envelope
 */

import { normalizeTaxonomyValues } from "@/utils/taxonomy";

export function getMarketplaceApiBaseUrl(): string {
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

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ApiEnvelope<TData> = {
  success?: boolean;
  message?: string;
  data?: TData | null;
  error?: unknown;
  [key: string]: unknown;
};

export type FetchCollectionOptions = {
  /** Cache tags for Next.js on-demand revalidation (ISR). */
  tags?: string[];
  /** Revalidation interval in seconds. Set to 0 for no-store. */
  revalidate?: number;
  /** Optional abort signal for client-side cancellation. */
  signal?: AbortSignal;
};

export type FetchSingleOptions = {
  tags?: string[];
  revalidate?: number;
  signal?: AbortSignal;
};

export type MarketplaceQueryParams = {
  page?: number;
  limit?: number;
  q?: string;
  categories?: string | string[];
  subcategories?: string | string[];
  shop?: string;
  provider?: string;
  sort?: string;
  compact?: boolean | 1;
};

export type PaginatedCollectionResult<TItem> = {
  items: TItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Appends standardized pagination, filtering, and compact-projection query params.
 */
export function buildMarketplaceQueryPath(
  path: string,
  params?: MarketplaceQueryParams,
): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  if (!params) {
    return normalizedPath;
  }

  const search = new URLSearchParams();
  if (typeof params.page === "number" && params.page > 0) {
    search.set("page", String(Math.floor(params.page)));
  }
  if (typeof params.limit === "number" && params.limit > 0) {
    search.set("limit", String(Math.floor(params.limit)));
  }
  if (params.q && params.q.trim()) {
    search.set("q", params.q.trim());
  }
  const normalizedCategories = normalizeTaxonomyValues(params.categories);
  if (normalizedCategories.length > 0) {
    search.set("categories", normalizedCategories.join(","));
  }
  const normalizedSubcategories = normalizeTaxonomyValues(params.subcategories);
  if (normalizedSubcategories.length > 0) {
    search.set("subcategories", normalizedSubcategories.join(","));
  }
  if (params.shop && params.shop.trim()) {
    search.set("shop", params.shop.trim());
  }
  if (params.provider && params.provider.trim()) {
    search.set("provider", params.provider.trim());
  }
  if (params.sort && params.sort.trim()) {
    search.set("sort", params.sort.trim());
  }
  if (params.compact === true || params.compact === 1) {
    search.set("compact", "1");
  }

  const queryString = search.toString();
  if (!queryString) {
    return normalizedPath;
  }

  const separator = normalizedPath.includes("?") ? "&" : "?";
  return `${normalizedPath}${separator}${queryString}`;
}

function buildFetchOptions(
  options: { tags?: string[]; revalidate?: number; signal?: AbortSignal },
  defaultRevalidate?: number,
): RequestInit & { next?: { tags?: string[]; revalidate?: number } } {
  const fetchOptions: RequestInit & { next?: { tags?: string[]; revalidate?: number } } = {};
  const effectiveRevalidate =
    options.revalidate !== undefined ? options.revalidate : defaultRevalidate;

  if (typeof effectiveRevalidate === "number" && effectiveRevalidate > 0) {
    fetchOptions.next = { revalidate: effectiveRevalidate, tags: options.tags };
  } else if (options.tags?.length && effectiveRevalidate !== 0) {
    fetchOptions.next = { tags: options.tags };
  } else {
    fetchOptions.cache = "no-store";
  }

  if (options.signal) {
    fetchOptions.signal = options.signal;
  }

  return fetchOptions;
}

/**
 * Extracts an array of items from a polymorphic API response.
 *
 * The function tries extraction strategies in priority order so the
 * caller never has to care about the backend's envelope shape.
 */
function extractCollection<TItem>(
  payload: unknown,
  resourceKey: string,
): TItem[] {
  if (!payload || typeof payload !== "object") {
    return [];
  }

  if (Array.isArray(payload)) {
    return payload as TItem[];
  }

  const record = payload as Record<string, unknown>;

  // Strategy 1 — Root paginated envelope: { success, items: [...], total, page, limit, totalPages }
  if (Array.isArray(record.items)) {
    return record.items as TItem[];
  }

  // Strategy 2 — Canonical envelope: { success, data: { items: [...] } }
  if (record.data && typeof record.data === "object" && !Array.isArray(record.data)) {
    const dataObj = record.data as Record<string, unknown>;

    if (Array.isArray(dataObj.items)) {
      return dataObj.items as TItem[];
    }

    // Also check for keyed data inside the data object: { data: { products: [...] } }
    if (Array.isArray(dataObj[resourceKey])) {
      return dataObj[resourceKey] as TItem[];
    }
  }

  // Strategy 3 — Data-as-array envelope: { success, data: [...] }
  if (Array.isArray(record.data)) {
    return record.data as TItem[];
  }

  // Strategy 4 — Keyed collection at root: { products: [...] }
  if (Array.isArray(record[resourceKey])) {
    return record[resourceKey] as TItem[];
  }

  return [];
}

function extractPaginationMeta(
  payload: unknown,
  itemCount: number,
  requestedPage?: number,
  requestedLimit?: number,
): Omit<PaginatedCollectionResult<never>, "items"> {
  const fallbackPage = Math.max(1, requestedPage ?? 1);
  const fallbackLimit = Math.max(1, requestedLimit ?? (itemCount || 24));

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return {
      total: itemCount,
      page: fallbackPage,
      limit: fallbackLimit,
      totalPages: Math.max(1, Math.ceil(itemCount / fallbackLimit)),
    };
  }

  const record = payload as Record<string, unknown>;
  const dataObj =
    record.data && typeof record.data === "object" && !Array.isArray(record.data)
      ? (record.data as Record<string, unknown>)
      : undefined;

  const rawTotal = record.total ?? dataObj?.total;
  const rawPage = record.page ?? dataObj?.page;
  const rawLimit = record.limit ?? dataObj?.limit;
  const rawTotalPages = record.totalPages ?? dataObj?.totalPages;

  const total =
    typeof rawTotal === "number" && Number.isFinite(rawTotal) && rawTotal >= 0
      ? rawTotal
      : itemCount;
  const page =
    typeof rawPage === "number" && Number.isFinite(rawPage) && rawPage > 0
      ? rawPage
      : fallbackPage;
  const limit =
    typeof rawLimit === "number" && Number.isFinite(rawLimit) && rawLimit > 0
      ? rawLimit
      : fallbackLimit;
  const totalPages =
    typeof rawTotalPages === "number" && Number.isFinite(rawTotalPages) && rawTotalPages > 0
      ? rawTotalPages
      : Math.max(1, Math.ceil(total / limit));

  return { total, page, limit, totalPages };
}

/**
 * Extracts a single item from a polymorphic API response.
 *
 * Tries:
 *   1. { success, data: { [key]: item } }
 *   2. { success, data: item }        (data is the item itself)
 *   3. { [key]: item }                (root keyed)
 */
function extractSingle<TItem>(
  payload: unknown,
  key: string,
): TItem | undefined {
  if (!payload || typeof payload !== "object") {
    return undefined;
  }

  const record = payload as Record<string, unknown>;

  // Strategy 1 — Envelope with keyed data: { data: { product: {...} } }
  if (record.data && typeof record.data === "object" && !Array.isArray(record.data)) {
    const dataObj = record.data as Record<string, unknown>;

    if (dataObj[key] && typeof dataObj[key] === "object") {
      return dataObj[key] as TItem;
    }

    // If data itself is the canonical item, return it
    if (
      "product_id" in dataObj ||
      "service_id" in dataObj ||
      "shop_id" in dataObj ||
      "provider_id" in dataObj ||
      "id" in dataObj
    ) {
      return dataObj as TItem;
    }
  }

  // Strategy 2 — Root keyed: { product: {...} }
  if (record[key] && typeof record[key] === "object") {
    return record[key] as TItem;
  }

  return undefined;
}

/**
 * Checks whether the response indicates a failure.
 */
function isErrorResponse(response: Response, payload: unknown): boolean {
  if (!response.ok) {
    return true;
  }

  if (payload && typeof payload === "object" && "success" in (payload as Record<string, unknown>)) {
    return (payload as Record<string, unknown>).success === false;
  }

  return false;
}

function getErrorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;
    if (typeof record.message === "string") {
      return record.message;
    }
  }

  return fallback;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Fetches a paginated collection and pagination metadata from a marketplace endpoint.
 */
export async function fetchMarketplacePaginated<TItem>(
  path: string,
  resourceKey: string = "items",
  params?: MarketplaceQueryParams,
  options: FetchCollectionOptions = {},
): Promise<PaginatedCollectionResult<TItem>> {
  const baseUrl = getMarketplaceApiBaseUrl();
  const fullPath = buildMarketplaceQueryPath(path, params);
  const url = `${baseUrl}${fullPath}`;

  try {
    const fetchOptions = buildFetchOptions(options, 60);
    const response = await fetch(url, fetchOptions);
    const payload = await response.json();

    if (isErrorResponse(response, payload)) {
      const msg = getErrorMessage(payload, `Marketplace request failed (${response.status})`);
      console.error(`[MarketplaceAPI] Collection fetch failed: ${msg}`, { url, status: response.status });
      if (response.status >= 500) {
        throw new Error(msg);
      }
      return {
        items: [],
        total: 0,
        page: Math.max(1, params?.page ?? 1),
        limit: Math.max(1, params?.limit ?? 24),
        totalPages: 1,
      };
    }

    const items = extractCollection<TItem>(payload, resourceKey);
    const meta = extractPaginationMeta(payload, items.length, params?.page, params?.limit);
    return { items, ...meta };
  } catch (error) {
    console.error("[MarketplaceAPI] Collection fetch threw an exception", {
      url,
      resourceKey,
      error: error instanceof Error ? error.message : error,
    });
    if (typeof window !== "undefined" || (error instanceof Error && error.message.includes("500"))) {
      throw error;
    }
    return {
      items: [],
      total: 0,
      page: Math.max(1, params?.page ?? 1),
      limit: Math.max(1, params?.limit ?? 24),
      totalPages: 1,
    };
  }
}

/**
 * Fetches a collection of items from a marketplace endpoint.
 *
 * @param path         - API path, e.g. "/products"
 * @param resourceKey  - Key used to extract items from the response,
 *                       e.g. "products", "services"
 * @param options      - Optional fetch configuration (cache tags, revalidate, etc.)
 */
export async function fetchMarketplaceCollection<TItem>(
  path: string,
  resourceKey: string = "items",
  options: FetchCollectionOptions = {},
): Promise<TItem[]> {
  const result = await fetchMarketplacePaginated<TItem>(path, resourceKey, undefined, options);
  return result.items;
}

export async function fetchMarketplaceSingle<TItem>(
  path: string,
  key: string,
  options: FetchSingleOptions = { revalidate: 60 },
): Promise<TItem | undefined> {
  const baseUrl = getMarketplaceApiBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${baseUrl}${normalizedPath}`;

  try {
    const fetchOptions = buildFetchOptions(options, 60);
    const response = await fetch(url, fetchOptions);

    if (response.status === 404) {
      return undefined;
    }

    const payload = await response.json();

    if (isErrorResponse(response, payload)) {
      const msg = getErrorMessage(payload, `Marketplace request failed (${response.status})`);
      console.error(`[MarketplaceAPI] Single fetch failed: ${msg}`, { url, status: response.status });
      return undefined;
    }

    return extractSingle<TItem>(payload, key);
  } catch (error) {
    console.error("[MarketplaceAPI] Single fetch threw an exception", {
      url,
      key,
      error: error instanceof Error ? error.message : error,
    });
    return undefined;
  }
}
