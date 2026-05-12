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
          ? "border-[color:var(--color-brand)] bg-[color:var(--color-brand)]/10 text-slate-100"
          : "border-[color:var(--color-border)] bg-[color:var(--color-ops-900)]/60 text-slate-200 hover:bg-[color:var(--color-ops-800)]"
      )}
    >
      <p className="text-xs uppercase tracking-[0.26em] text-slate-400">{focus}</p>
      <div>
        <p className="text-base font-semibold">{label}</p>
        <p className="mt-2 text-xs text-slate-400">{description}</p>
      </div>
    </button>
  );
}
