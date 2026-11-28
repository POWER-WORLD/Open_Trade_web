"use client";

import { useEffect, useState } from "react";
import { useShallow } from "zustand/react/shallow";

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
  const { orders, pagination, filters, error, setFilters, setPage, fetchOrders } = useDeliveryStore(
    useShallow((state) => ({
      orders: state.orders,
      pagination: state.pagination,
      filters: state.filters,
      error: state.error,
      setFilters: state.setFilters,
      setPage: state.setPage,
      fetchOrders: state.fetchOrders,
    }))
  );

  const [searchInput, setSearchInput] = useState(filters.search);

  useEffect(() => {
    if (searchInput === filters.search) {
      return;
    }
    const timer = setTimeout(() => {
      setFilters({ search: searchInput });
    }, 300);
    return () => clearTimeout(timer);
  }, [filters.search, searchInput, setFilters]);

  useEffect(() => {
    if (!ready || !token) {
      return;
    }
    const controller = new AbortController();
    void fetchOrders(token, { signal: controller.signal });
    return () => controller.abort();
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
        search={searchInput}
        status={filters.status}
        onSearchChange={setSearchInput}
        onStatusChange={(value) => setFilters({ status: value })}
      />

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900">
          {error}
        </div>
      ) : null}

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
        <p className="text-xs text-slate-500">
          Page {page} of {totalPages}
        </p>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => token && void fetchOrders(token, { force: true })}>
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
