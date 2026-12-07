"use client";

import { Clock, ShieldCheck } from "lucide-react";

import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Divider } from "@/components/ui/Divider";
import { formatTaxonomyList } from "@/lib/taxonomy";
import { formatTime } from "@/lib/utils";

export interface NotificationRailItem {
  id: string;
  categories: string[];
  subcategories: string[];
  title: string;
  location: string;
  time: string;
}

interface NotificationRailProps {
  title: string;
  items: NotificationRailItem[];
}

export default function NotificationRail({ title, items }: NotificationRailProps) {
  return (
    <Card className="space-y-4 border border-slate-200 bg-white p-6 rounded-3xl shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-slate-500">Notifications</p>
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        </div>
        <Badge tone="info">{items.length} new</Badge>
      </div>
      <Divider className="border-slate-200" />
      <div className="space-y-3">
        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center text-xs text-slate-500">
            No notifications for your account yet.
          </div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 transition-all duration-200 hover:border-amber-200 hover:bg-amber-50/40">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <ShieldCheck className="h-4 w-4 text-amber-500" />
                <span>{formatTaxonomyList(item.categories, "General")}</span>
              </div>
              <p className="mt-2 text-sm font-bold text-slate-900">{item.title}</p>
              <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                <div className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5" />
                  <span>{item.location}</span>
                </div>
                <span>{formatTime(item.time)}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
