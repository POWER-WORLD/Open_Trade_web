import { Wallet } from "lucide-react";

import type { DeliveryCODSummary } from "@/types/delivery";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

export function CODSummaryCard({ summary }: { summary: DeliveryCODSummary }) {
  return (
    <Card className="space-y-4 border border-slate-200 bg-white p-6 rounded-3xl shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500">COD Summary</p>
          <p className="mt-1 text-sm font-bold text-slate-900">Cash Collection</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900">
          <Wallet className="h-4 w-4" />
        </div>
      </div>
      <div className="grid gap-2.5 text-xs font-semibold text-slate-700 pt-2 border-t border-slate-200">
        <div className="flex items-center justify-between">
          <span className="text-slate-500">Amount Due:</span>
          <span className="text-slate-900 font-bold text-sm">₹{summary.amountDue.toFixed(2)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-500">Collected:</span>
          <span className="text-slate-900 font-bold text-sm">₹{summary.amountCollected.toFixed(2)}</span>
        </div>
        <div className="flex items-center justify-between pt-1">
          <span className="text-slate-500">Settlement:</span>
          <Badge tone={summary.settlementStatus === "settled" ? "success" : "warning"}>
            {summary.settlementStatus}
          </Badge>
        </div>
      </div>
    </Card>
  );
}
