import React from 'react';
import { cn } from '@/lib/utils';

interface RatingStarsProps {
  rating: number;
  max?: number;
  size?: number;
  className?: string;
}

import { Star } from 'lucide-react';

const RatingStars: React.FC<RatingStarsProps> = ({ rating, max = 5, size = 16, className }) => {
  return (
    <div className={cn("flex items-center", className)}>
      {[...Array(max)].map((_, i) => (
        <Star
          key={i}
          size={size}
          className={cn(
            "mr-0.5",
            i < Math.floor(rating)
              ? "text-yellow-400 fill-yellow-400"
              : "text-gray-300"
          )}
        />
      ))}
      <span className="ml-1.5 text-sm text-gray-600 font-medium">{rating}</span>
    </div>
  );
};

export default RatingStars;
