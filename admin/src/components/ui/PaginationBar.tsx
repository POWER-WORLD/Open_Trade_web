"use client";

import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface PaginationBarProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  currentCount: number;
  itemLabel?: string;
  isLoading?: boolean;
  onPageChange: (nextPage: number) => void;
}

/**
 * Reusable pagination footer bar for Admin directory, catalog, and transaction tables.
 */
export function PaginationBar({
  page,
  totalPages,
  totalItems,
  pageSize,
  currentCount,
  itemLabel = 'records',
  isLoading = false,
  onPageChange,
}: PaginationBarProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotalPages);
  const startItem = totalItems === 0 || currentCount === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = totalItems === 0 || currentCount === 0 ? 0 : Math.min(totalItems, startItem + currentCount - 1);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-zinc-200 bg-zinc-50/75 px-4 sm:px-6 py-3">
      <p className="text-[11px] sm:text-xs text-zinc-500">
        Showing <span className="font-semibold text-zinc-900">{startItem}-{endItem}</span> of{' '}
        <span className="font-semibold text-zinc-900">{totalItems.toLocaleString()}</span> {itemLabel}
      </p>

      <div className="flex items-center gap-2 self-end sm:self-auto">
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={isLoading || safePage <= 1}
          aria-label="Previous page"
          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 shadow-2xs transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Prev</span>
        </button>

        <span className="px-2 text-xs font-medium text-zinc-600 tabular-nums">
          Page <span className="font-semibold text-zinc-900">{safePage}</span> of{' '}
          <span className="font-semibold text-zinc-900">{safeTotalPages}</span>
        </span>

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={isLoading || safePage >= safeTotalPages}
          aria-label="Next page"
          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 shadow-2xs transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <span>Next</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

