import { Badge } from "@/components/ui/Badge";
import { DELIVERY_STATUS_LABELS, DELIVERY_STATUS_TONES } from "@/constants/delivery";
import type { DeliveryStatus } from "@/types/delivery";

export function DeliveryStatusBadge({ status }: { status: DeliveryStatus }) {
  const tone = DELIVERY_STATUS_TONES[status] ?? "default";
  const label = DELIVERY_STATUS_LABELS[status] ?? status;
  return <Badge tone={tone}>{label}</Badge>;
}
