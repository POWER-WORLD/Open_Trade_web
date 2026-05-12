import { SectionHeader } from "@/components/ui/SectionHeader";
import { notifications } from "@/features/notifications/data";
import { Card } from "@/components/ui/Card";

export default function ExecutorNotificationsPage() {
  const items = notifications.filter((item) => item.role === "service-executor");

  return (
    <div className="space-y-6">
      <SectionHeader title="Notifications" description="Service alerts and admin updates." />
      <div className="space-y-3">
        {items.map((item) => (
          <Card key={item.id} className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{item.category}</p>
              <p className="mt-2 text-sm font-semibold text-slate-100">{item.title}</p>
              <p className="mt-1 text-xs text-slate-400">{item.location}</p>
            </div>
            <span className="text-xs text-slate-400">{new Date(item.time).toLocaleTimeString()}</span>
          </Card>
        ))}
      </div>
    </div>
  );
}
