/**
 * Pagination — Enterprise accessible pagination component.
 *
 * Implements WCAG 2.1 compliance (aria-current="page", aria-label, aria-disabled),
 * responsive mobile controls (compact mobile page indicator with touch targets),
 * desktop ellipsis windowing, and accessible focus rings.
 */
"use client";

import { memo, useCallback, useMemo } from "react";
import { AppIcon } from "@/components/ui/AppIcon";

export type PaginationProps = {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
  showFirstLast?: boolean;
};

export const Pagination = memo(function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  className = "",
  showFirstLast = false,
}: PaginationProps) {
  const safeCurrentPage = Math.max(1, Math.min(currentPage, Math.max(1, totalPages)));

  // Compute pagination range with ellipses for large page sets
  const pageRange = useMemo<(number | "ellipsis-start" | "ellipsis-end")[]>(() => {
    if (totalPages <= 1) {
      return [];
    }

    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, idx) => idx + 1);
    }

    const pages: (number | "ellipsis-start" | "ellipsis-end")[] = [1];

    if (safeCurrentPage > 3) {
      pages.push("ellipsis-start");
    }

    const start = Math.max(2, safeCurrentPage - 1);
    const end = Math.min(totalPages - 1, safeCurrentPage + 1);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    if (safeCurrentPage < totalPages - 2) {
      pages.push("ellipsis-end");
    }

    pages.push(totalPages);
    return pages;
  }, [safeCurrentPage, totalPages]);

  const handlePrev = useCallback(() => {
    if (safeCurrentPage > 1) {
      onPageChange(safeCurrentPage - 1);
    }
  }, [onPageChange, safeCurrentPage]);

  const handleNext = useCallback(() => {
    if (safeCurrentPage < totalPages) {
      onPageChange(safeCurrentPage + 1);
    }
  }, [onPageChange, safeCurrentPage, totalPages]);

  const isFirst = safeCurrentPage <= 1;
  const isLast = safeCurrentPage >= totalPages;

  // Early exit for single page sets after all hooks
  if (totalPages <= 1) {
    return null;
  }

  return (
    <nav
      role="navigation"
      aria-label="Pagination Navigation"
      className={`flex items-center justify-center gap-1.5 sm:gap-2 ${className}`}
    >
      {/* Optional First Page Button */}
      {showFirstLast ? (
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={isFirst}
          aria-label="Go to first page"
          className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
        >
          <AppIcon name="angles-left" className="text-[11px]" aria-hidden="true" />
        </button>
      ) : null}

      {/* Previous Page Button */}
      <button
        type="button"
        onClick={handlePrev}
        disabled={isFirst}
        aria-label="Go to previous page"
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
      >
        <AppIcon name="chevron-left" className="text-[10px]" aria-hidden="true" />
        <span className="hidden xs:inline">Prev</span>
      </button>

      {/* Mobile Page Indicator (Visible on <640px) */}
      <div className="flex sm:hidden items-center px-2 text-xs font-semibold text-slate-600">
        <span className="text-amber-600 font-bold">{safeCurrentPage}</span>
        <span className="mx-1 text-slate-400">/</span>
        <span>{totalPages}</span>
      </div>

      {/* Desktop Numbered Page Buttons (Visible on sm+) */}
      <div className="hidden sm:flex items-center gap-1">
        {pageRange.map((item, index) => {
          if (item === "ellipsis-start" || item === "ellipsis-end") {
            return (
              <span
                key={`${item}-${index}`}
                aria-hidden="true"
                className="flex h-9 w-9 items-center justify-center text-xs text-slate-400 select-none"
              >
                …
              </span>
            );
          }

          const isCurrent = item === safeCurrentPage;

          return (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              aria-label={`Page ${item}`}
              aria-current={isCurrent ? "page" : undefined}
              className={`inline-flex h-9 min-w-9 items-center justify-center rounded-xl px-3 text-xs font-semibold transition shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                isCurrent
                  ? "border border-amber-500 bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-bold shadow-amber-500/20"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300"
              }`}
            >
              {item}
            </button>
          );
        })}
      </div>

      {/* Next Page Button */}
      <button
        type="button"
        onClick={handleNext}
        disabled={isLast}
        aria-label="Go to next page"
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
      >
        <span className="hidden xs:inline">Next</span>
        <AppIcon name="chevron-right" className="text-[10px]" aria-hidden="true" />
      </button>

      {/* Optional Last Page Button */}
      {showFirstLast ? (
        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={isLast}
          aria-label="Go to last page"
          className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
        >
          <AppIcon name="angles-right" className="text-[11px]" aria-hidden="true" />
        </button>
      ) : null}
    </nav>
  );
});

Pagination.displayName = "Pagination";
