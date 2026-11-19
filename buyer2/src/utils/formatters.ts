import type { RatingBreakdownItem } from "@/types/review";

/**
 * Global standardized formatters with caching.
 * Caches Intl.NumberFormat and Intl.DateTimeFormat instances to avoid expensive constructor overhead in render loops.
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
 * Standard alias for formatMoney.
 */
export const formatCurrency = formatMoney;

const dateTimeFormatters = new Map<string, Intl.DateTimeFormat>();

function getDateTimeFormatter(
  locale: string = "en-US",
  options?: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const optionsKey = options ? JSON.stringify(options) : "default";
  const cacheKey = `${locale}:${optionsKey}`;

  let formatter = dateTimeFormatters.get(cacheKey);
  if (!formatter) {
    try {
      formatter = new Intl.DateTimeFormat(locale, options);
    } catch {
      formatter = new Intl.DateTimeFormat("en-US", options);
    }
    dateTimeFormatters.set(cacheKey, formatter);
  }
  return formatter;
}

/**
 * Standardized date formatter with cached Intl.DateTimeFormat instances.
 * Safely handles null, undefined, invalid date strings, and numbers.
 */
export function formatDate(
  dateInput: string | number | Date | null | undefined,
  locale: string = "en-US",
  options: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short", year: "numeric" },
): string {
  if (dateInput === null || dateInput === undefined || dateInput === "") {
    return "—";
  }

  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) {
    return typeof dateInput === "string" ? dateInput : "—";
  }

  return getDateTimeFormatter(locale, options).format(d);
}

/**
 * Standardized date-time formatter with cached Intl.DateTimeFormat instances.
 */
export function formatDateTime(
  dateInput: string | number | Date | null | undefined,
  locale: string = "en-US",
  options: Intl.DateTimeFormatOptions = {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  },
): string {
  return formatDate(dateInput, locale, options);
}

/**
 * Standardized identity string normalizer.
 * Trims and standardizes IDs/emails/names for comparison and storage.
 */
export function formatIdentity(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toUpperCase();
}

/**
 * Converts camelCase, snake_case, and kebab-case strings to Title Case.
 */
export function toTitleCase(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

/**
 * Converts camelCase, snake_case, and kebab-case strings to Sentence Case.
 */
export function toSentenceCase(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export type { RatingBreakdownItem } from "@/types/review";

/**
 * Deterministically calculates a 5-star to 1-star rating breakdown.
 * Unifies duplicate rating breakdown math across products and services.
 */
export function calculateRatingBreakdown(
  rating: number,
  reviewsCount: number,
): RatingBreakdownItem[] {
  const safeRating = Number.isFinite(rating) && rating > 0 ? rating : 4.5;
  const safeReviewsCount = Number.isFinite(reviewsCount) && reviewsCount > 0 ? reviewsCount : 0;

  const baseWeights = [0.52, 0.25, 0.12, 0.07, 0.04];
  const ratingShift = Math.max(-0.12, Math.min(0.12, (safeRating - 4.2) * 0.05));
  const adjusted = [
    baseWeights[0] + ratingShift,
    baseWeights[1] + ratingShift * 0.12,
    baseWeights[2],
    baseWeights[3] - ratingShift * 0.55,
    baseWeights[4] - ratingShift * 0.58,
  ];

  const sanitized = adjusted.map((weight) => Math.max(0.01, weight));
  const weightSum = sanitized.reduce((sum, weight) => sum + weight, 0);
  const normalized = sanitized.map((weight) => weight / weightSum);

  let remaining = safeReviewsCount;

  return [5, 4, 3, 2, 1].map((stars, index) => {
    const isLast = index === 4;
    const count = isLast ? remaining : Math.round(safeReviewsCount * normalized[index]);

    if (!isLast) {
      remaining -= count;
    }

    return {
      stars,
      count,
      percentage: safeReviewsCount > 0 ? Math.round((count / safeReviewsCount) * 100) : 0,
    };
  });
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
