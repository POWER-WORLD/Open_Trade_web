'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { SidebarModule } from '@/hooks/useSidebarModules';
import SidebarMenu from './SidebarMenu';

interface SidebarSectionProps {
  title: string;
  modules: SidebarModule[];
  currentRoute: string;
  isSidebarExpanded: boolean;
  onNavigate?: () => void;
  onExpandSidebar?: () => void;
}

const isModuleRouteActive = (module: SidebarModule, currentRoute: string): boolean => {
  if (module.submenus && module.submenus.length > 0) {
    return module.submenus.some((sub) => {
      if (sub.isHeader) return false;
      if (currentRoute === sub.route) return true;
      // Match edit/detail sub-routes for catalog items (e.g. /seller/products/:id/edit)
      if (sub.route === module.route) {
        return (
          (sub.route === '/seller/products' &&
            currentRoute.startsWith('/seller/products/') &&
            currentRoute !== '/seller/products/add') ||
          (sub.route === '/seller/services' &&
            currentRoute.startsWith('/seller/services/') &&
            currentRoute.endsWith('/edit'))
        );
      }
      return currentRoute.startsWith(`${sub.route}/`);
    });
  }

  return currentRoute === module.route || currentRoute.startsWith(`${module.route}/`);
};

const SidebarSection: React.FC<SidebarSectionProps> = ({
  title,
  modules,
  currentRoute,
  isSidebarExpanded,
  onNavigate,
  onExpandSidebar,
}) => {
  const [isExpanded, setIsExpanded] = useState(true);

  if (!modules || modules.length === 0) return null;

  return (
    <div className="mb-5">
      {isSidebarExpanded ? (
        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-expanded={isExpanded}
          className="mb-2 flex w-full items-center gap-2 px-3 text-xs font-bold uppercase tracking-wider text-slate-500 transition-colors hover:text-slate-900"
        >
          <span className="h-3 w-1 rounded-full bg-amber-500" aria-hidden="true" />
          <span className="flex-1 text-left">{title}</span>
          {isExpanded ? (
            <ChevronDown size={12} aria-hidden="true" />
          ) : (
            <ChevronRight size={12} aria-hidden="true" />
          )}
        </button>
      ) : (
        <div className="mx-3 mb-3 h-px bg-slate-200" aria-hidden="true" />
      )}

      <div className={cn('space-y-0.5', !isExpanded && isSidebarExpanded && 'hidden')}>
        {modules.map((module) => {
          const isActive = isModuleRouteActive(module, currentRoute);
          return (
            <SidebarMenu
              key={module.id}
              module={module}
              isActive={isActive}
              currentRoute={currentRoute}
              isExpanded={isSidebarExpanded}
              onNavigate={onNavigate}
              onExpandSidebar={onExpandSidebar}
            />
          );
        })}
      </div>
    </div>
  );
};

export default SidebarSection;
