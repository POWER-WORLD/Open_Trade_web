'use client';

import React, { useEffect, useId, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { SidebarModule } from '@/hooks/useSidebarModules';

interface SidebarMenuProps {
  module: SidebarModule;
  isActive: boolean;
  isExpanded: boolean;
  currentRoute?: string;
  onNavigate?: () => void;
  onExpandSidebar?: () => void;
}

const isSubmenuActive = (subRoute: string, moduleRoute: string, currentRoute?: string): boolean => {
  if (!currentRoute) return false;
  if (currentRoute === subRoute) return true;
  if (subRoute === moduleRoute) {
    return (
      (subRoute === '/seller/products' &&
        currentRoute.startsWith('/seller/products/') &&
        currentRoute !== '/seller/products/add') ||
      (subRoute === '/seller/services' &&
        currentRoute.startsWith('/seller/services/') &&
        currentRoute.endsWith('/edit'))
    );
  }
  return currentRoute.startsWith(`${subRoute}/`);
};

const SidebarMenu: React.FC<SidebarMenuProps> = ({
  module,
  isActive,
  isExpanded,
  currentRoute,
  onNavigate,
  onExpandSidebar,
}) => {
  const hasSubmenu = Boolean(module.submenus && module.submenus.length > 0);
  const submenuId = useId();

  const isChildActive = Boolean(
    hasSubmenu &&
      module.submenus?.some(
        (sub) => !sub.isHeader && isSubmenuActive(sub.route, module.route, currentRoute)
      )
  );

  const [isOpen, setIsOpen] = useState(isChildActive);

  useEffect(() => {
    if (isChildActive) {
      setIsOpen(true);
    }
  }, [isChildActive]);

  const Icon = module.icon;
  const isParentActive = isActive || isChildActive;

  const itemClasses = cn(
    'group flex w-full items-center rounded-xl px-3 py-2.5 text-left transition-all duration-200',
    isParentActive
      ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 font-bold text-slate-950 shadow-sm'
      : 'text-slate-700 hover:bg-amber-50/70 hover:text-amber-950',
    !isExpanded && 'justify-center px-2'
  );

  const handleToggleSubmenu = () => {
    if (!isExpanded && onExpandSidebar) {
      onExpandSidebar();
      setIsOpen(true);
      return;
    }
    setIsOpen((prev) => !prev);
  };

  return (
    <div className="mb-1">
      {hasSubmenu ? (
        <button
          type="button"
          onClick={handleToggleSubmenu}
          aria-expanded={isExpanded ? isOpen : false}
          aria-controls={submenuId}
          title={!isExpanded ? module.label : undefined}
          className={itemClasses}
        >
          <Icon
            size={20}
            aria-hidden="true"
            className={cn(
              'shrink-0 transition-colors',
              isParentActive ? 'text-slate-950' : 'text-slate-500 group-hover:text-amber-600'
            )}
          />

          <span
            className={cn(
              'ml-3 flex-1 truncate text-sm font-medium transition-opacity duration-200',
              !isExpanded && 'ml-0 w-0 overflow-hidden opacity-0'
            )}
          >
            {module.label}
          </span>

          {isExpanded && (
            <span
              className={cn(
                'ml-auto',
                isParentActive ? 'text-slate-950' : 'text-slate-400 group-hover:text-amber-600'
              )}
              aria-hidden="true"
            >
              {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </span>
          )}
        </button>
      ) : (
        <Link
          href={module.route}
          onClick={onNavigate}
          aria-current={isParentActive ? 'page' : undefined}
          title={!isExpanded ? module.label : undefined}
          className={itemClasses}
        >
          <Icon
            size={20}
            aria-hidden="true"
            className={cn(
              'shrink-0 transition-colors',
              isParentActive ? 'text-slate-950' : 'text-slate-500 group-hover:text-amber-600'
            )}
          />

          <span
            className={cn(
              'ml-3 flex-1 truncate text-sm font-medium transition-opacity duration-200',
              !isExpanded && 'ml-0 w-0 overflow-hidden opacity-0'
            )}
          >
            {module.label}
          </span>
        </Link>
      )}

      {/* Submenu */}
      {hasSubmenu && isOpen && isExpanded && (
        <div
          id={submenuId}
          className="ml-6 mt-1 space-y-1 border-l-2 border-amber-200/80 pl-3"
        >
          {module.submenus!.map((sub, idx) => {
            if (sub.isHeader) {
              return (
                <div
                  key={`${sub.label}-${idx}`}
                  className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400"
                >
                  {sub.label.replace(/---/g, '').trim()}
                </div>
              );
            }

            const isSubActive = isSubmenuActive(sub.route, module.route, currentRoute);

            return (
              <Link
                key={sub.route}
                href={sub.route}
                onClick={onNavigate}
                aria-current={isSubActive ? 'page' : undefined}
                className={cn(
                  'block rounded-lg px-3 py-2 text-sm transition-colors',
                  isSubActive
                    ? 'border border-amber-200/80 bg-amber-50 font-semibold text-amber-900'
                    : 'text-slate-600 hover:bg-amber-50/60 hover:text-amber-950'
                )}
              >
                {sub.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SidebarMenu;
