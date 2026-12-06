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
        "flex h-full flex-col gap-3 rounded-[var(--radius-lg)] border px-4 py-4 text-left transition cursor-pointer",
        selected
          ? "border-amber-500/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 shadow-xs"
          : "border-slate-200 bg-white text-slate-900 hover:border-amber-300 hover:bg-amber-50/70"
      )}
    >
      <p className={cn("text-xs font-bold uppercase tracking-[0.26em]", selected ? "text-slate-900/80" : "text-slate-500")}>{focus}</p>
      <div>
        <p className="text-base font-bold">{label}</p>
        <p className={cn("mt-2 text-xs", selected ? "text-slate-900/80" : "text-slate-600")}>{description}</p>
      </div>
    </button>
  );
}
