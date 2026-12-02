"use client";

import { Skeleton } from '@/components/ui/LoadingSkeleton';

export interface MonthlyTrendPoint {
  name: string;
  revenue?: number;
  orders?: number;
  buyers?: number;
}

/**
 * Loading skeleton matching the two-column dashboard charts layout.
 */
export function DashboardChartsSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 xl:gap-6">
      {Array.from({ length: 2 }).map((_, idx) => (
        <div
          key={`chart-skel-${idx}`}
          className="bg-white p-4 sm:p-5 lg:p-6 rounded-2xl border border-zinc-200 shadow-xs flex flex-col space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-3 w-36" />
            </div>
            <Skeleton className="h-8 w-8 rounded-full" />
          </div>
          <Skeleton className="h-[240px] sm:h-[260px] w-full rounded-xl" />
        </div>
      ))}
    </div>
  );
}

