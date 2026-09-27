'use client';

import { ReactNode } from 'react';
import { SortableColumn, SortableTable } from '@/components/ui/SortableTable';

interface AssignmentTableProps<T> {
  title: string;
  subtitle?: string;
  data: T[];
  rowKey: (row: T) => string;
  columns: SortableColumn<T>[];
  emptyState: ReactNode;
  actions?: (row: T) => ReactNode;
  summary?: ReactNode;
  onRowClick?: (row: T) => void;
  className?: string;
}

export function AssignmentTable<T>({
  title,
  subtitle,
  data,
  rowKey,
  columns,
  emptyState,
  actions,
  summary,
  onRowClick,
  className = '',
}: AssignmentTableProps<T>) {
  return (
    <section className={`rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-200 pb-4">
        <div>
          <h3 className="text-base font-semibold text-zinc-900">{title}</h3>
          {subtitle ? <p className="mt-1 text-sm text-zinc-500">{subtitle}</p> : null}
        </div>
        {summary || null}
      </div>

      <div className="mt-4">
        <SortableTable
          data={data}
          columns={columns}
          rowKey={rowKey}
          emptyState={emptyState}
          actions={actions}
          onRowClick={onRowClick}
        />
      </div>
    </section>
  );
}
