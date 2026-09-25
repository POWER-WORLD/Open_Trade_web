import React, { useState } from 'react';
import SidebarMenu from './SidebarMenu';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

interface Submenu {
  label: string;
  route: string;
  isHeader?: boolean;
}

interface SidebarModule {
  id: string;
  label: string;
  route: string;
  icon: LucideIcon;
  submenus?: Submenu[];
}

interface SidebarSectionProps {
  title: string;
  modules: SidebarModule[];
  currentRoute: string;
  isSidebarExpanded: boolean;
}

const SidebarSection: React.FC<SidebarSectionProps> = ({ title, modules, currentRoute, isSidebarExpanded }) => {
  const [isExpanded, setIsExpanded] = useState(true);

  if (!modules || modules.length === 0) return null;

  return (
    <div className="mb-6">
      {isSidebarExpanded && (
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center w-full px-3 mb-2 text-xs font-semibold text-gray-400 uppercase tracking-wider hover:text-gray-600 transition-colors"
        >
          <span className="flex-1 text-left">{title}</span>
          {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
        </button>
      )}

      {/* If sidebar is collapsed, show a separator line instead of title */}
      {!isSidebarExpanded && (
        <div className="h-px bg-gray-200 mx-3 mb-3" />
      )}

      <div className={cn("space-y-0.5", !isExpanded && isSidebarExpanded && "hidden")}>
        {modules.map((module) => {
          const isActive = currentRoute.startsWith(module.route);
          return (
            <SidebarMenu
              key={module.id}
              module={module}
              isActive={isActive}
              currentRoute={currentRoute}
              isExpanded={isSidebarExpanded}
            />
          );
        })}
      </div>
    </div>
  );
};

export default SidebarSection;
