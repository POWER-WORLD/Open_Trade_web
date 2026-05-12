import { notFound } from "next/navigation";

import { SectionHeader } from "@/components/ui/SectionHeader";
import { TaskDetailHeader } from "@/components/tasks/TaskDetailHeader";
import { TaskTimeline } from "@/components/tasks/TaskTimeline";
import { TaskMeta } from "@/components/tasks/TaskMeta";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { serviceTasks } from "@/features/service-execution/data";

export default function ExecutorBookingDetailPage({ params }: { params: { id: string } }) {
  const task = serviceTasks.find((item) => item.id === params.id);

  if (!task) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <SectionHeader title="Service Booking" description="Track service progress and completion steps." />
      <TaskDetailHeader task={task} />
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Card>
          <h3 className="text-sm font-semibold text-slate-100">Progress timeline</h3>
          <div className="mt-4">
            <TaskTimeline task={task} />
          </div>
        </Card>
        <div className="space-y-4">
          <TaskMeta task={task} />
          <Card className="space-y-4">
            <p className="text-sm font-semibold text-slate-100">Action required</p>
            <p className="text-xs text-slate-400">
              Submit service completion proof and capture customer sign-off.
            </p>
            <Button size="sm">Upload proof</Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
