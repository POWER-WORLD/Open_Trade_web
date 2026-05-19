import type { ReactNode } from "react";

import { Pagination } from "@/components/shared/Pagination";

export interface MainSectionFooterProps {
  children?: ReactNode;
  className?: string;
  currentPage?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
  itemsPerPage?: number;
  onItemsPerPageChange?: (value: number) => void;
  itemsPerPageOptions?: number[];
  showItemsPerPageSelector?: boolean;
}

export function MainSectionFooter({
  children,
  className = "",
  currentPage,
  totalPages,
  onPageChange,
  itemsPerPage,
  onItemsPerPageChange,
  itemsPerPageOptions = [10, 20, 30],
  showItemsPerPageSelector = true,
}: MainSectionFooterProps) {
  if (!children) {
    const hasUniversalConfig = typeof currentPage === "number" && typeof totalPages === "number" && onPageChange;

    if (!hasUniversalConfig) {
      return null;
    }

    return (
      <footer className={`w-full rounded-2xl border border-slate-200 bg-white p-3 sm:p-3.5 lg:p-3 ${className}`}>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          {showItemsPerPageSelector ? (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Max cards per page</span>
              <select
                value={itemsPerPage}
                onChange={(event) => onItemsPerPageChange?.(Number(event.target.value))}
                className="h-8 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 outline-none transition focus:border-slate-300 focus:ring-2 focus:ring-slate-200"
              >
                {itemsPerPageOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Responsive pagination</div>
          )}

          <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={onPageChange} />
        </div>
      </footer>
    );
  }

  return <footer className={`w-full ${className}`}>{children}</footer>;
}