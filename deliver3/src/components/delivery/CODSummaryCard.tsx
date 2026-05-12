import { Wallet } from "lucide-react";

import type { DeliveryCODSummary } from "@/types/delivery";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

export function CODSummaryCard({ summary }: { summary: DeliveryCODSummary }) {
  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">COD summary</p>
          <p className="mt-2 text-sm font-semibold text-slate-100">Cash collection</p>
        </div>
        <div className="rounded-2xl bg-emerald-500/15 p-2 text-emerald-300">
          <Wallet className="h-4 w-4" />
        </div>
      </div>
      <div className="grid gap-2 text-xs text-slate-400">
        <div className="flex items-center justify-between">
          <span>Amount due</span>
          <span className="text-slate-100">{summary.amountDue.toFixed(2)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Collected</span>
          <span className="text-slate-100">{summary.amountCollected.toFixed(2)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Settlement</span>
          <Badge tone={summary.settlementStatus === "settled" ? "success" : "warning"}>
            {summary.settlementStatus}
          </Badge>
        </div>
      </div>
    </Card>
  );
}
