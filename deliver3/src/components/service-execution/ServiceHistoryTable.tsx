import type { ServiceBookingDetail } from "@/types/serviceExecution";
import { ServiceStatusBadge } from "@/components/service-execution/ServiceStatusBadge";
import { WorkforceHistoryTable } from "@/components/workforce/WorkforceHistoryTable";
import { ROUTES } from "@/constants/routes";
import { formatTaxonomyList } from "@/lib/taxonomy";
import { formatShortDate } from "@/lib/utils";

interface ServiceHistoryTableProps {
  bookings: ServiceBookingDetail[];
}

export function ServiceHistoryTable({ bookings }: ServiceHistoryTableProps) {
  return (
    <WorkforceHistoryTable
      columnHeaders={["Service", "Categories", "Duration", "Rating", "Updated"]}
      rows={bookings.map((booking) => ({
        id: booking.bookingId,
        href: ROUTES.executor.booking(booking.bookingId),
        primaryLabel: booking.bookingId,
        secondaryLabel: booking.serviceName,
        columns: [
          { label: "Categories", value: formatTaxonomyList(booking.categories, "Service") },
          { label: "Duration", value: `${booking.workSession?.totalDurationMinutes ?? 0} min` },
          { label: "Rating", value: booking.rating?.toFixed(1) ?? "--" },
          { label: "Updated", value: formatShortDate(booking.updatedAt) },
        ],
        priorityLabel: `Priority ${booking.priority}`,
        statusBadge: <ServiceStatusBadge status={booking.status} />,
        openLabel: "Open Booking",
      }))}
    />
  );
}