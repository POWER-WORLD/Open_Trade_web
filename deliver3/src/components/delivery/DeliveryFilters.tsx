import { Filter, Search } from "lucide-react";

import type { DeliveryStatus } from "@/types/delivery";
import { DELIVERY_STATUS_LABELS } from "@/constants/delivery";

interface DeliveryFiltersProps {
  search: string;
  status: string;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: string) => void;
}

const STATUS_OPTIONS: Array<{ label: string; value: string }> = [
  { label: "All statuses", value: "" },
  ...Object.keys(DELIVERY_STATUS_LABELS).map((status) => ({
    value: status,
    label: DELIVERY_STATUS_LABELS[status as DeliveryStatus]
  }))
];

export function DeliveryFilters({ search, status, onSearchChange, onStatusChange }: DeliveryFiltersProps) {
  return (
    <div className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-slate-200 bg-white p-4 md:flex-row md:items-center md:justify-between shadow-sm">
      <div className="flex flex-1 items-center gap-2 rounded-full border border-slate-300 bg-slate-50 px-4 py-2 text-sm text-slate-800">
        <Search className="h-4 w-4 text-slate-500" />
        <input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search by order ID or buyer"
          className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 outline-none"
        />
      </div>
      <div className="flex items-center gap-2 rounded-full border border-slate-300 bg-slate-50 px-4 py-2 text-sm text-slate-800">
        <Filter className="h-4 w-4 text-slate-500" />
        <select
          value={status}
          onChange={(event) => onStatusChange(event.target.value)}
          className="bg-transparent text-sm text-slate-900 outline-none"
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value || "all"} value={option.value} className="text-slate-900">
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
