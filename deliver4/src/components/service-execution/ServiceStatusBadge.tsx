import { Badge } from "@/components/ui/Badge";
import { SERVICE_STATUS_LABELS, SERVICE_STATUS_TONES } from "@/constants/serviceExecution";
import type { ServiceBookingStatus } from "@/types/serviceExecution";

export function ServiceStatusBadge({ status }: { status: ServiceBookingStatus }) {
  return <Badge tone={SERVICE_STATUS_TONES[status]}>{SERVICE_STATUS_LABELS[status]}</Badge>;
}
