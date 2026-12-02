'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Store,
  ShoppingBag,
  Briefcase,
  Package,
  Wrench,
  ShoppingCart,
  CalendarCheck,
  Settings,
  Star,
  ChevronDown,
  FileText,
  X,
} from 'lucide-react';

export interface NavChildItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

export interface NavSectionItem {
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  children: NavChildItem[];
  badge?: string;
}

export interface NavSingleItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

export type NavItem = NavSingleItem | (NavSectionItem & { isSection: true });

export function isNavSection(item: NavItem): item is NavSectionItem & { isSection: true } {
  return 'isSection' in item && item.isSection === true;
}

export interface NavGroup {
  groupLabel?: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    groupLabel: 'OVERVIEW',
    items: [
      { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    ],
  },
  {
    groupLabel: 'MARKETPLACE',
    items: [
      { name: 'Users', href: '/users', icon: Users },
      { name: 'Sellers', href: '/sellers', icon: Store },
      { name: 'Buyers', href: '/buyers', icon: ShoppingBag },
      { name: 'Shops', href: '/shops', icon: Briefcase },
      { name: 'Products', href: '/products', icon: Package },
      { name: 'Services', href: '/services', icon: Wrench },
      { name: 'Orders', href: '/orders', icon: ShoppingCart },
      { name: 'Bookings', href: '/bookings', icon: CalendarCheck },
    ],
  },
  {
    groupLabel: 'GOVERNANCE',
    items: [
      { name: 'Reviews', href: '/reviews', icon: Star },
      { name: 'Pages / CMS', href: '/cms', icon: FileText },
      { name: 'Settings', href: '/settings', icon: Settings },
    ],
  },
];

