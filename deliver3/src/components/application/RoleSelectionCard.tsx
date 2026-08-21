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
          ? "border-slate-900 bg-slate-900 text-white shadow-xl"
          : "border-slate-200 bg-white hover:border-slate-400 hover:bg-slate-50"
      )}
      onClick={() => onSelect(role)}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div
            className={cn(
              "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-all duration-200",
              selected
                ? "bg-white text-slate-900 font-bold shadow-md"
                : "bg-slate-100 text-slate-700 group-hover:bg-slate-200"
            )}
          >
            <Icon className="h-6 w-6" />
          </div>
          <div>
            <p className={cn("text-[11px] font-extrabold uppercase tracking-[0.2em]", selected ? "text-slate-300" : "text-slate-500")}>
              {accent}
            </p>
            <h3 className={cn("mt-1 text-lg font-bold", selected ? "text-white" : "text-slate-900")}>
              {title}
            </h3>
          </div>
        </div>

        {selected ? (
          <CheckCircle2 className="h-6 w-6 text-white" />
        ) : (
          <ArrowRight className="h-5 w-5 text-slate-400 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-slate-800" />
        )}
      </div>

      <p className={cn("mt-4 text-xs leading-relaxed", selected ? "text-slate-300" : "text-slate-600")}>
        {description}
      </p>

      <div className="mt-6">
        <Button
          type="button"
          className={cn(
            "w-full py-3 text-xs font-bold rounded-xl transition-all duration-200",
            selected
              ? "bg-white text-slate-900 hover:bg-slate-100 shadow-md font-extrabold"
              : "bg-slate-100 text-slate-800 hover:bg-slate-900 hover:text-white"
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