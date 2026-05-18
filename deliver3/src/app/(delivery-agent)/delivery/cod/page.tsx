"use client";

import { useEffect } from "react";
import { DollarSign, Wallet } from "lucide-react";

import { DeliveryHistoryTable } from "@/components/delivery/DeliveryHistoryTable";
import { DeliveryStatsCard } from "@/components/delivery/DeliveryStatsCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useDeliverySession } from "@/hooks/useDeliverySession";
import { useDeliveryStore } from "@/store/deliveryStore";

export default function DeliveryCodPage() {
  const { token, ready } = useDeliverySession();
  const { orders, earnings, fetchOrders, fetchEarnings } = useDeliveryStore();

  useEffect(() => {
    if (!ready || !token) {
      return;
    }
    void fetchOrders(token);
    void fetchEarnings(token);
  }, [fetchEarnings, fetchOrders, ready, token]);

  const codOrders = orders.filter((order) => order.paymentType === "cod");
  const codTotal = codOrders.reduce((sum, order) => sum + order.codAmount, 0);
  const codSettlement = earnings ?? { total: 0, pendingCod: 0, settlements: 0 };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="COD Management"
        description="Review cash collections, settlement totals, and delivery records with COD outstanding."
        action={<Button onClick={() => { if (token) { void fetchOrders(token); void fetchEarnings(token); } }}>Refresh</Button>}
      />

      <div className="grid gap-4 md:grid-cols-3">
        <DeliveryStatsCard
          label="COD orders"
          value={String(codOrders.length)}
          helper="Cash on delivery assignments"
          icon={<Wallet className="h-5 w-5" />}
        />
        <DeliveryStatsCard
          label="COD due"
          value={codTotal.toFixed(2)}
          helper="Outstanding collections"
          icon={<DollarSign className="h-5 w-5" />}
        />
        <DeliveryStatsCard
          label="Pending settlement"
          value={codSettlement.pendingCod.toFixed(2)}
          helper={`${codSettlement.settlements} settled batches`}
          icon={<Wallet className="h-5 w-5" />}
        />
      </div>

      <Card className="space-y-2">
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Settlement summary</p>
        <p className="text-sm text-slate-100">Total earnings tracked: {codSettlement.total.toFixed(2)}</p>
        <p className="text-xs text-slate-400">Dispatch and finance teams can reconcile these totals after delivery completion.</p>
      </Card>

      {codOrders.length === 0 ? (
        <EmptyState title="No COD records" description="Cash collection records will appear here once COD orders are assigned." />
      ) : (
        <DeliveryHistoryTable orders={codOrders} />
      )}
    </div>
  );
}