function CollapsibleNavSection({
  item,
  pathname,
  setIsOpen,
  isCollapsed = false,
}: {
  item: NavSectionItem;
  pathname: string;
  setIsOpen?: (val: boolean) => void;
  isCollapsed?: boolean;
}) {
  const hasActiveChild = item.children.some(
    (child) => pathname === child.href || pathname.startsWith(`${child.href}/`)
  );
  const [isExpanded, setIsExpanded] = useState<boolean>(hasActiveChild);
  const [prevHasActiveChild, setPrevHasActiveChild] = useState<boolean>(hasActiveChild);

  if (hasActiveChild !== prevHasActiveChild) {
    setPrevHasActiveChild(hasActiveChild);
    if (hasActiveChild) {
      setIsExpanded(true);
    }
  }

  const Icon = item.icon;

  if (isCollapsed) {
    return (
      <div className="relative group">
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          title={item.name}
          className={`w-full flex items-center justify-center p-2.5 rounded-xl transition-all ${
            hasActiveChild
              ? 'bg-zinc-900 text-white shadow-2xs'
              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
          }`}
        >
          <Icon className="h-5 w-5" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        aria-expanded={isExpanded}
        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs sm:text-[13px] font-medium transition-all text-left group cursor-pointer ${
          hasActiveChild
            ? 'text-zinc-900 bg-zinc-100/70 font-semibold'
            : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100/80'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Icon className={`h-4 w-4 shrink-0 transition-colors ${
            hasActiveChild ? 'text-zinc-900' : 'text-zinc-400 group-hover:text-zinc-800'
          }`} />
          <span className="truncate">{item.name}</span>
        </div>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-zinc-400 transition-transform duration-200 ${
            isExpanded ? 'rotate-180 text-zinc-900' : 'group-hover:text-zinc-600'
          }`}
        />
      </button>

      {isExpanded && (
        <div className="pl-3.5 ml-3 border-l border-zinc-200/80 space-y-0.5 pt-0.5 pb-1">
          {item.children.map((child) => {
            const isActive = pathname === child.href || pathname.startsWith(`${child.href}/`);
            const ChildIcon = child.icon;
            return (
              <Link
                key={child.href}
                href={child.href}
                onClick={() => setIsOpen && setIsOpen(false)}
                className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all group relative ${
                  isActive
                    ? 'text-zinc-900 bg-zinc-100 font-semibold'
                    : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50'
                }`}
              >
                {isActive && (
                  <span className="absolute -left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-1 rounded-r-full bg-zinc-900" />
                )}
                <ChildIcon className={`h-3.5 w-3.5 shrink-0 transition-colors ${
                  isActive ? 'text-zinc-900' : 'text-zinc-400 group-hover:text-zinc-700'
                }`} />
                <span className="truncate">{child.name}</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export interface SidebarProps {
  isOpen?: boolean;
  setIsOpen?: (open: boolean) => void;
  isCollapsed?: boolean;
}

export function Sidebar({ isOpen = false, setIsOpen, isCollapsed = false }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      aria-label="Admin Navigation Sidebar"
      className={`
        fixed inset-y-0 left-0 z-50 bg-white border-r border-zinc-200 flex flex-col transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] shadow-xs
        lg:static
        ${isOpen ? 'translate-x-0 w-72' : '-translate-x-full lg:translate-x-0'}
        ${isCollapsed ? 'lg:w-20' : 'lg:w-64'}
      `}
    >
      {/* Brand Header */}
      <div className="h-16 min-h-[64px] flex items-center justify-between px-4 sm:px-5 border-b border-zinc-200/80">
        <Link
          href="/"
          onClick={() => setIsOpen && setIsOpen(false)}
          className="flex items-center gap-2.5 min-w-0 group"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-900 text-white shadow-2xs group-hover:bg-black transition-colors shrink-0">
            <Store className="h-4 w-4" />
          </div>
          {!isCollapsed && (
            <div className="min-w-0">
              <span className="text-base font-bold text-zinc-900 tracking-tight leading-none block truncate">
                openedtrade
              </span>
              <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-widest leading-none mt-1 block">
                Admin Console
              </span>
            </div>
          )}
        </Link>

        {/* Close button for mobile drawer */}
        {setIsOpen && (
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close sidebar"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition-colors lg:hidden shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Nav Items List */}
      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-5 scrollbar-thin scrollbar-thumb-zinc-200 scrollbar-track-transparent">
        {NAV_GROUPS.map((group, groupIdx) => (
          <div key={group.groupLabel || `group-${groupIdx}`} className="space-y-1">
            {group.groupLabel && !isCollapsed && (
              <p className="px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-400 mb-1.5 select-none">
                {group.groupLabel}
              </p>
            )}

            <div className="space-y-0.5">
              {group.items.map((item) => {
                if (isNavSection(item)) {
                  return (
                    <CollapsibleNavSection
                      key={item.name}
                      item={item}
                      pathname={pathname}
                      setIsOpen={setIsOpen}
                      isCollapsed={isCollapsed}
                    />
                  );
                }

                const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(`${item.href}/`));
                const Icon = item.icon;

                if (isCollapsed) {
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setIsOpen && setIsOpen(false)}
                      title={item.name}
                      className={`flex items-center justify-center p-2.5 rounded-xl transition-all ${
                        isActive
                          ? 'bg-zinc-900 text-white shadow-2xs font-semibold'
                          : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </Link>
                  );
                }

                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setIsOpen && setIsOpen(false)}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs sm:text-[13px] font-medium transition-all group relative overflow-hidden ${
                      isActive
                        ? 'bg-zinc-900 text-white font-semibold shadow-2xs'
                        : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100/80'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 transition-transform ${
                      isActive ? 'text-white' : 'text-zinc-400 group-hover:text-zinc-800'
                    }`} />
                    <span className="truncate">{item.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Profile Summary */}
      <div className="p-3 border-t border-zinc-200/80 bg-zinc-50/50">
        {!isCollapsed ? (
          <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-2.5 shadow-2xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-white font-bold text-xs shrink-0 shadow-2xs">
                <span>SA</span>
                <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-white bg-emerald-500" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-zinc-900 truncate leading-tight">Super Admin</p>
                <p className="text-[10px] text-zinc-400 truncate leading-tight mt-0.5">Control Center</p>
              </div>
            </div>

            <Link
              href="/settings"
              onClick={() => setIsOpen && setIsOpen(false)}
              aria-label="Settings"
              title="Settings"
              className="p-1.5 text-zinc-400 hover:text-zinc-800 hover:bg-zinc-100 rounded-lg transition-colors"
            >
              <Settings className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="flex justify-center">
            <Link
              href="/settings"
              onClick={() => setIsOpen && setIsOpen(false)}
              title="Settings"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-zinc-200 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 transition-colors shadow-2xs"
            >
              <Settings className="h-4 w-4" />
            </Link>
          </div>
        )}
      </div>
    </aside>
  );
}

export default Sidebar;
