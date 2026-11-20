/**
 * RatingBreakdown — Accessible rating distribution progress bars with dynamic calculations.
 */
"use client";

import { memo } from "react";
import { calculateRatingBreakdownItems } from "@/features/reviews/utils/reviewCalculations";

export type RatingBreakdownProps = {
  breakdown?: Record<number | string, number> | null;
  totalReviews?: number | null;
  className?: string;
  showZeroState?: boolean;
};

export const RatingBreakdown = memo(function RatingBreakdown({
  breakdown,
  totalReviews,
  className = "",
  showZeroState = false,
}: RatingBreakdownProps) {
  const items = calculateRatingBreakdownItems(breakdown, totalReviews);
  const safeTotal =
    typeof totalReviews === "number" && Number.isFinite(totalReviews) && totalReviews >= 0
      ? totalReviews
      : items.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className={`rv-breakdown ${className}`}>
      {items.map(({ stars, count, percentage }) => (
        <div key={stars} className="rv-breakdown-row">
          <span className="rv-breakdown-label">{stars}★</span>
          <div
            className="rv-breakdown-bar"
            role="progressbar"
            aria-valuenow={percentage}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${stars} star reviews: ${percentage}% (${count} ${count === 1 ? "review" : "reviews"})`}
          >
            <div className="rv-breakdown-bar-fill" style={{ width: `${percentage}%` }} />
          </div>
          <span className="rv-breakdown-count">{count}</span>
        </div>
      ))}
      {showZeroState && safeTotal === 0 && (
        <span className="text-xs text-slate-400 italic text-center mt-1">No reviews recorded yet</span>
      )}
    </div>
  );
});

RatingBreakdown.displayName = "RatingBreakdown";
