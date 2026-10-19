"use client";

import { useEffect } from "react";

import { DeliveryFilters } from "@/components/delivery/DeliveryFilters";
import { DeliveryAssignmentCard } from "@/components/delivery/DeliveryAssignmentCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { useDeliveryStore } from "@/store/deliveryStore";
import { useDeliverySession } from "@/hooks/useDeliverySession";
import { isDeliveryActiveStatus } from "@/constants/delivery";

export default function DeliveryOrdersPage() {
  const { token, ready } = useDeliverySession();
  const { orders, pagination, filters, setFilters, setPage, fetchOrders } = useDeliveryStore();

  useEffect(() => {
    if (!ready || !token) {
      return;
    }
    void fetchOrders(token);
  }, [fetchOrders, ready, token, filters.status, filters.search, pagination?.page, pagination?.limit]);

  const page = pagination?.page ?? 1;
  const totalPages = pagination?.totalPages ?? 1;
  const activeOrders = orders.filter((order) => isDeliveryActiveStatus(order.status));

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Active Deliveries"
        description="Filter by status, search by buyer, and keep every active delivery on schedule."
      />

      <DeliveryFilters
        search={filters.search}
        status={filters.status}
        onSearchChange={(value) => setFilters({ search: value })}
        onStatusChange={(value) => setFilters({ status: value })}
      />

      {activeOrders.length === 0 ? (
        <EmptyState
          title="No active deliveries"
          description="Dispatch will push assigned orders here when your route is ready."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {activeOrders.map((order) => (
            <DeliveryAssignmentCard key={order.order_id} order={order} />
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-400">
          Page {page} of {totalPages}
        </p>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => token && fetchOrders(token)}>
            Refresh
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
