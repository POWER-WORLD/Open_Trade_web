import type { ProductData } from "@/lib/productData";
import type { ServiceData } from "@/lib/serviceData";
import type { ServiceProviderData } from "@/types/provider";
import type { ShopData } from "@/types/shop";

export interface HeroBannerMetrics {
  storesCount: number;
  productsCount: number;
  servicesCount: number;
  averageRating: number;
}

export interface CalculateHeroMetricsParams {
  shopsData?: ShopData[];
  productsData?: ProductData[];
  servicesData?: ServiceData[];
  providersData?: ServiceProviderData[];
  explicitMetrics?: Partial<HeroBannerMetrics>;
}

/**
 * Standardized count formatter for hero and showcase banner metrics.
 * Safely handles 0, null, undefined, and non-numeric inputs.
 * For counts >= threshold (default: 1000), formats with localized commas and '+' suffix (e.g. 10,000+).
 * For 0 or uncounted values, strictly returns fallbackZero (default: '0').
 */
export function formatHeroMetricCount(
  count: number | undefined | null,
  options?: {
    appendPlusAbove?: number;
    fallbackZero?: string;
  },
): string {
  const fallback = options?.fallbackZero ?? "0";
  if (count === undefined || count === null || Number.isNaN(count) || count <= 0) {
    return fallback;
  }
  const safeCount = Math.floor(count);
  const threshold = options?.appendPlusAbove ?? 1000;
  if (safeCount >= threshold) {
    return `${safeCount.toLocaleString()}+`;
  }
  return safeCount.toLocaleString();
}

/**
 * Standardized rating formatter for hero metrics.
 * Guarantees '0.0 / 5' or '0.0' when unrated or zero, eliminating mock or hardcoded averages.
 */
export function formatHeroRating(
  rating: number | undefined | null,
  options?: {
    showMaxScale?: boolean;
    fallback?: string;
  },
): string {
  const showMaxScale = options?.showMaxScale ?? true;
  const fallbackVal = options?.fallback ?? "0.0";
  if (rating === undefined || rating === null || Number.isNaN(rating) || rating <= 0) {
    return showMaxScale ? `${fallbackVal} / 5` : fallbackVal;
  }
  const clamped = Math.min(5, Math.max(0, rating));
  const formatted = clamped.toFixed(1);
  return showMaxScale ? `${formatted} / 5` : formatted;
}

/**
 * Dynamically computes aggregate marketplace hero metrics from active catalog entities.
 * Strictly guarantees honest zero handling when entities or ratings are empty.
 */
export function calculateHeroMetrics({
  shopsData,
  productsData,
  servicesData,
  providersData,
  explicitMetrics,
}: CalculateHeroMetricsParams): HeroBannerMetrics {
  // 1. Stores Count
  let storesCount = 0;
  if (typeof explicitMetrics?.storesCount === "number" && !Number.isNaN(explicitMetrics.storesCount)) {
    storesCount = Math.max(0, explicitMetrics.storesCount);
  } else if (Array.isArray(shopsData)) {
    storesCount = shopsData.filter((shop) => {
      if (!shop) return false;
      const status = (shop.status || "").toLowerCase();
      return status !== "inactive" && status !== "suspended" && status !== "deleted";
    }).length;
  }

  // 2. Products Count
  let productsCount = 0;
  if (typeof explicitMetrics?.productsCount === "number" && !Number.isNaN(explicitMetrics.productsCount)) {
    productsCount = Math.max(0, explicitMetrics.productsCount);
  } else if (Array.isArray(productsData)) {
    productsCount = productsData.filter((product) => {
      if (!product) return false;
      const status = (product.status || "").toLowerCase();
      return status !== "inactive" && status !== "draft" && status !== "archived";
    }).length;
  }

  // 3. Services Count
  let servicesCount = 0;
  if (typeof explicitMetrics?.servicesCount === "number" && !Number.isNaN(explicitMetrics.servicesCount)) {
    servicesCount = Math.max(0, explicitMetrics.servicesCount);
  } else if (Array.isArray(servicesData)) {
    servicesCount = servicesData.filter((service) => {
      if (!service) return false;
      const status = (service.status || "").toLowerCase();
      return status !== "inactive" && status !== "draft" && status !== "paused";
    }).length;
  }

  // 4. Average Rating
  let averageRating = 0;
  if (typeof explicitMetrics?.averageRating === "number" && !Number.isNaN(explicitMetrics.averageRating)) {
    averageRating = Math.min(5, Math.max(0, Number(explicitMetrics.averageRating.toFixed(1))));
  } else {
    let ratingSum = 0;
    let ratingCount = 0;

    const accumulateRating = (val: unknown) => {
      const num = typeof val === "number" ? val : Number.parseFloat(String(val ?? ""));
      if (!Number.isNaN(num) && num > 0) {
        ratingSum += Math.min(5, Math.max(0, num));
        ratingCount++;
      }
    };

    if (Array.isArray(shopsData)) {
      for (const s of shopsData) {
        if (s.status !== "inactive") accumulateRating(s.rating);
      }
    }

    if (Array.isArray(productsData)) {
      for (const p of productsData) {
        if (p.status !== "inactive") accumulateRating(p.rating);
      }
    }

    if (Array.isArray(servicesData)) {
      for (const sv of servicesData) {
        if (sv.status !== "inactive") accumulateRating(sv.rating);
      }
    }

    if (Array.isArray(providersData)) {
      for (const pv of providersData) {
        accumulateRating(pv.provider_rating ?? pv.rating);
      }
    }

    averageRating = ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(1)) : 0;
  }

  return {
    storesCount,
    productsCount,
    servicesCount,
    averageRating,
  };
}

