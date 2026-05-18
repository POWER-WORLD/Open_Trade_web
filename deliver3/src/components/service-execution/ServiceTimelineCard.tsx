import type { ReactNode } from "react";

import type { ServiceTimelineStep } from "@/types/serviceExecution";
import { Card } from "@/components/ui/Card";
import { ServiceTimeline } from "@/components/service-execution/ServiceTimeline";

interface ServiceTimelineCardProps {
  steps: ServiceTimelineStep[];
  title?: string;
  description?: string;
  action?: ReactNode;
}

export function ServiceTimelineCard({
  steps,
  title = "Service timeline",
  description = "Track the service workflow from acceptance to completion.",
  action
}: ServiceTimelineCardProps) {
  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">{title}</h3>
          <p className="mt-1 text-xs text-slate-400">{description}</p>
        </div>
        {action ? <div>{action}</div> : null}
      </div>
      <ServiceTimeline steps={steps} />
    </Card>
  );
}