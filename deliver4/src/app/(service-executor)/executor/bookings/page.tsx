import { SectionHeader } from "@/components/ui/SectionHeader";
import { TaskList } from "@/components/tasks/TaskList";
import { serviceTasks } from "@/features/service-execution/data";

export default function ExecutorBookingsPage() {
  return (
    <div className="space-y-6">
      <SectionHeader
        title="Assigned Bookings"
        description="Review active bookings and keep completion statuses aligned."
      />
      <TaskList tasks={serviceTasks} basePath="/executor/booking" />
    </div>
  );
}
