import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeader } from "@/components/ui/SectionHeader";

export default function DeliveryProfilePage() {
  return (
    <div className="space-y-6">
      <SectionHeader title="Profile" description="Operational profile and compliance status." />
      <EmptyState
        title="Profile sync pending"
        description="Ops profile data will appear after the first admin assignment sync."
      />
    </div>
  );
}
