/**
 * Global standardized formatters with caching.
 * Caches Intl.NumberFormat instances to avoid expensive constructor overhead in render loops.
 */

const numberFormatters = new Map<string, Intl.NumberFormat>();

function getCurrencyFormatter(currency: string = "USD", fractionDigits: number = 2): Intl.NumberFormat {
  const safeCurrency = (currency || "USD").toUpperCase();
  const cacheKey = `${safeCurrency}-${fractionDigits}`;

  let formatter = numberFormatters.get(cacheKey);
  if (!formatter) {
    try {
      formatter = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: safeCurrency,
        maximumFractionDigits: fractionDigits,
        minimumFractionDigits: fractionDigits > 0 ? 2 : 0,
      });
    } catch {
      formatter = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: fractionDigits,
      });
    }
    numberFormatters.set(cacheKey, formatter);
  }
  return formatter;
}

/**
 * Formats a monetary value using cached Intl.NumberFormat.
 */
export function formatMoney(
  value: number | string | undefined | null,
  currency: string = "USD",
  fractionDigits: number = 2,
): string {
  if (value === undefined || value === null) {
    return `${currency} 0.00`;
  }
  const num = typeof value === "number" ? value : Number.parseFloat(String(value));
  if (Number.isNaN(num)) {
    return `${currency} 0.00`;
  }
  return getCurrencyFormatter(currency, fractionDigits).format(num);
}

/**
 * Formats a rating value consistently across cards and headers.
 */
export function formatRating(val: string | number | undefined | null): string {
  if (val === undefined || val === null || val === "") return "—";
  const num = typeof val === "number" ? val : Number.parseFloat(String(val));
  if (Number.isNaN(num) || num <= 0) return "—";
  return num.toFixed(1);
}

/**
 * Formats review counts consistently across cards.
 */
export function formatReviewsCount(val: string | number | undefined | null): string {
  if (val === undefined || val === null || val === "") return "0 Reviews";
  if (typeof val === "number") {
    if (val <= 0) return "0 Reviews";
    if (val >= 1000) return `${(val / 1000).toFixed(1)}k+ Reviews`;
    return `${val} Reviews`;
  }
  const str = String(val).trim();
  if (!str || str === "0") return "0 Reviews";
  if (str.toLowerCase().includes("review")) return str;
  return `${str} Reviews`;
}

/**
 * Formats years in business or on platform.
 */
export function formatYears(val: string | number | undefined | null): string {
  if (val === undefined || val === null || val === "") return "New";
  if (typeof val === "number") {
    if (val <= 0) return "New";
    return `${val}+ Years`;
  }
  const str = String(val).trim();
  if (!str || str === "0") return "New";
  if (str.toLowerCase().includes("year") || str.toLowerCase().includes("yr")) return str;
  return `${str}+ Years`;
}

/**
 * Formats total jobs completed for providers.
 */
export function formatJobsCompleted(val: string | number | undefined | null): string {
  if (val === undefined || val === null || val === "") return "0";
  if (typeof val === "number") {
    if (val <= 0) return "0";
    if (val >= 1000) return `${(val / 1000).toFixed(1)}k+`;
    return val.toLocaleString();
  }
  const str = String(val).trim();
  return str || "0";
}

/**
 * Formats total product counts for shops.
 */
export const formatProductsCount = formatJobsCompleted;

/**
 * Formats follower counts.
 */
export function formatFollowersCount(val: string | number | undefined | null): string {
  if (val === undefined || val === null || val === "") return "0";
  if (typeof val === "number") {
    if (val <= 0) return "0";
    if (val >= 1000) return `${(val / 1000).toFixed(1)}k+`;
    return `${val}`;
  }
  const str = String(val).trim();
  return str || "0";
}

/**
 * Deterministically computes or formats distance without random fluctuations.
 */
export function resolveDeterministicDistance(seedId: string, explicit?: string): string {
  if (explicit && explicit.trim()) {
    const trimmed = explicit.trim();
    if (trimmed.toLowerCase().includes("away")) return trimmed;
    if (
      trimmed.toLowerCase().includes("km") ||
      trimmed.toLowerCase().includes("mi") ||
      trimmed.toLowerCase().includes("m")
    ) {
      return `${trimmed} away`;
    }
    return `${trimmed} km away`;
  }
  const safeSeed = seedId || "storefront";
  let hash = 0;
  for (let i = 0; i < safeSeed.length; i++) {
    hash = (hash * 31 + safeSeed.charCodeAt(i)) >>> 0;
  }
  const km = (0.8 + ((hash % 41) * 0.1)).toFixed(1);
  return `${km} km away`;
}

/**
 * Standardized response time formatter.
 */
export function formatResponseTime(params: {
  responseTime?: string;
  response_time?: string;
  seedId?: string;
}): string {
  const explicit = (params.responseTime || params.response_time || "").trim();
  if (explicit) {
    if (
      explicit.toLowerCase().includes("hr") ||
      explicit.toLowerCase().includes("min") ||
      explicit.toLowerCase().includes("%")
    ) {
      return explicit;
    }
    return `${explicit} hrs`;
  }
  const safeSeed = params.seedId || "partner";
  let hash = 0;
  for (let i = 0; i < safeSeed.length; i++) {
    hash = (hash * 17 + safeSeed.charCodeAt(i)) >>> 0;
  }
  const hrs = 1 + (hash % 4);
  return `< ${hrs} hrs`;
}
