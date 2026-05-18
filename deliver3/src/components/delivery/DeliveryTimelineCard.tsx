import type { ReactNode } from "react";

import type { DeliveryTimelineStep } from "@/types/delivery";
import { Card } from "@/components/ui/Card";
import { DeliveryTimeline } from "@/components/delivery/DeliveryTimeline";

interface DeliveryTimelineCardProps {
  steps: DeliveryTimelineStep[];
  title?: string;
  description?: string;
  action?: ReactNode;
}

export function DeliveryTimelineCard({
  steps,
  title = "Delivery timeline",
  description = "Track the delivery workflow from assignment to completion.",
  action
}: DeliveryTimelineCardProps) {
  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">{title}</h3>
          <p className="mt-1 text-xs text-slate-400">{description}</p>
        </div>
        {action ? <div>{action}</div> : null}
      </div>
      <DeliveryTimeline steps={steps} />
    </Card>
  );
}