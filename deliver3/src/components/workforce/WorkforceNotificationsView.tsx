"use client";

import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { formatTaxonomyList } from "@/lib/taxonomy";
import { formatTime } from "@/lib/utils";

export interface WorkforceNotificationItem {
  id: string;
  title: string;
  body: string;
  categories?: string[];
  subcategories?: string[];
  createdAt: string;
}

interface WorkforceNotificationsViewProps {
  title?: string;
  description: string;
  emptyTitle?: string;
  emptyDescription: string;
  items: WorkforceNotificationItem[];
}

export function WorkforceNotificationsView({
  title = "Notifications",
  description,
  emptyTitle = "No notifications",
  emptyDescription,
  items,
}: WorkforceNotificationsViewProps) {
  return (
    <div className="space-y-6">
      <SectionHeader title={title} description={description} />
      {items.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id} className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
                  {formatTaxonomyList(item.categories ?? [], "General")}
                  {item.subcategories?.length ? ` · ${formatTaxonomyList(item.subcategories)}` : ""}
                </p>
                <p className="mt-2 text-sm font-semibold text-slate-900">{item.title}</p>
                <p className="mt-1 text-xs text-slate-600">{item.body}</p>
              </div>
              <span className="text-xs text-slate-500">{formatTime(item.createdAt)}</span>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
