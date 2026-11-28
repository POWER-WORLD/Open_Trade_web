"use client";

import { useEffect, useMemo } from "react";
import { useShallow } from "zustand/react/shallow";

import { DeliveryHistoryTable } from "@/components/delivery/DeliveryHistoryTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { useDeliverySession } from "@/hooks/useDeliverySession";
import { useDeliveryStore } from "@/store/deliveryStore";

export default function DeliveryHistoryPage() {
  const { token, ready } = useDeliverySession();
  const { historyOrders, error, fetchHistoryOrders } = useDeliveryStore(
    useShallow((state) => ({
      historyOrders: state.historyOrders,
      error: state.error,
      fetchHistoryOrders: state.fetchHistoryOrders,
    }))
  );

  useEffect(() => {
    if (!ready || !token) {
      return;
    }
    const controller = new AbortController();
    void fetchHistoryOrders(token, { signal: controller.signal });
    return () => controller.abort();
  }, [fetchHistoryOrders, ready, token]);

  const history = useMemo(
    () => historyOrders.filter((order) => ["delivered", "failed", "rejected"].includes(order.status)),
    [historyOrders]
  );

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Delivery History"
        description="Completed, failed, and rejected deliveries are tracked here for dispatch review."
        action={<Button onClick={() => token && void fetchHistoryOrders(token, { force: true })}>Refresh</Button>}
      />

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900">
          {error}
        </div>
      ) : null}

      {history.length === 0 ? (
        <EmptyState
          title="No delivery history yet"
          description="Once deliveries close out, the completed records will appear here."
        />
      ) : (
        <DeliveryHistoryTable orders={history} />
      )}
    </div>
  );
}