import React, { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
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
    'group flex w-full items-center rounded-lg px-3 py-2.5 text-left transition-all duration-200',
    isParentActive
      ? 'bg-primary/10 font-semibold text-primary'
      : 'text-foreground/80 hover:bg-muted hover:text-foreground',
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
              isParentActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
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
            <span className="ml-auto text-muted-foreground" aria-hidden="true">
              {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </span>
          )}
        </button>
      ) : (
        <Link
          to={module.route}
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
              isParentActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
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
          className="ml-6 mt-1 space-y-1 border-l-2 border-border pl-3"
        >
          {module.submenus!.map((sub, idx) => {
            if (sub.isHeader) {
              return (
                <div
                  key={`${sub.label}-${idx}`}
                  className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  {sub.label.replace(/---/g, '').trim()}
                </div>
              );
            }

            const isSubActive = isSubmenuActive(sub.route, module.route, currentRoute);

            return (
              <Link
                key={sub.route}
                to={sub.route}
                onClick={onNavigate}
                aria-current={isSubActive ? 'page' : undefined}
                className={cn(
                  'block rounded-md px-3 py-2 text-sm transition-colors',
                  isSubActive
                    ? 'bg-primary/10 font-semibold text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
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
