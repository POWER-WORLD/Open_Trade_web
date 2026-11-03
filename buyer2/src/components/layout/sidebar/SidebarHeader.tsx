import type { ReactNode } from "react";

type SidebarHeaderProps = {
  title: string;
  icon?: string;
  rightSlot?: ReactNode;
  onClose?: () => void;
  mobile?: boolean;
};

export function SidebarHeader({ title, icon = "fa-solid fa-sliders", rightSlot, onClose, mobile = false }: SidebarHeaderProps) {
  return (
    <div className="flex items-center justify-between px-3.5 py-3 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 shrink-0 shadow-2xs">
      <h3 className="font-extrabold text-xs sm:text-sm flex items-center gap-2 select-none tracking-tight">
        <i className={icon} />
        <span>{title}</span>
      </h3>
      <div className="flex items-center gap-2">
        {rightSlot && <div className="text-slate-900 text-xs font-bold">{rightSlot}</div>}
        {mobile && onClose && (
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-black/10 transition-colors text-slate-950" aria-label="Close filters" type="button">
            <i className="fa-solid fa-xmark text-sm" />
          </button>
        )}
      </div>
    </div>
  );
}
