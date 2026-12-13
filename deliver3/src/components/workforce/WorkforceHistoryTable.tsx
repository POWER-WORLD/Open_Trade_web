import type { ReactNode } from "react";
import Link from "next/link";

import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

export interface WorkforceHistoryRow {
  id: string;
  href: string;
  primaryLabel: string;
  secondaryLabel: string;
  columns: Array<{ label: string; value: string }>;
  priorityLabel: string;
  statusBadge: ReactNode;
  openLabel: string;
}

interface WorkforceHistoryTableProps {
  columnHeaders: string[];
  rows: WorkforceHistoryRow[];
}

export function WorkforceHistoryTable({ columnHeaders, rows }: WorkforceHistoryTableProps) {
  if (rows.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:hidden">
        {rows.map((row) => (
          <Card
            key={row.id}
            className="space-y-4 border border-slate-200 bg-white p-6 rounded-3xl shadow-sm"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500 font-mono">
                  {row.primaryLabel}
                </p>
                <h3 className="mt-1 text-base font-bold text-slate-900">{row.secondaryLabel}</h3>
              </div>
              {row.statusBadge}
            </div>
            <div className="grid gap-2 text-xs font-medium text-slate-600 sm:grid-cols-2">
              {row.columns.map((column) => (
                <div key={column.label}>
                  <p className="font-bold uppercase tracking-[0.2em] text-slate-500 text-[10px]">
                    {column.label}
                  </p>
                  <p className="mt-0.5 text-slate-900 font-semibold">{column.value}</p>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between gap-3 text-xs font-bold text-slate-700 pt-2 border-t border-slate-200">
              <Badge tone="info">{row.priorityLabel}</Badge>
              <Link href={row.href} className="text-slate-900 hover:underline">
                {row.openLabel}
              </Link>
            </div>
          </Card>
        ))}
      </div>

      <Card className="hidden overflow-hidden p-0 lg:block border border-slate-200 bg-white rounded-3xl shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-100 text-xs font-bold uppercase tracking-[0.2em] text-slate-700">
              <tr>
                {columnHeaders.map((header) => (
                  <th key={header} className="px-5 py-4">
                    {header}
                  </th>
                ))}
                <th className="px-5 py-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {rows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-4">
                    <div className="space-y-0.5">
                      <Link href={row.href} className="font-bold text-slate-900 hover:underline font-mono">
                        {row.primaryLabel}
                      </Link>
                      <p className="text-xs font-medium text-slate-600">{row.secondaryLabel}</p>
                    </div>
                  </td>
                  {row.columns.map((column) => (
                    <td key={column.label} className="px-5 py-4 font-semibold text-slate-800">
                      {column.value}
                    </td>
                  ))}
                  <td className="px-5 py-4">{row.statusBadge}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
