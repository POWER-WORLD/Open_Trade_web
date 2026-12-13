export const NAV_STATE_KEYS = {
  VERIFY_EMAIL: 'seller_verify_email',
  EDIT_PRODUCT: 'seller_edit_product',
  EDIT_SERVICE: 'seller_edit_service',
  INVENTORY_HIGHLIGHT: 'seller_inventory_highlight',
  SERVICE_PRICING_HIGHLIGHT: 'seller_service_pricing_highlight',
} as const;

export type NavStateKey = (typeof NAV_STATE_KEYS)[keyof typeof NAV_STATE_KEYS];

export interface VerifyEmailNavigationState {
  email?: string;
  pendingToken?: string;
}

export interface EditProductNavigationState<TProduct = Record<string, unknown>> {
  product: TProduct;
}

export interface EditServiceNavigationState<TService = Record<string, unknown>> {
  service: TService;
}

export interface InventoryHighlightNavigationState {
  highlight_product_id?: string;
  highlight_product_alt_id?: string;
  highlight_product_ids?: string[];
  highlight_product_name?: string;
}

export interface ServicePricingHighlightNavigationState {
  highlight_service_id?: string;
  highlight_service_alt_id?: string;
  highlight_service_ids?: string[];
  highlight_service_name?: string;
}

const isSessionStorageAvailable = (): boolean =>
  typeof window !== 'undefined' && typeof window.sessionStorage !== 'undefined';

/**
 * Persist typed route-transition state in sessionStorage in an SSR-safe manner.
 */
export function setNavigationState<T>(key: string, value: T): void {
  if (!isSessionStorageAvailable() || !key) return;

  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-browsing access errors.
  }
}

/**
 * Retrieve typed route-transition state from sessionStorage in an SSR-safe manner.
 */
export function getNavigationState<T>(key: string): T | null {
  if (!isSessionStorageAvailable() || !key) return null;

  try {
    const serialized = window.sessionStorage.getItem(key);
    if (!serialized) return null;
    return JSON.parse(serialized) as T;
  } catch {
    return null;
  }
}

/**
 * Remove persisted route-transition state from sessionStorage in an SSR-safe manner.
 */
export function clearNavigationState(key: string): void {
  if (!isSessionStorageAvailable() || !key) return;

  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // Ignore storage access errors.
  }
}
