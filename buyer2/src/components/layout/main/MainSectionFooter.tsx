import { memo, type ReactNode } from "react";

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

export const MainSectionFooter = memo(function MainSectionFooter({
  children,
  className = "",
  currentPage,
  totalPages,
  onPageChange,
  itemsPerPage,
  onItemsPerPageChange,
  itemsPerPageOptions = [10, 20, 30, 50],
  showItemsPerPageSelector = true,
}: MainSectionFooterProps) {
  if (!children) {
    const hasUniversalConfig =
      typeof currentPage === "number" && typeof totalPages === "number" && Boolean(onPageChange);

    if (!hasUniversalConfig) {
      return null;
    }

    return (
      <footer
        role="navigation"
        aria-label="Catalog Pagination Controls"
        className={`w-full rounded-2xl border border-slate-200/90 bg-white p-3 sm:p-3.5 lg:p-4 shadow-2xs ${className}`.trim()}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {showItemsPerPageSelector && onItemsPerPageChange ? (
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <span className="uppercase tracking-wider text-[11px] text-slate-500 font-bold">
                Items per page
              </span>
              <select
                value={itemsPerPage}
                aria-label="Select number of items per page"
                onChange={(event) => onItemsPerPageChange(Number(event.target.value))}
                className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 outline-none transition hover:border-slate-300 focus-visible:border-amber-400 focus-visible:ring-2 focus-visible:ring-amber-400/40"
              >
                {itemsPerPageOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Page {currentPage} of {totalPages}
            </div>
          )}

          {onPageChange && (
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={onPageChange}
            />
          )}
        </div>
      </footer>
    );
  }

  return (
    <footer role="contentinfo" className={`w-full ${className}`.trim()}>
      {children}
    </footer>
  );
});

MainSectionFooter.displayName = "MainSectionFooter";

export default MainSectionFooter;
