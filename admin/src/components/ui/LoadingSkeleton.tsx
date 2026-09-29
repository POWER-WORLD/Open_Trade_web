'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={`animate-pulse bg-zinc-200/80 rounded-md ${className}`}
      aria-hidden="true"
    />
  );
}

export interface TableSkeletonProps {
  columns?: number;
  cols?: number;
  rows?: number;
  showHeader?: boolean;
  className?: string;
}

export function TableSkeleton({
  columns = 5,
  cols,
  rows = 5,
  showHeader = true,
  className = '',
}: TableSkeletonProps) {
  const colCount = cols || columns;
  return (
    <div className={`w-full overflow-hidden rounded-xl border border-zinc-200 bg-white ${className}`}>
      {showHeader && (
        <div className="border-b border-zinc-200 bg-zinc-50/75 px-4 sm:px-6 py-3.5 flex items-center gap-4">
          {Array.from({ length: colCount }).map((_, i) => (
            <div
              key={`th-${i}`}
              className="flex-1"
              style={{ maxWidth: i === 0 ? '160px' : i === colCount - 1 ? '100px' : 'auto' }}
            >
              <Skeleton className="h-3.5 w-3/4 rounded" />
            </div>
          ))}
        </div>
      )}
      <div className="divide-y divide-zinc-100">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={`tr-${rIdx}`} className="flex items-center gap-4 px-4 sm:px-6 py-4">
            {Array.from({ length: colCount }).map((_, cIdx) => (
              <div
                key={`td-${rIdx}-${cIdx}`}
                className="flex-1 space-y-1.5"
                style={{ maxWidth: cIdx === 0 ? '160px' : cIdx === colCount - 1 ? '100px' : 'auto' }}
              >
                <Skeleton
                  className={`h-4 rounded ${
                    cIdx === 0 ? 'w-4/5' : cIdx === columns - 1 ? 'w-2/3 ml-auto' : 'w-3/5'
                  }`}
                />
                {cIdx === 0 && <Skeleton className="h-3 w-1/2 rounded" />}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardSkeleton({ className = '' }: { className?: string }) {
  return (
    <div className={`rounded-xl border border-zinc-200 bg-white p-5 space-y-3 ${className}`}>
      <div className="flex items-center justify-between">
        <Skeleton className="h-3.5 w-24 rounded" />
        <Skeleton className="h-8 w-8 rounded-lg" />
      </div>
      <Skeleton className="h-7 w-28 rounded" />
      <Skeleton className="h-3 w-36 rounded" />
    </div>
  );
}

export function CardGridSkeleton({ count = 4, className = '' }: { count?: number; className?: string }) {
  return (
    <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={`card-skel-${i}`} />
      ))}
    </div>
  );
}

export function DetailSkeleton({ className = '' }: { className?: string }) {
  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header bar skeleton */}
      <div className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Skeleton className="h-16 w-16 rounded-full shrink-0" />
            <div className="space-y-2">
              <Skeleton className="h-6 w-48 rounded" />
              <div className="flex gap-2">
                <Skeleton className="h-4 w-20 rounded-full" />
                <Skeleton className="h-4 w-24 rounded-full" />
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-24 rounded-lg" />
            <Skeleton className="h-9 w-28 rounded-lg" />
          </div>
        </div>

        {/* Tab line skeleton */}
        <div className="flex gap-4 border-t border-zinc-100 pt-3">
          <Skeleton className="h-6 w-20 rounded" />
          <Skeleton className="h-6 w-24 rounded" />
          <Skeleton className="h-6 w-20 rounded" />
        </div>
      </div>

      {/* Grid content skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
            <Skeleton className="h-5 w-36 rounded" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Skeleton className="h-3 w-16 rounded" />
                <Skeleton className="h-9 w-full rounded-lg" />
              </div>
              <div className="space-y-1.5">
                <Skeleton className="h-3 w-16 rounded" />
                <Skeleton className="h-9 w-full rounded-lg" />
              </div>
              <div className="space-y-1.5">
                <Skeleton className="h-3 w-16 rounded" />
                <Skeleton className="h-9 w-full rounded-lg" />
              </div>
              <div className="space-y-1.5">
                <Skeleton className="h-3 w-16 rounded" />
                <Skeleton className="h-9 w-full rounded-lg" />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
            <Skeleton className="h-5 w-28 rounded" />
            <div className="space-y-3">
              <Skeleton className="h-4 w-full rounded" />
              <Skeleton className="h-4 w-5/6 rounded" />
              <Skeleton className="h-4 w-4/6 rounded" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LoadingSpinner({ label = 'Loading...', className = '' }: { label?: string; className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-2.5 py-8 text-zinc-500 ${className}`}>
      <Loader2 className="h-5 w-5 animate-spin text-zinc-900" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
