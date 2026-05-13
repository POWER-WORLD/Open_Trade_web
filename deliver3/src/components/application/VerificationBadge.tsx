import { Badge } from "@/components/ui/Badge";
import { applicationStatusLabels } from "@/features/applications/roles";
import type { ApplicationStatus } from "@/types/application";

interface VerificationBadgeProps {
  status: ApplicationStatus | string;
}

export default function VerificationBadge({ status }: VerificationBadgeProps) {
  const tone =
    status === "approved" ? "success" :
    status === "pending" || status === "under_review" ? "warning" :
    status === "rejected" ? "danger" :
    "info";

  return <Badge tone={tone}>{applicationStatusLabels[status] ?? status}</Badge>;
}