'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import {
  Menu,
  Search,
  PanelLeftClose,
  PanelLeft,
  Activity,
  Layers,
} from 'lucide-react';
import NotificationDropdown from './NotificationDropdown';
import ProfileDropdown from './ProfileDropdown';

export interface NavbarProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  sidebarCollapsed?: boolean;
  setSidebarCollapsed?: (collapsed: boolean) => void;
  onOpenCommandPalette: () => void;
}

function getRouteLabel(pathname: string): { title: string; subtitle?: string } {
  if (pathname === '/') return { title: 'Dashboard', subtitle: 'Operations & Telemetry' };
  if (pathname.startsWith('/users')) return { title: 'User Management', subtitle: 'Platform Accounts' };
  if (pathname.startsWith('/sellers')) return { title: 'Sellers Directory', subtitle: 'Marketplace Vendors' };
  if (pathname.startsWith('/buyers')) return { title: 'Buyers Directory', subtitle: 'Customer Accounts' };
  if (pathname.startsWith('/shops')) return { title: 'Shops & Outlets', subtitle: 'Seller Storefronts' };
  if (pathname.startsWith('/products')) return { title: 'Products Catalog', subtitle: 'SKU Inventory' };
  if (pathname.startsWith('/services')) return { title: 'Services Catalog', subtitle: 'Service Categories' };
  if (pathname.startsWith('/orders')) return { title: 'Orders & Fulfillment', subtitle: 'Sales Pipeline' };
  if (pathname.startsWith('/bookings')) return { title: 'Service Bookings', subtitle: 'Appointments' };
  if (pathname.startsWith('/reviews')) return { title: 'Reviews & Feedback', subtitle: 'Ratings & Trust' };
  if (pathname.startsWith('/cms')) return { title: 'Content & CMS', subtitle: 'Pages & Policies' };
  if (pathname.startsWith('/settings')) return { title: 'System Settings', subtitle: 'Platform Configuration' };

  return { title: 'Admin Control Center' };
}

export function Navbar({
  sidebarOpen,
  setSidebarOpen,
  sidebarCollapsed = false,
  setSidebarCollapsed,
  onOpenCommandPalette,
}: NavbarProps) {
  const pathname = usePathname();
  const routeInfo = getRouteLabel(pathname);

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-zinc-200 bg-white/90 backdrop-blur-md transition-all shadow-2xs">
      <div className="flex h-full items-center justify-between px-3 sm:px-6 lg:px-8 gap-3 sm:gap-4">
        {/* Left Section: Controls & Breadcrumb/Title */}
        <div className="flex items-center gap-2 sm:gap-3.5 min-w-0">
          {/* Mobile hamburger toggle */}
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar menu"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors lg:hidden shrink-0 shadow-2xs"
          >
            <Menu className="h-4 w-4" />
          </button>

          {/* Desktop sidebar collapse toggle */}
          {setSidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors shrink-0 shadow-2xs cursor-pointer"
            >
              {sidebarCollapsed ? (
                <PanelLeft className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          )}

          {/* Current Page Context Title */}
          <div className="min-w-0 flex items-center gap-2">
            <div className="hidden sm:flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700 shrink-0">
              <Layers className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-zinc-900 sm:text-sm tracking-tight truncate">
                  {routeInfo.title}
                </span>
                {routeInfo.subtitle && (
                  <span className="hidden md:inline-flex items-center rounded-full bg-zinc-100 px-2 py-0.2 text-[10px] font-semibold text-zinc-600 border border-zinc-200/80">
                    {routeInfo.subtitle}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Center Section: Global Search Bar */}
        <div className="flex-1 max-w-md mx-auto hidden md:block">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="w-full flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50/80 px-3.5 py-1.5 text-xs text-zinc-400 hover:bg-zinc-100 hover:border-zinc-300 hover:text-zinc-600 transition-all shadow-2xs cursor-pointer group"
          >
            <div className="flex items-center gap-2.5">
              <Search className="h-3.5 w-3.5 text-zinc-400 group-hover:text-zinc-600 transition-colors" />
              <span>Search platform, routes, or entities...</span>
            </div>
            <kbd className="hidden lg:inline-flex items-center gap-0.5 rounded-md border border-zinc-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-zinc-500 shadow-2xs">
              <span className="text-xs">⌘</span>K
            </kbd>
          </button>
        </div>

        {/* Right Section: System Status & User Actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Mobile search button */}
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Search"
            className="flex md:hidden h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors shadow-2xs"
          >
            <Search className="h-4 w-4" />
          </button>

          {/* Operational Status Pill */}
          <div className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
            <span>Systems Normal</span>
          </div>

          {/* Notifications Dropdown */}
          <NotificationDropdown />

          {/* User Profile Dropdown */}
          <ProfileDropdown />
        </div>
      </div>
    </header>
  );
}

export default Navbar;
