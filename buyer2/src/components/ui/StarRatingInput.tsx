"use client";

import { memo, useState } from "react";

export type StarRatingInputProps = {
  value: number;
  onChange: (rating: number) => void;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  id?: string;
};

const SIZE_MAP = {
  sm: "rv-star--sm",
  md: "rv-star--md",
  lg: "rv-star--lg",
};

export const StarRatingInput = memo(function StarRatingInput({
  value,
  onChange,
  size = "md",
  disabled = false,
  id = "star-rating",
}: StarRatingInputProps) {
  const [hovered, setHovered] = useState(0);

  const safeValue = Number.isFinite(value) ? Math.max(0, Math.min(5, Math.floor(value))) : 0;
  const active = hovered || safeValue;

  return (
    <div
      id={id}
      className={`rv-star-input ${SIZE_MAP[size]} ${disabled ? "rv-star-input--disabled" : ""}`}
      onMouseLeave={() => !disabled && setHovered(0)}
      role="radiogroup"
      aria-label="Star rating"
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className={`rv-star-btn ${star <= active ? "rv-star-btn--active" : ""}`}
          onClick={() => !disabled && onChange(star)}
          onMouseEnter={() => !disabled && setHovered(star)}
          disabled={disabled}
          aria-label={`${star} star${star !== 1 ? "s" : ""}`}
          role="radio"
          aria-checked={star === safeValue}
        >
          <svg viewBox="0 0 24 24" className="rv-star-svg" fill="currentColor">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
        </button>
      ))}
    </div>
  );
});

StarRatingInput.displayName = "StarRatingInput";
