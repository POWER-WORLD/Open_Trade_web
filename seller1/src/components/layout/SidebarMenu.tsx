import React from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';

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

interface SidebarMenuProps {
  module: SidebarModule;
  isActive: boolean;
  isExpanded: boolean;
}

const SidebarMenu: React.FC<SidebarMenuProps> = ({ module, isActive, isExpanded }) => {
  const [isOpen, setIsOpen] = useState(false);
  const Icon = module.icon;
  const hasSubmenu = module.submenus && module.submenus.length > 0;

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (hasSubmenu) {
      e.preventDefault();
      setIsOpen(!isOpen);
    }
  };

  return (
    <div className="mb-1">
      <Link
        to={module.route}
        onClick={handleClick}
        className={cn(
          "flex items-center px-3 py-2.5 rounded-lg group transition-all duration-200",
          isActive
            ? "bg-blue-50 text-blue-700"
            : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
        )}
      >
        <Icon
          size={20}
          className={cn(
            "flex-shrink-0 transition-colors",
            isActive ? "text-blue-600" : "text-gray-400 group-hover:text-gray-500"
          )}
        />

        <span className={cn(
          "ml-3 font-medium text-sm flex-1 transition-opacity duration-200",
          !isExpanded && "opacity-0 w-0 overflow-hidden ml-0"
        )}>
          {module.label}
        </span>

        {hasSubmenu && isExpanded && (
          <span className="ml-auto">
            {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </span>
        )}
      </Link>

      {/* Submenu */}
      {hasSubmenu && isOpen && isExpanded && (
        <div className="ml-9 mt-1 space-y-1 border-l-2 border-gray-100 pl-2 animate-in slide-in-from-top-2 duration-200">
          {module.submenus!.map((sub, idx) => {
            // Handle header items (for hybrid sellers)
            if (sub.isHeader) {
              return (
                <div key={idx} className="px-3 py-1.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  {sub.label.replace(/---/g, '').trim()}
                </div>
              );
            }

            return (
              <Link
                key={idx}
                to={sub.route}
                className="block px-3 py-2 text-sm text-gray-600 hover:text-blue-600 hover:bg-gray-50 rounded-md transition-colors"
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
