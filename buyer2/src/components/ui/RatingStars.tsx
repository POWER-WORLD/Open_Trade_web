import { memo } from "react";
import { AppIcon } from "@/components/ui/AppIcon";

/**
 * RatingStars — Accessible star rating visual indicator.
 * Supports complete zero-review fallback (renders 5 empty stars).
 */
export type RatingStarsProps = {
  rating: number | string;
  sizeClass?: string;
  activeColorClass?: string;
  className?: string;
};

export const RatingStars = memo(function RatingStars({
  rating,
  sizeClass = "text-xs",
  activeColorClass = "text-amber-500",
  className = "",
}: RatingStarsProps) {
  const numericRating = typeof rating === "number" ? rating : Number.parseFloat(String(rating));
  const safeRating = Number.isFinite(numericRating) ? Math.max(0, Math.min(5, numericRating)) : 0;
  const roundedRating = Math.round(safeRating * 2) / 2;
  const full = Math.floor(roundedRating);
  const hasHalf = roundedRating % 1 !== 0;

  return (
    <div
      role="img"
      aria-label={`${safeRating.toFixed(1)} out of 5 stars`}
      className={`inline-flex items-center gap-0.5 ${className}`}
    >
      {Array.from({ length: 5 }).map((_, idx) => {
        const star = idx + 1;
        const icon =
          star <= full
            ? "fa-solid fa-star"
            : hasHalf && star === full + 1
            ? "fa-solid fa-star-half-stroke"
            : "fa-regular fa-star text-slate-300";

        return (
          <AppIcon
            key={star}
            aria-hidden="true"
            name={`${icon} ${star <= full || (hasHalf && star === full + 1) ? activeColorClass : ""} ${sizeClass}`} />
        );
      })}
    </div>
  );
});

RatingStars.displayName = "RatingStars";
