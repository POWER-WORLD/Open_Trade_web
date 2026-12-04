import React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, ArrowUpDown } from 'lucide-react';
import { SkeletonLoader } from '@/components/ui/skeleton-loader';
import { EmptyState } from '@/components/common/EmptyState';

export interface Column<T = Record<string, unknown>> {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (row: T) => React.ReactNode;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
}

export interface DataTableProps<T extends { id?: string | number } = Record<string, unknown>> {
  columns: Column<T>[];
  data: T[];
  loading?: boolean;
  onSort?: (key: string) => void;
  sort?: { key: string; direction: 'asc' | 'desc' } | null;
  pagination?: Pagination;
  onPageChange?: (page: number) => void;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function DataTable<T extends { id?: string | number } = Record<string, unknown>>({
  columns,
  data,
  loading,
  onSort,
  sort,
  pagination,
  onPageChange,
  emptyTitle = 'No data found',
  emptyDescription,
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="h-12 border-b border-border bg-muted/60" />
          {[...Array(5)].map((_, i) => (
            <div key={i} className="border-b border-border p-4 last:border-0">
              <SkeletonLoader className="h-6 w-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  const visibleData =
    pagination && data.length > pagination.limit
      ? data.slice(
          Math.max(0, (pagination.page - 1) * pagination.limit),
          Math.max(0, pagination.page * pagination.limit)
        )
      : data;

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((col) => {
                const isSorted = sort?.key === col.key;
                return (
                  <TableHead
                    key={col.key}
                    aria-sort={
                      isSorted
                        ? sort?.direction === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : undefined
                    }
                    className="whitespace-nowrap"
                  >
                    {col.sortable && onSort ? (
                      <button
                        type="button"
                        onClick={() => onSort(col.key)}
                        className="inline-flex items-center gap-1.5 rounded px-1 py-0.5 text-left font-medium text-muted-foreground transition-colors hover:text-foreground"
                      >
                        <span>{col.label}</span>
                        <ArrowUpDown size={14} className="text-muted-foreground" aria-hidden="true" />
                      </button>
                    ) : (
                      <span>{col.label}</span>
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleData.map((row, i) => {
              const rowId = row.id ?? i;
              return (
                <TableRow key={rowId}>
                  {columns.map((col) => (
                    <TableCell key={`${rowId}-${col.key}`}>
                      {col.render
                        ? col.render(row)
                        : String((row as Record<string, unknown>)[col.key] ?? '')}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {pagination && onPageChange && (
        <div className="flex flex-col items-center justify-between gap-3 px-2 sm:flex-row">
          <div className="text-sm text-muted-foreground">
            Showing {(pagination.page - 1) * pagination.limit + 1} to{' '}
            {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}{' '}
            results
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Previous page"
              onClick={() => onPageChange(pagination.page - 1)}
              disabled={pagination.page === 1}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </Button>
            <span className="px-2 text-sm font-medium text-foreground">
              Page {pagination.page}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Next page"
              onClick={() => onPageChange(pagination.page + 1)}
              disabled={pagination.page * pagination.limit >= pagination.total}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default DataTable;
