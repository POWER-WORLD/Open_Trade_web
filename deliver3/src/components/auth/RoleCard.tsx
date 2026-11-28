import { cn } from "@/lib/utils";

interface RoleCardProps {
  label: string;
  description: string;
  focus: string;
  selected: boolean;
  onClick: () => void;
}

export default function RoleCard({ label, description, focus, selected, onClick }: RoleCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      suppressHydrationWarning
      className={cn(
        "flex h-full flex-col gap-3 rounded-[var(--radius-lg)] border px-4 py-4 text-left transition",
        selected
          ? "border-slate-900 bg-slate-900 text-white"
          : "border-slate-200 bg-white text-slate-900 hover:bg-slate-50"
      )}
    >
      <p className={cn("text-xs uppercase tracking-[0.26em]", selected ? "text-slate-300" : "text-slate-500")}>{focus}</p>
      <div>
        <p className="text-base font-semibold">{label}</p>
        <p className={cn("mt-2 text-xs", selected ? "text-slate-300" : "text-slate-600")}>{description}</p>
      </div>
    </button>
  );
}
