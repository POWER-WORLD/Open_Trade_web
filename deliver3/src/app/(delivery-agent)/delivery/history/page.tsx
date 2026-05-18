"use client";

import { useEffect } from "react";

import { DeliveryHistoryTable } from "@/components/delivery/DeliveryHistoryTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { useDeliverySession } from "@/hooks/useDeliverySession";
import { useDeliveryStore } from "@/store/deliveryStore";

export default function DeliveryHistoryPage() {
  const { token, ready } = useDeliverySession();
  const { orders, fetchOrders } = useDeliveryStore();

  useEffect(() => {
    if (!ready || !token) {
      return;
    }
    void fetchOrders(token);
  }, [fetchOrders, ready, token]);

  const history = orders.filter((order) => ["delivered", "failed", "rejected"].includes(order.status));

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Delivery History"
        description="Completed, failed, and rejected deliveries are tracked here for dispatch review."
        action={<Button onClick={() => token && fetchOrders(token)}>Refresh</Button>}
      />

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