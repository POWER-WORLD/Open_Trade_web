import { ClipboardCheck, Settings, Timer } from "lucide-react";

import { MetricCard } from "@/components/dashboard/MetricCard";
import { QuickActionCard } from "@/components/dashboard/QuickActionCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { TaskList } from "@/components/tasks/TaskList";
import { Button } from "@/components/ui/Button";
import { serviceTasks } from "@/features/service-execution/data";

export default function ExecutorDashboardPage() {
  return (
    <div className="space-y-6">
      <SectionHeader
        title="Service Dashboard"
        description="Track service bookings, update on-site progress, and submit completion proof."
        action={<Button>Begin shift</Button>}
      />

      <div className="grid gap-4 md:grid-cols-3">
        <MetricCard label="Bookings today" value="9" helper="3 in progress" icon={<ClipboardCheck className="h-5 w-5" />} />
        <MetricCard label="Quality checks" value="2" helper="Pending review" icon={<Settings className="h-5 w-5" />} />
        <MetricCard label="Next slot" value="45 min" helper="Arrival window" icon={<Timer className="h-5 w-5" />} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <QuickActionCard
          title="Pre-visit checklist"
          description="Review parts, tools, and safety steps before arrival."
          icon={<ClipboardCheck className="h-5 w-5" />}
          action={<Button size="sm">Open checklist</Button>}
        />
        <QuickActionCard
          title="Service notes"
          description="Record operational notes for the operations supervisor."
          icon={<Settings className="h-5 w-5" />}
          action={<Button size="sm" variant="secondary">Add notes</Button>}
        />
      </div>

      <SectionHeader title="Assigned service tasks" description="Bookings currently assigned to you." />
      <TaskList tasks={serviceTasks} basePath="/executor/booking" />
    </div>
  );
}
