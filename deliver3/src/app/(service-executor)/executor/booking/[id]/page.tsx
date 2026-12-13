"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useShallow } from "zustand/react/shallow";

import { AppointmentInfoCard } from "@/components/service-execution/AppointmentInfoCard";
import { ExecutorActionPanel } from "@/components/service-execution/ExecutorActionPanel";
import { ServiceCompletionUploader } from "@/components/service-execution/ServiceCompletionUploader";
import { ServiceStatusBadge } from "@/components/service-execution/ServiceStatusBadge";
import { ServiceTimelineCard } from "@/components/service-execution/ServiceTimelineCard";
import { WorkSessionCard } from "@/components/service-execution/WorkSessionCard";
import { TaskStageStepper } from "@/components/workforce/TaskStageStepper";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { SERVICE_PRIMARY_STAGES } from "@/constants/serviceExecution";
import { useServiceExecutorSession } from "@/hooks/useServiceExecutorSession";
import { formatTaxonomyList } from "@/lib/taxonomy";
import { useServiceExecutionStore } from "@/store/serviceExecutionStore";

export default function ExecutorBookingDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const bookingId = params?.id ?? "";
  const { ready } = useServiceExecutorSession();
  const {
    activeBooking,
    fetchBooking,
    updateBookingStatus,
    requestCompletionOtp,
    completeWithOtp,
    uploadCompletionProof,
    status,
    actionBusy,
    otpBusy,
    error,
    otpError,
  } = useServiceExecutionStore(
    useShallow((state) => ({
      activeBooking: state.activeBooking,
      fetchBooking: state.fetchBooking,
      updateBookingStatus: state.updateBookingStatus,
      requestCompletionOtp: state.requestCompletionOtp,
      completeWithOtp: state.completeWithOtp,
      uploadCompletionProof: state.uploadCompletionProof,
      status: state.status,
      actionBusy: state.actionBusy,
      otpBusy: state.otpBusy,
      error: state.error,
      otpError: state.otpError,
    }))
  );

  useEffect(() => {
    if (!ready || !bookingId) {
      return;
    }

    const controller = new AbortController();
    void fetchBooking(bookingId, { signal: controller.signal });
    return () => controller.abort();
  }, [bookingId, fetchBooking, ready]);

  if (!activeBooking || activeBooking.bookingId !== bookingId) {
    if (status === "error") {
      return (
        <EmptyState
          title="Unable to load service booking"
          description={error ?? "We could not fetch the requested service booking."}
          action={
            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => router.push("/executor/services")}>
                Back to services
              </Button>
              <Button onClick={() => bookingId && void fetchBooking(bookingId, { force: true })}>
                Retry
              </Button>
            </div>
          }
        />
      );
    }

    if (status === "ready") {
      return (
        <EmptyState
          title="Service booking not found"
          description="This booking may have been reassigned or does not exist."
          action={<Button onClick={() => router.push("/executor/services")}>Back to services</Button>}
        />
      );
    }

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

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900">
          {error}
        </div>
      ) : null}

      <Card className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500 font-mono">Booking {activeBooking.bookingId}</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">{activeBooking.serviceName}</h2>
          </div>
          <ServiceStatusBadge status={activeBooking.status} />
        </div>
        <p className="text-xs text-slate-600">
          {activeBooking.customerName} - {formatTaxonomyList(activeBooking.categories, "Service")}
        </p>
      </Card>

      <TaskStageStepper
        title="Service Execution Lifecycle"
        stages={SERVICE_PRIMARY_STAGES}
        currentStatus={activeBooking.status}
        timeline={activeBooking.timeline ?? []}
      />

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          <ServiceTimelineCard steps={activeBooking.timeline ?? []} />
          <AppointmentInfoCard booking={activeBooking} />
          <ServiceCompletionUploader
            proof={
              activeBooking.completionProof ?? {
                beforeImages: [],
                afterImages: [],
                otpRequired: false,
                otpConfirmed: false,
                signatureName: null,
                note: null,
              }
            }
            busy={status === "loading" || actionBusy}
            onSubmit={(payload) => void uploadCompletionProof(activeBooking.bookingId, payload)}
          />
        </div>
        <div className="space-y-4">
          <WorkSessionCard booking={activeBooking} />
          <ExecutorActionPanel
            booking={activeBooking}
            onAction={(nextStatus, payload) => void updateBookingStatus(activeBooking.bookingId, { status: nextStatus, ...payload })}
            onRequestOtp={() => requestCompletionOtp(activeBooking.bookingId)}
            onCompleteWithOtp={(payload) =>
              completeWithOtp(activeBooking.bookingId, {
                ...payload,
                beforeImages: activeBooking.completionProof?.beforeImages,
                afterImages: activeBooking.completionProof?.afterImages,
              })
            }
            actionBusy={actionBusy}
            otpBusy={otpBusy}
            otpError={otpError}
            sticky
          />
          <Card className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900">Service notes</h3>
            <p className="text-xs text-slate-600">{activeBooking.serviceNotes ?? "No service notes from dispatch."}</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
