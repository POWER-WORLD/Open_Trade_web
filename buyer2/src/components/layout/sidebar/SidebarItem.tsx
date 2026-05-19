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
      className={`px-1.5 py-0.5 rounded-md transition-all duration-200 ${interactive ? "hover:bg-gray-100" : ""} ${active ? "bg-indigo-50" : ""} ${className}`}
    >
      {children}
    </div>
  );
}
