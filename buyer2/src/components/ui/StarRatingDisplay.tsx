/**
 * StarRatingDisplay — Accessible SVG star rating display.
 */
"use client";

import { memo, useId } from "react";

export type StarRatingDisplayProps = {
  rating: number;
  count?: number;
  size?: "xs" | "sm" | "md";
  showValue?: boolean;
  className?: string;
};

const SIZE_MAP = {
  xs: "rv-stars-display--xs",
  sm: "rv-stars-display--sm",
  md: "rv-stars-display--md",
};

export const StarRatingDisplay = memo(function StarRatingDisplay({
  rating,
  count,
  size = "sm",
  showValue = true,
  className = "",
}: StarRatingDisplayProps) {
  const gradientId = useId();
  const clampedRating = Math.max(0, Math.min(5, Number.isFinite(rating) ? rating : 0));
  const fullStars = Math.floor(clampedRating);
  const hasHalf = clampedRating - fullStars >= 0.25 && clampedRating - fullStars < 0.75;
  const emptyStars = Math.max(0, 5 - fullStars - (hasHalf ? 1 : 0));

  return (
    <div
      role="img"
      aria-label={`${clampedRating.toFixed(1)} out of 5 stars${count !== undefined ? ` across ${count} reviews` : ""}`}
      className={`rv-stars-display ${SIZE_MAP[size]} ${className}`}
    >
      <div className="rv-stars-row" aria-hidden="true">
        {Array.from({ length: fullStars }).map((_, i) => (
          <svg key={`full-${i}`} viewBox="0 0 24 24" className="rv-star-icon rv-star-icon--filled" fill="currentColor">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
        ))}
        {hasHalf && (
          <svg viewBox="0 0 24 24" className="rv-star-icon rv-star-icon--half">
            <defs>
              <linearGradient id={gradientId}>
                <stop offset="50%" stopColor="currentColor" className="rv-star-fill" />
                <stop offset="50%" stopColor="currentColor" className="rv-star-empty-fill" />
              </linearGradient>
            </defs>
            <path
              d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
              fill={`url(#${gradientId})`}
            />
          </svg>
        )}
        {Array.from({ length: emptyStars }).map((_, i) => (
          <svg key={`empty-${i}`} viewBox="0 0 24 24" className="rv-star-icon rv-star-icon--empty" fill="currentColor">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
        ))}
      </div>
      {showValue && <span className="rv-stars-value">{clampedRating.toFixed(1)}</span>}
      {count !== undefined && <span className="rv-stars-count">({count})</span>}
    </div>
  );
});

StarRatingDisplay.displayName = "StarRatingDisplay";
