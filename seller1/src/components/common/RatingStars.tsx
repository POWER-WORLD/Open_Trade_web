import React from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface RatingStarsProps {
  rating: number;
  max?: number;
  size?: number;
  showValue?: boolean;
  className?: string;
}

export const RatingStars: React.FC<RatingStarsProps> = ({
  rating,
  max = 5,
  size = 16,
  showValue = true,
  className,
}) => {
  const safeRating = Number.isFinite(rating) ? Math.max(0, Math.min(max, rating)) : 0;

  return (
    <div
      className={cn('inline-flex items-center', className)}
      aria-label={`Rated ${safeRating} out of ${max} stars`}
    >
      {[...Array(max)].map((_, i) => (
        <Star
          key={i}
          size={size}
          aria-hidden="true"
          className={cn(
            'mr-0.5',
            i < Math.floor(safeRating)
              ? 'fill-amber-400 text-amber-400'
              : 'text-muted-foreground/40'
          )}
        />
      ))}
      {showValue && (
        <span className="ml-1.5 text-sm font-medium text-muted-foreground">{safeRating}</span>
      )}
    </div>
  );
};

export default RatingStars;
