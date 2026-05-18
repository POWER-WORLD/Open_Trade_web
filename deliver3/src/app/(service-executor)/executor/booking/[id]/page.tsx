"use client";

import { useEffect } from "react";

import { AppointmentInfoCard } from "@/components/service-execution/AppointmentInfoCard";
import { ExecutorActionPanel } from "@/components/service-execution/ExecutorActionPanel";
import { ServiceCompletionUploader } from "@/components/service-execution/ServiceCompletionUploader";
import { ServiceStatusBadge } from "@/components/service-execution/ServiceStatusBadge";
import { ServiceTimelineCard } from "@/components/service-execution/ServiceTimelineCard";
import { WorkSessionCard } from "@/components/service-execution/WorkSessionCard";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { useServiceExecutorSession } from "@/hooks/useServiceExecutorSession";
import { useServiceExecutionStore } from "@/store/serviceExecutionStore";

export default function ExecutorBookingDetailPage({ params }: { params: { id: string } }) {
  const { ready } = useServiceExecutorSession();
  const { activeBooking, fetchBooking, updateBookingStatus, uploadCompletionProof, status } = useServiceExecutionStore();

  useEffect(() => {
    if (!ready) {
      return;
    }

    void fetchBooking(params.id);
  }, [fetchBooking, params.id, ready]);

  if (!activeBooking || activeBooking.bookingId !== params.id) {
    return (
      <EmptyState
        title="Loading service"
        description="Fetching the latest service booking details from dispatch."
      />
    );
  }

  return (
    <div className="space-y-6">
      <SectionHeader title="Service Booking" description="Track service progress, work sessions, and completion proof." />

      <Card className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Booking {activeBooking.bookingId}</p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-100">{activeBooking.serviceName}</h2>
          </div>
          <ServiceStatusBadge status={activeBooking.status} />
        </div>
        <p className="text-xs text-slate-400">
          {activeBooking.customerName} - {activeBooking.category.name}
        </p>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          <ServiceTimelineCard steps={activeBooking.timeline} />
          <AppointmentInfoCard booking={activeBooking} />
          <ServiceCompletionUploader
            proof={activeBooking.completionProof}
            busy={status === "loading"}
            onSubmit={(payload) => void uploadCompletionProof(activeBooking.bookingId, payload)}
          />
        </div>
        <div className="space-y-4">
          <WorkSessionCard booking={activeBooking} />
          <ExecutorActionPanel
            booking={activeBooking}
            onAction={(nextStatus, payload) => void updateBookingStatus(activeBooking.bookingId, { status: nextStatus, ...payload })}
            busy={status === "loading"}
            sticky
          />
          <Card className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-100">Service notes</h3>
            <p className="text-xs text-slate-400">{activeBooking.serviceNotes ?? "No service notes from dispatch."}</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
