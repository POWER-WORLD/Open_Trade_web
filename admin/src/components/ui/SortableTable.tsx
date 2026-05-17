'use client';

import { ReactNode, useMemo, useState } from 'react';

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

interface SortableTableProps<T> {
  data: T[];
  columns: SortableColumn<T>[];
  rowKey: (row: T) => string;
  emptyState: ReactNode;
  onRowClick?: (row: T) => void;
  actions?: (row: T) => ReactNode;
}

export function SortableTable<T>({ data, columns, rowKey, emptyState, onRowClick, actions }: SortableTableProps<T>) {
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

  const body = (
    <table className="min-w-full text-sm">
      <thead>
        <tr className="border-b border-slate-700/50">
          {columns.map((column) => (
            <th key={column.key} scope="col" className={`px-4 py-3 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider ${column.className || ''}`}>
              {column.sortable ? (
                <button
                  type="button"
                  onClick={() => toggleSort(column.key)}
                  className="inline-flex items-center gap-1 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded px-1 py-0.5"
                  aria-label={`Sort by ${column.label}`}
                  aria-pressed={sortKey === column.key}
                >
                  <span>{column.label}</span>
                  <span className="text-[10px] opacity-70">{sortKey === column.key ? (sortDirection === 'asc' ? '▲' : '▼') : '↕'}</span>
                </button>
              ) : (
                <span>{column.label}</span>
              )}
            </th>
          ))}
          {actions && <th scope="col" className="px-1 py-3 text-right text-xs font-semibold text-slate-300 uppercase tracking-wider">Action</th>}
        </tr>
      </thead>
      <tbody>
        {sortedData.map((row) => {
          return (
            <tr
              key={rowKey(row)}
              className={`border-b border-slate-700/30 transition-colors ${onRowClick ? 'hover:bg-slate-800/20 cursor-pointer' : 'hover:bg-slate-800/20'}`}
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
                <td key={column.key} className={`px-4 py-4 align-top ${column.className || ''}`}>
                  {column.render ? column.render(row) : null}
                </td>
              ))}
              {actions && <td className="px-1 py-4 align-top flex justify-end">{actions(row)}</td>}
            </tr>
          );
        })}
      </tbody>
    </table>
  );

  return sortedData.length === 0 ? <>{emptyState}</> : <div className="overflow-x-auto">{body}</div>;
}
