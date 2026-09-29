'use client';

import { ReactNode, useMemo, useState } from 'react';
import { Skeleton } from './LoadingSkeleton';

export type SortDirection = 'asc' | 'desc';
export type SortKey = string;

export interface SortableColumn<T> {
  key: SortKey;
  label: string;
  className?: string;
  sortable?: boolean;
  accessor?: (row: T) => string | number;
  render?: (row: T) => ReactNode;
}

export interface SortableTableProps<T> {
  data: T[];
  columns: SortableColumn<T>[];
  rowKey: (row: T) => string;
  emptyState: ReactNode;
  onRowClick?: (row: T) => void;
  actions?: (row: T) => ReactNode;
  isLoading?: boolean;
  loadingRows?: number;
}

export function SortableTable<T>({
  data,
  columns,
  rowKey,
  emptyState,
  onRowClick,
  actions,
  isLoading = false,
  loadingRows = 5,
}: SortableTableProps<T>) {
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const sortedData = useMemo(() => {
    if (!sortKey) return data;
    const column = columns.find((item) => item.key === sortKey);
    if (!column?.accessor) return data;

    return [...data].sort((a, b) => {
      const left = column.accessor?.(a) ?? '';
      const right = column.accessor?.(b) ?? '';
      if (left === right) return 0;
      const result = left > right ? 1 : -1;
      return sortDirection === 'asc' ? result : -result;
    });
  }, [columns, data, sortDirection, sortKey]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDirection((value) => (value === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDirection('asc');
    }
  };

  const totalCols = columns.length + (actions ? 1 : 0);

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-b border-zinc-200 bg-zinc-50/80">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={`px-4 py-3 text-left text-xs font-bold text-zinc-700 uppercase tracking-wider ${
                  column.className || ''
                }`}
              >
                {column.sortable ? (
                  <button
                    type="button"
                    onClick={() => toggleSort(column.key)}
                    className="inline-flex items-center gap-1 hover:text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 rounded px-1 py-0.5"
                    aria-label={`Sort by ${column.label}`}
                    aria-pressed={sortKey === column.key}
                  >
                    <span>{column.label}</span>
                    <span className="text-[10px] opacity-70">
                      {sortKey === column.key ? (sortDirection === 'asc' ? '▲' : '▼') : '↕'}
                    </span>
                  </button>
                ) : (
                  <span>{column.label}</span>
                )}
              </th>
            ))}
            {actions && (
              <th scope="col" className="px-4 py-3 text-right text-xs font-bold text-zinc-700 uppercase tracking-wider">
                Action
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {isLoading ? (
            Array.from({ length: loadingRows }).map((_, rIdx) => (
              <tr key={`loading-row-${rIdx}`} className="border-b border-zinc-100">
                {columns.map((col, cIdx) => (
                  <td key={`loading-cell-${rIdx}-${col.key}`} className={`px-4 py-4 align-middle ${col.className || ''}`}>
                    <Skeleton className={`h-4 rounded ${cIdx === 0 ? 'w-3/4' : 'w-1/2'}`} />
                  </td>
                ))}
                {actions && (
                  <td className="px-4 py-4 align-middle text-right">
                    <Skeleton className="h-7 w-8 ml-auto rounded-lg" />
                  </td>
                )}
              </tr>
            ))
          ) : sortedData.length === 0 ? (
            <tr>
              <td colSpan={totalCols} className="p-0">
                {emptyState}
              </td>
            </tr>
          ) : (
            sortedData.map((row) => {
              return (
                <tr
                  key={rowKey(row)}
                  className={`border-b border-zinc-100 transition-colors ${
                    onRowClick ? 'hover:bg-zinc-50/80 cursor-pointer' : 'hover:bg-zinc-50/50'
                  }`}
                  onClick={() => onRowClick?.(row)}
                  tabIndex={onRowClick ? 0 : undefined}
                  onKeyDown={(event) => {
                    if ((event.key === 'Enter' || event.key === ' ') && onRowClick) {
                      event.preventDefault();
                      onRowClick(row);
                    }
                  }}
                  aria-label={`Row ${rowKey(row)}`}
                >
                  {columns.map((column) => (
                    <td key={column.key} className={`px-4 py-3.5 align-middle ${column.className || ''}`}>
                      {column.render ? column.render(row) : null}
                    </td>
                  ))}
                  {actions && (
                    <td className="px-4 py-3.5 align-middle text-right">
                      <div className="flex items-center justify-end">{actions(row)}</div>
                    </td>
                  )}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

export default SortableTable;
