import { ArrowRight, CheckCircle2, Truck, Wrench } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import type { ApplicationRole } from "@/types/application";

interface RoleSelectionCardProps {
  role: ApplicationRole;
  title: string;
  description: string;
  accent: string;
  selected: boolean;
  onSelect: (role: ApplicationRole) => void;
}

export default function RoleSelectionCard({ role, title, description, accent, selected, onSelect }: RoleSelectionCardProps) {
  const isDelivery = role === "delivery-agent";
  const Icon = isDelivery ? Truck : Wrench;

  return (
    <Card
      className={cn(
        "relative cursor-pointer overflow-hidden border p-6 transition-all duration-200 rounded-3xl group",
        selected
          ? "border-amber-500/80 bg-gradient-to-br from-amber-50 via-white to-orange-50/70 text-slate-900 shadow-md ring-1 ring-amber-400/50"
          : "border-slate-200 bg-white hover:border-amber-300 hover:bg-amber-50/40"
      )}
      onClick={() => onSelect(role)}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div
            className={cn(
              "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-all duration-200",
              selected
                ? "bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 font-bold shadow-xs"
                : "bg-slate-100 text-slate-700 group-hover:bg-amber-100 group-hover:text-amber-700"
            )}
          >
            <Icon className="h-6 w-6" />
          </div>
          <div>
            <p className={cn("text-[11px] font-extrabold uppercase tracking-[0.2em]", selected ? "text-amber-700" : "text-slate-500")}>
              {accent}
            </p>
            <h3 className="mt-1 text-lg font-bold text-slate-900">
              {title}
            </h3>
          </div>
        </div>

        {selected ? (
          <CheckCircle2 className="h-6 w-6 text-amber-600" />
        ) : (
          <ArrowRight className="h-5 w-5 text-slate-400 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-amber-600" />
        )}
      </div>

      <p className="mt-4 text-xs leading-relaxed text-slate-600">
        {description}
      </p>

      <div className="mt-6">
        <Button
          type="button"
          className={cn(
            "w-full py-3 text-xs font-bold rounded-xl transition-all duration-200",
            selected
              ? "bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 shadow-xs font-extrabold"
              : "bg-slate-100 text-slate-800 hover:bg-amber-500 hover:text-slate-950"
          )}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(role);
          }}
        >
          {selected ? "Role Selected" : "Select Role"}
        </Button>
      </div>
    </Card>
  );
}