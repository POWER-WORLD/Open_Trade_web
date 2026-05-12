import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeader } from "@/components/ui/SectionHeader";

export default function ExecutorHistoryPage() {
  return (
    <div className="space-y-6">
      <SectionHeader title="Service History" description="Completed service records will appear here." />
      <EmptyState
        title="No completed tasks yet"
        description="Once you finish bookings, your service history will populate here."
      />
    </div>
  );
}
