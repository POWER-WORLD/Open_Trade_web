import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeader } from "@/components/ui/SectionHeader";

export default function ExecutorProfilePage() {
  return (
    <div className="space-y-6">
      <SectionHeader title="Profile" description="Operational profile and certification status." />
      <EmptyState
        title="Profile sync pending"
        description="Profile data will appear after admin verification sync."
      />
    </div>
  );
}
