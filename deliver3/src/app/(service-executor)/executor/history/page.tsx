"use client";

import { useEffect, useMemo } from "react";
import { useShallow } from "zustand/react/shallow";

import { ServiceHistoryTable } from "@/components/service-execution/ServiceHistoryTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { useServiceExecutorSession } from "@/hooks/useServiceExecutorSession";
import { useServiceExecutionStore } from "@/store/serviceExecutionStore";

export default function ExecutorHistoryPage() {
  const { ready } = useServiceExecutorSession();
  const { historyBookings, error, fetchHistoryBookings } = useServiceExecutionStore(
    useShallow((state) => ({
      historyBookings: state.historyBookings,
      error: state.error,
      fetchHistoryBookings: state.fetchHistoryBookings,
    }))
  );

  useEffect(() => {
    if (!ready) {
      return;
    }

    const controller = new AbortController();
    void fetchHistoryBookings({ signal: controller.signal });
    return () => controller.abort();
  }, [fetchHistoryBookings, ready]);

  const history = useMemo(
    () =>
      historyBookings.filter((booking) =>
        ["completed", "cancelled", "rejected", "failed", "rescheduled"].includes(booking.status)
      ),
    [historyBookings]
  );

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Service History"
        description="Completed, failed, and rescheduled services are tracked here for review."
        action={<Button onClick={() => void fetchHistoryBookings({ force: true })}>Refresh</Button>}
      />

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900">
          {error}
        </div>
      ) : null}

      {history.length === 0 ? (
        <EmptyState
          title="No completed services yet"
          description="Once you finish bookings, your service history will populate here."
        />
      ) : (
        <ServiceHistoryTable bookings={history} />
      )}
    </div>
  );
}
