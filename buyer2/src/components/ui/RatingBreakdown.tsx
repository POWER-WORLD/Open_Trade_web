/**
 * RatingBreakdown — Accessible rating distribution progress bars.
 */
"use client";

import { memo } from "react";

export type RatingBreakdownProps = {
  breakdown: Record<number, number>;
  totalReviews: number;
  className?: string;
};

export const RatingBreakdown = memo(function RatingBreakdown({ breakdown, totalReviews, className = "" }: RatingBreakdownProps) {
  return (
    <div className={`rv-breakdown ${className}`}>
      {[5, 4, 3, 2, 1].map((star) => {
        const count = breakdown[star] || 0;
        const pct = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;

        return (
          <div key={star} className="rv-breakdown-row">
            <span className="rv-breakdown-label">{star}★</span>
            <div
              className="rv-breakdown-bar"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${star} star reviews: ${pct} percent (${count})`}
            >
              <div className="rv-breakdown-bar-fill" style={{ width: `${pct}%` }} />
            </div>
            <span className="rv-breakdown-count">{count}</span>
          </div>
        );
      })}
    </div>
  );
});

RatingBreakdown.displayName = "RatingBreakdown";
