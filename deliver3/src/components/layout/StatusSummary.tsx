import { Badge } from "@/components/ui/Badge";

export type StatusSummaryItem = {
  label: string;
  value: number;
  tone: "info" | "warning" | "danger";
};

export default function StatusSummary({ items }: { items: StatusSummaryItem[] }) {
  return (
    <div className="mt-6 space-y-3">
      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">Shift Status</p>
      {items.map((item) => (
        <div key={item.label} className="flex items-center justify-between text-xs font-semibold text-slate-800">
          <span>{item.label}</span>
          <Badge tone={item.tone}>{item.value}</Badge>
        </div>
      ))}
    </div>
  );
}
