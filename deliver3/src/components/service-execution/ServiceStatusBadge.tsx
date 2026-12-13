import { Badge } from "@/components/ui/Badge";
import { SERVICE_STATUS_LABELS, SERVICE_STATUS_TONES } from "@/constants/serviceExecution";
import type { ServiceBookingStatus } from "@/types/serviceExecution";

export function ServiceStatusBadge({ status }: { status: ServiceBookingStatus }) {
  const tone = SERVICE_STATUS_TONES[status] ?? "default";
  const label = SERVICE_STATUS_LABELS[status] ?? status;
  return <Badge tone={tone}>{label}</Badge>;
}
