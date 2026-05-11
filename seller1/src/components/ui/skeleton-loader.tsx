import React from 'react';
import { cn } from '@/lib/utils';

type SkeletonVariant = 'text' | 'title' | 'circle' | 'rectangle' | 'card';

interface SkeletonLoaderProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: SkeletonVariant;
  className?: string;
}

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({ variant = 'text', className, ...props }) => {
  const variants: Record<SkeletonVariant, string> = {
    text: 'h-4 w-full',
    title: 'h-6 w-3/4',
    circle: 'h-12 w-12 rounded-full',
    rectangle: 'h-32 w-full',
    card: 'h-48 w-full'
  };

  return (
    <div
      className={cn(
        "animate-pulse bg-gray-200 rounded",
        variants[variant],
        className
      )}
      {...props}
    />
  );
};

export const SkeletonCard: React.FC = () => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <SkeletonLoader variant="title" className="mb-4" />
      <SkeletonLoader variant="text" className="mb-2" />
      <SkeletonLoader variant="text" className="mb-2" />
      <SkeletonLoader variant="text" className="w-1/2" />
    </div>
  );
};
