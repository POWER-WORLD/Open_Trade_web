import { ArrowRight } from "lucide-react";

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
  return (
    <Card
      className={cn(
        "cursor-pointer overflow-hidden border transition",
        selected
          ? "border-[color:var(--color-brand)] bg-[color:var(--color-brand)]/10"
          : "bg-[color:var(--color-ops-900)]/60 hover:border-[color:var(--color-brand)]/50"
      )}
      onClick={() => onSelect(role)}
    >
      <div className={cn("mb-4 h-1 rounded-full", selected ? "bg-[color:var(--color-brand)]" : "bg-[color:var(--color-ops-800)]")} />
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.28em] text-slate-500">{accent}</p>
          <h3 className="mt-2 text-lg font-semibold text-slate-100">{title}</h3>
          <p className="mt-2 text-sm text-slate-400">{description}</p>
        </div>
        <ArrowRight className={cn("h-5 w-5", selected ? "text-[color:var(--color-brand)]" : "text-slate-500")} />
      </div>

      <div className="mt-5">
        <Button type="button" variant={selected ? "primary" : "secondary"} className="w-full" onClick={() => onSelect(role)}>
          {selected ? "Selected" : "Select role"}
        </Button>
      </div>
    </Card>
  );
}