/**
 * CMS & Platform Metrics Dynamic Resolution Engine
 *
 * Implements pure calculations and API fetchers for dynamic platform metrics
 * displayed across CMS layouts and storefront footers.
 *
 * Eliminates all hardcoded static metrics ({ value: '5M+', label: 'Active Buyers' }, etc.)
 * and ensures honest zero handling without NaN, undefined, or artificial fallback numbers.
 */

import { getMarketplaceApiBaseUrl } from "@/lib/marketplaceApi";

export interface PlatformCmsMetrics {
  activeBuyers: number;
  verifiedMerchants: number;
  logisticHubs: number;
  platformRating: number;
  liveProducts?: number;
  topServices?: number;
  totalReviews?: number;
}

export interface PlatformCmsStatItem {
  value: string;
  label: string;
  rawCount?: number;
  rawRating?: number;
  helperText?: string;
}

/**
 * Formats large platform metric counts honestly.
 * If null, undefined, negative, or not finite, returns "0".
 * Formats:
 * - >= 1,000,000 => e.g. "5M+", "1.5M+"
 * - >= 1,000 => e.g. "50K+", "1.2K+"
 * - < 1,000 => exact integer as string e.g. "0", "12", "120"
 */
export function formatPlatformMetricCount(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value) || value <= 0) {
    return "0";
  }
  const intVal = Math.floor(value);
  if (intVal >= 1_000_000) {
    const formatted = (intVal / 1_000_000).toFixed(1).replace(/\.0$/, "");
    return `${formatted}M+`;
  }
  if (intVal >= 1_000) {
    const formatted = (intVal / 1_000).toFixed(1).replace(/\.0$/, "");
    return `${formatted}K+`;
  }
  return intVal.toLocaleString("en-US");
}

/**
 * Formats platform ratings honestly.
 * If null, undefined, negative, or 0, returns "0.0".
 * Formats to 1 decimal place (e.g. "4.8", "5.0").
 */
export function formatPlatformMetricRating(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value) || value <= 0) {
    return "0.0";
  }
  const clamped = Math.max(0, Math.min(5, value));
  return clamped.toFixed(1);
}

/**
 * Derives the 4 About Us stats items from live metrics with honest zero handling.
 */
export function deriveAboutUsStatItems(metrics: PlatformCmsMetrics | null | undefined): PlatformCmsStatItem[] {
  const safeMetrics: PlatformCmsMetrics = metrics ?? {
    activeBuyers: 0,
    verifiedMerchants: 0,
    logisticHubs: 0,
    platformRating: 0.0,
  };

  const buyersCount = Math.max(0, safeMetrics.activeBuyers ?? 0);
  const merchantsCount = Math.max(0, safeMetrics.verifiedMerchants ?? 0);
  const hubsCount = Math.max(0, safeMetrics.logisticHubs ?? 0);
  const ratingVal = Math.max(0, safeMetrics.platformRating ?? 0);

  return [
    {
      value: formatPlatformMetricCount(buyersCount),
      label: "Active Buyers",
      rawCount: buyersCount,
      helperText: buyersCount === 0 ? "No active buyers recorded" : `${buyersCount.toLocaleString()} active buyers`,
    },
    {
      value: formatPlatformMetricCount(merchantsCount),
      label: "Verified Merchants",
      rawCount: merchantsCount,
      helperText: merchantsCount === 0 ? "No verified merchants yet" : `${merchantsCount.toLocaleString()} verified merchants`,
    },
    {
      value: formatPlatformMetricCount(hubsCount),
      label: "Logistic Hubs",
      rawCount: hubsCount,
      helperText: hubsCount === 0 ? "Logistics expansion in progress" : `${hubsCount.toLocaleString()} logistic hubs`,
    },
    {
      value: formatPlatformMetricRating(ratingVal),
      label: "App Rating Store",
      rawRating: ratingVal,
      helperText: ratingVal === 0 ? "0.0 platform store rating" : `${formatPlatformMetricRating(ratingVal)} app store rating`,
    },
  ];
}

/**
 * Fetches platform metrics from the backend API.
 * Resiliently queries /platform-metrics, falling back to /categories and /shops if needed.
 * Returns honest zero metrics when endpoints return no data or are unreachable.
 */
export async function fetchPlatformCmsMetrics(): Promise<PlatformCmsMetrics> {
  const baseUrl = getMarketplaceApiBaseUrl();

  // Primary: /platform-metrics
  try {
    const res = await fetch(`${baseUrl}/platform-metrics`, {
      next: { revalidate: 60, tags: ["marketplace", "metrics"] },
    });

    if (res.ok) {
      const payload = await res.json();
      const data = payload?.data ?? payload;
      if (data && typeof data === "object") {
        return {
          activeBuyers: Math.max(0, Number(data.total_buyers ?? 0)),
          verifiedMerchants: Math.max(0, Number(data.total_merchants ?? data.total_shops ?? 0)),
          logisticHubs: Math.max(0, Number(data.total_hubs ?? 0)),
          platformRating: Math.max(0, Number(data.average_rating ?? 0)),
          liveProducts: Math.max(0, Number(data.total_products ?? 0)),
          topServices: Math.max(0, Number(data.total_services ?? 0)),
          totalReviews: Math.max(0, Number(data.total_reviews ?? 0)),
        };
      }
    }
  } catch {
    // Fall back to categories & shops aggregation below
  }

  // Fallback: aggregate from /categories
  try {
    const catRes = await fetch(`${baseUrl}/categories`, {
      next: { revalidate: 60, tags: ["marketplace", "categories"] },
    });

    if (catRes.ok) {
      const catPayload = await catRes.json();
      const catData = catPayload?.data ?? catPayload;
      if (catData && typeof catData === "object") {
        return {
          activeBuyers: 0,
          verifiedMerchants: Math.max(0, Number(catData.total_shops ?? 0)),
          logisticHubs: 0,
          platformRating: 0.0,
          liveProducts: Math.max(0, Number(catData.total_products ?? 0)),
          topServices: Math.max(0, Number(catData.total_services ?? 0)),
          totalReviews: 0,
        };
      }
    }
  } catch {
    // Fall through to honest zero fallback
  }

  // Honest zero fallback
  return {
    activeBuyers: 0,
    verifiedMerchants: 0,
    logisticHubs: 0,
    platformRating: 0.0,
    liveProducts: 0,
    topServices: 0,
    totalReviews: 0,
  };
}
