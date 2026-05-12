import type { OpsTask } from "@/types/tasks";
import { TaskCard } from "@/components/tasks/TaskCard";

interface TaskListProps {
  tasks: OpsTask[];
  basePath: string;
}

export function TaskList({ tasks, basePath }: TaskListProps) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {tasks.map((task) => (
        <TaskCard key={task.id} task={task} href={`${basePath}/${task.id}`} />
      ))}
    </div>
  );
}
