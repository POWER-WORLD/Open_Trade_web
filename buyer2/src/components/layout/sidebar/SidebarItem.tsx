import type { ReactNode } from "react";

type SidebarItemProps = {
  children: ReactNode;
  active?: boolean;
  interactive?: boolean;
  className?: string;
};

export function SidebarItem({ children, active = false, interactive = true, className = "" }: SidebarItemProps) {
  return (
    <div
      className={`px-2 py-1 rounded-xl transition-all duration-200 ${
        interactive ? "hover:bg-amber-50/60" : ""
      } ${active ? "bg-amber-50 text-amber-900 font-semibold border-l-2 border-amber-500" : ""} ${className}`}
    >
      {children}
    </div>
  );
}
