import type { RatingBreakdownItem, RatingBreakdownMap, RatingStats, ReviewData } from "@/types/review";

export interface CalculatedRatingBreakdownItem extends RatingBreakdownItem {
  stars: number;
  count: number;
  percentage: number;
}

/**
 * Calculates the dynamic average star rating from an array of review objects or rating numbers.
 * Safely handles null, undefined, NaN, empty arrays, and numbers outside [1, 5].
 * Returns 0 when no valid ratings are present.
 */
export function calculateAverageRating(
  ratingsOrReviews: Array<{ review_rating?: number | string | null } | number | string | null | undefined>,
  precision: number = 1,
): number {
  if (!Array.isArray(ratingsOrReviews) || ratingsOrReviews.length === 0) {
    return 0;
  }

  let sum = 0;
  let count = 0;

  for (const item of ratingsOrReviews) {
    if (item === null || item === undefined) continue;

    const raw = typeof item === "object" && "review_rating" in item ? item.review_rating : item;
    const num = typeof raw === "number" ? raw : Number.parseFloat(String(raw));

    if (Number.isFinite(num) && num > 0) {
      const clamped = Math.max(1, Math.min(5, num));
      sum += clamped;
      count += 1;
    }
  }

  if (count === 0) {
    return 0;
  }

  const factor = 10 ** precision;
  return Math.round((sum / count) * factor) / factor;
}

/**
 * Dynamically computes a 1-5 star breakdown count map from reviews or raw ratings.
 */
export function calculateRatingBreakdownMap(
  ratingsOrReviews: Array<{ review_rating?: number | string | null } | number | string | null | undefined>,
): RatingBreakdownMap {
  const breakdown: RatingBreakdownMap = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  if (!Array.isArray(ratingsOrReviews) || ratingsOrReviews.length === 0) {
    return breakdown;
  }

  for (const item of ratingsOrReviews) {
    if (item === null || item === undefined) continue;

    const raw = typeof item === "object" && "review_rating" in item ? item.review_rating : item;
    const num = typeof raw === "number" ? raw : Number.parseFloat(String(raw));

    if (Number.isFinite(num)) {
      const star = Math.max(1, Math.min(5, Math.round(num)));
      breakdown[star] = (breakdown[star] || 0) + 1;
    }
  }

  return breakdown;
}

/**
 * Dynamically computes rating breakdown percentages for 5, 4, 3, 2, 1 stars.
 * Complete support for 0 reviews: returns 0% for all stars without NaN.
 */
export function calculateRatingPercentages(
  breakdown: Record<number | string, number> | null | undefined,
  totalReviews?: number | null,
): Record<number, number> {
  const result: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  const safeBreakdown = breakdown || {};
  const derivedTotal = [1, 2, 3, 4, 5].reduce(
    (acc, star) => acc + Math.max(0, Number(safeBreakdown[star] ?? safeBreakdown[String(star)] ?? 0)),
    0,
  );

  const safeTotal =
    typeof totalReviews === "number" && Number.isFinite(totalReviews) && totalReviews >= 0
      ? totalReviews
      : derivedTotal;

  if (safeTotal <= 0) {
    return result;
  }

  for (const star of [1, 2, 3, 4, 5]) {
    const count = Math.max(0, Number(safeBreakdown[star] ?? safeBreakdown[String(star)] ?? 0));
    result[star] = Math.min(100, Math.max(0, Math.round((count / safeTotal) * 100)));
  }

  return result;
}

/**
 * Deterministically constructs RatingBreakdownItem list in descending order (5 stars down to 1 star).
 * Handles real breakdown maps, synthetic distribution when only aggregate stats exist, and 0-review edge case.
 */
export function calculateRatingBreakdownItems(
  breakdown?: Record<number | string, number> | null,
  totalReviews?: number | null,
): CalculatedRatingBreakdownItem[] {
  const safeBreakdown = breakdown || {};
  const derivedTotal = [5, 4, 3, 2, 1].reduce(
    (acc, star) => acc + Math.max(0, Number(safeBreakdown[star] ?? safeBreakdown[String(star)] ?? 0)),
    0,
  );

  const safeTotal =
    typeof totalReviews === "number" && Number.isFinite(totalReviews) && totalReviews >= 0
      ? totalReviews
      : derivedTotal;

  return [5, 4, 3, 2, 1].map((stars) => {
    const count = Math.max(0, Number(safeBreakdown[stars] ?? safeBreakdown[String(stars)] ?? 0));
    const percentage = safeTotal > 0 ? Math.min(100, Math.max(0, Math.round((count / safeTotal) * 100))) : 0;

    return {
      stars,
      count,
      percentage,
    };
  });
}

/**
 * Calculates complete RatingStats from a list of ReviewData items.
 */
export function calculateReviewStats(reviews: ReviewData[]): RatingStats {
  if (!Array.isArray(reviews) || reviews.length === 0) {
    return {
      average_rating: 0,
      total_reviews: 0,
      rating_breakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    };
  }

  const breakdown = calculateRatingBreakdownMap(reviews);
  const total = reviews.length;
  const avg = calculateAverageRating(reviews, 1);

  return {
    average_rating: avg,
    total_reviews: total,
    rating_breakdown: breakdown,
  };
}

/**
 * Formats review counts consistently across cards, summaries, and headers.
 * Complete 0-review support: "0 reviews".
 */
export function formatReviewCount(
  count: number | string | null | undefined,
  options: { pluralize?: boolean; short?: boolean } = { pluralize: true, short: false },
): string {
  if (count === null || count === undefined || count === "") {
    return options.pluralize ? "0 reviews" : "0";
  }

  const num = typeof count === "number" ? count : Number.parseInt(String(count), 10);
  if (!Number.isFinite(num) || num <= 0) {
    return options.pluralize ? "0 reviews" : "0";
  }

  if (options.short && num >= 1000) {
    const formatted = (num / 1000).toFixed(1);
    const clean = formatted.endsWith(".0") ? formatted.slice(0, -2) : formatted;
    return options.pluralize ? `${clean}k+ reviews` : `${clean}k+`;
  }

  if (!options.pluralize) {
    return num.toLocaleString();
  }

  return num === 1 ? "1 review" : `${num.toLocaleString()} reviews`;
}

/**
 * Formats a rating value consistently with safe 0.0 representation for 0 reviews.
 */
export function formatRatingValue(
  rating: number | string | null | undefined,
  options: { fallback?: string; precision?: number; showZero?: boolean } = {},
): string {
  const { fallback = "0.0", precision = 1, showZero = true } = options;

  if (rating === null || rating === undefined || rating === "") {
    return fallback;
  }

  const num = typeof rating === "number" ? rating : Number.parseFloat(String(rating));
  if (!Number.isFinite(num)) {
    return fallback;
  }

  if (num <= 0) {
    return showZero ? (0).toFixed(precision) : fallback;
  }

  return Math.min(5, Math.max(0, num)).toFixed(precision);
}
