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
    <div className="flex items-center justify-between px-3 py-2.5 bg-indigo-700 text-white shrink-0">
      <h3 className="font-semibold text-xs sm:text-sm flex items-center gap-1.5 select-none">
        <i className={icon} />
        {title}
      </h3>
      <div className="flex items-center gap-1.5">
        {rightSlot && <div className="text-indigo-200 text-xs font-medium">{rightSlot}</div>}
        {mobile && onClose && (
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-indigo-600 transition-colors" aria-label="Close filters" type="button">
            <i className="fa-solid fa-xmark text-sm" />
          </button>
        )}
      </div>
    </div>
  );
}
