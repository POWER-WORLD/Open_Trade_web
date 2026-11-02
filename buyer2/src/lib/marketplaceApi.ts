/**
 * Marketplace API Client
 *
 * Provides a resilient data-fetching layer for the buyer storefront.
 * Directly unpacks canonical backend API envelopes without intermediary normalization.
 *
 * Supported response shapes:
 *   1. { success: true, data: { items: [...] } }   — canonical envelope
 *   2. { [resourceKey]: [...] }                     — keyed collection (e.g. { products: [...] })
 *   3. Raw array [...]                              — direct array response
 *   4. { success: true, data: [...] }               — data-as-array envelope
 */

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

type FetchCollectionOptions = {
  /** Cache tags for Next.js on-demand revalidation (ISR). */
  tags?: string[];
  /** Revalidation interval in seconds. */
  revalidate?: number;
};

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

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

  const record = payload as Record<string, unknown>;

  // Strategy 1 — Canonical envelope: { success, data: { items: [...] } }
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

  // Strategy 2 — Data-as-array envelope: { success, data: [...] }
  if (Array.isArray(record.data)) {
    return record.data as TItem[];
  }

  // Strategy 3 — Keyed collection at root: { products: [...] }
  if (Array.isArray(record[resourceKey])) {
    return record[resourceKey] as TItem[];
  }

  // Strategy 4 — Raw array response
  if (Array.isArray(payload)) {
    return payload as TItem[];
  }

  return [];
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
 * Fetches a collection of items from a marketplace endpoint.
 *
 * @param path         - API path, e.g. "/products"
 * @param resourceKey  - Key used to extract items from the response,
 *                       e.g. "products", "services"
 * @param options      - Optional fetch configuration (cache tags, etc.)
 */
export async function fetchMarketplaceCollection<TItem>(
  path: string,
  resourceKey: string = "items",
  options: FetchCollectionOptions = {},
): Promise<TItem[]> {
  const baseUrl = getMarketplaceApiBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${baseUrl}${normalizedPath}`;

  try {
    const fetchOptions: RequestInit & { next?: { tags?: string[]; revalidate?: number } } = {};

    if (typeof options.revalidate === "number" && options.revalidate > 0) {
      fetchOptions.next = { revalidate: options.revalidate, tags: options.tags };
    } else if (options.tags?.length) {
      fetchOptions.next = { tags: options.tags };
    } else {
      fetchOptions.cache = "no-store";
    }

    const response = await fetch(url, fetchOptions);
    const payload = await response.json();

    if (isErrorResponse(response, payload)) {
      const msg = getErrorMessage(payload, `Marketplace request failed (${response.status})`);
      console.error(`[MarketplaceAPI] Collection fetch failed: ${msg}`, { url, status: response.status });
      if (response.status >= 500) {
        throw new Error(msg);
      }
      return [];
    }

    const items = extractCollection<TItem>(payload, resourceKey);
    return items;
  } catch (error) {
    console.error("[MarketplaceAPI] Collection fetch threw an exception", {
      url,
      resourceKey,
      error: error instanceof Error ? error.message : error,
    });
    // In browser or SSR runtime, propagate error so UI shows error boundary rather than fake empty state
    if (typeof window !== "undefined" || (error instanceof Error && error.message.includes("500"))) {
      throw error;
    }
    return [];
  }
}

/**
 * Options for single marketplace item fetch.
 */
export type FetchSingleOptions = {
  tags?: string[];
  revalidate?: number;
};

export async function fetchMarketplaceSingle<TItem>(
  path: string,
  key: string,
  options: FetchSingleOptions = { revalidate: 60 },
): Promise<TItem | undefined> {
  const baseUrl = getMarketplaceApiBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${baseUrl}${normalizedPath}`;

  try {
    const fetchOptions: RequestInit & { next?: { tags?: string[]; revalidate?: number } } = {};
    if (typeof options.revalidate === "number" && options.revalidate > 0) {
      fetchOptions.next = { revalidate: options.revalidate, tags: options.tags };
    } else {
      fetchOptions.cache = "no-store";
    }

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
