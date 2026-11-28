"use client";

import { useEffect, useMemo } from "react";
import { DollarSign, Wallet } from "lucide-react";
import { useShallow } from "zustand/react/shallow";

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
  const { historyOrders, earnings, error, fetchHistoryOrders, fetchEarnings } = useDeliveryStore(
    useShallow((state) => ({
      historyOrders: state.historyOrders,
      earnings: state.earnings,
      error: state.error,
      fetchHistoryOrders: state.fetchHistoryOrders,
      fetchEarnings: state.fetchEarnings,
    }))
  );

  useEffect(() => {
    if (!ready || !token) {
      return;
    }
    const controller = new AbortController();
    void fetchHistoryOrders(token, { signal: controller.signal });
    void fetchEarnings(token, { signal: controller.signal });
    return () => controller.abort();
  }, [fetchEarnings, fetchHistoryOrders, ready, token]);

  const { codOrders, codTotal } = useMemo(() => {
    const filtered = historyOrders.filter((order) => order.paymentType === "cod");
    const total = filtered.reduce((sum, order) => sum + order.codAmount, 0);
    return { codOrders: filtered, codTotal: total };
  }, [historyOrders]);

  const codSettlement = earnings ?? { total: 0, pendingCod: 0, settlements: 0 };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="COD Management"
        description="Review cash collections, settlement totals, and delivery records with COD outstanding."
        action={
          <Button
            onClick={() => {
              if (token) {
                void fetchHistoryOrders(token, { force: true });
                void fetchEarnings(token, { force: true });
              }
            }}
          >
            Refresh
          </Button>
        }
      />

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900">
          {error}
        </div>
      ) : null}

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
        <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Settlement summary</p>
        <p className="text-sm font-semibold text-slate-900">Total earnings tracked: {codSettlement.total.toFixed(2)}</p>
        <p className="text-xs text-slate-600">Dispatch and finance teams can reconcile these totals after delivery completion.</p>
      </Card>

      {codOrders.length === 0 ? (
        <EmptyState title="No COD records" description="Cash collection records will appear here once COD orders are assigned." />
      ) : (
        <DeliveryHistoryTable orders={codOrders} />
      )}
    </div>
  );
}