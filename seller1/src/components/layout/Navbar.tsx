'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, ChevronDown, LogOut, Menu, Search, Settings, User, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useSidebarModules } from '@/hooks/useSidebarModules';
import { getNotifications } from '@/services/communicationService';
import { OpenedTradeLogo } from '@/components/ui/OpenedTradeLogo';
import { cn } from '@/lib/utils';

interface NavbarProps {
  onMenuClick: () => void;
  isSidebarOpen?: boolean;
}

interface QuickNavTarget {
  label: string;
  section: string;
  route: string;
  description?: string;
}

const Navbar: React.FC<NavbarProps> = ({ onMenuClick, isSidebarOpen = false }) => {
  const { currentUser, token, logout } = useAuth();
  const router = useRouter();
  const sections = useSidebarModules(currentUser);

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  const profileRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const quickNavItems = useMemo<QuickNavTarget[]>(() => {
    const items: QuickNavTarget[] = [];
    const seenRoutes = new Set<string>();

    sections.forEach((section) => {
      section.modules.forEach((mod) => {
        if (mod.submenus && mod.submenus.length > 0) {
          mod.submenus.forEach((sub) => {
            if (sub.isHeader || seenRoutes.has(sub.route)) return;
            seenRoutes.add(sub.route);
            items.push({
              label: `${mod.label} — ${sub.label}`,
              section: section.title,
              route: sub.route,
              description: mod.description,
            });
          });
        } else if (!seenRoutes.has(mod.route)) {
          seenRoutes.add(mod.route);
          items.push({
            label: mod.label,
            section: section.title,
            route: mod.route,
            description: mod.description,
          });
        }
      });
    });

    return items;
  }, [sections]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return quickNavItems
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.section.toLowerCase().includes(q) ||
          item.route.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [quickNavItems, searchQuery]);

  // Monitor scroll for subtle sticky header depth effect (mirrors buyer2 NavbarRowTwo)
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Keyboard shortcut listener: "/" or "Ctrl+K" / "Cmd+K" to focus quick search
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (
        (event.key === '/' && !isInput) ||
        ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k')
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Fetch live unread notification count when authenticated
  useEffect(() => {
    if (!token) {
      setUnreadCount(0);
      return;
    }

    let cancelled = false;
    getNotifications({
      token,
      searchParams: { page: 1, limit: 1, isRead: false },
    })
      .then((response) => {
        if (cancelled) return;
        const count = Number(response?.summary?.unreadCount);
        setUnreadCount(Number.isFinite(count) && count > 0 ? count : 0);
      })
      .catch(() => {
        if (!cancelled) setUnreadCount(0);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  // Close menus on outside click or Escape
  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (profileRef.current && !profileRef.current.contains(target)) {
        setIsProfileOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(target)) {
        setIsSearchOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsProfileOpen(false);
        setIsSearchOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = useCallback(() => {
    setIsProfileOpen(false);
    logout();
    router.push('/seller/login');
  }, [logout, router]);

  const handleSelectSearchTarget = useCallback(
    (route: string) => {
      setSearchQuery('');
      setIsSearchOpen(false);
      router.push(route);
    },
    [router]
  );

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (searchResults.length > 0) {
      handleSelectSearchTarget(searchResults[0].route);
    }
  };

  const displayName = currentUser?.seller_full_name || currentUser?.full_name || 'Seller';
  const greetingName = displayName.split(' ')[0] || 'Seller';
  const displayEmail = currentUser?.seller_email || currentUser?.email || '';
  const initial = displayName.charAt(0).toUpperCase() || 'S';

  return (
    <header
      role="banner"
      className={cn(
        'fixed top-0 z-30 h-16 w-full border-b border-gray-200/80 bg-white/95 text-slate-800 backdrop-blur-md transition-shadow duration-200',
        isScrolled ? 'shadow-md' : 'shadow-sm'
      )}
    >
      <div className="mx-auto flex h-full max-w-[1920px] items-center justify-between gap-3 px-3 md:px-4 lg:gap-4 lg:px-5 xl:px-6">
        {/* Left: Mobile Menu Toggle + Brand Logo */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            aria-label={isSidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isSidebarOpen}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-700 transition-colors hover:bg-amber-50 hover:text-amber-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 lg:hidden"
          >
            <Menu size={20} aria-hidden="true" />
          </button>

          <OpenedTradeLogo size="md" href="/seller/dashboard" />

          <span className="hidden items-center rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-800 sm:inline-flex">
            Seller Hub
          </span>
        </div>

        {/* Center: Quick Navigation Search */}
        <div ref={searchRef} className="relative mx-4 hidden max-w-xl flex-1 md:flex">
          <form
            role="search"
            aria-label="Quick navigation search"
            onSubmit={handleSearchSubmit}
            className="w-full"
          >
            <div
              className={cn(
                'flex w-full items-center overflow-hidden rounded-2xl border bg-white shadow-sm transition-all duration-200',
                isSearchFocused
                  ? 'border-amber-500 shadow-md ring-2 ring-amber-400/30'
                  : 'border-slate-300 hover:border-slate-400'
              )}
            >
              <div className="relative flex flex-grow items-center">
                <input
                  ref={searchInputRef}
                  type="search"
                  autoComplete="off"
                  spellCheck={false}
                  value={searchQuery}
                  onFocus={() => {
                    setIsSearchFocused(true);
                    setIsSearchOpen(true);
                  }}
                  onBlur={() => setIsSearchFocused(false)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setIsSearchOpen(true);
                  }}
                  aria-label="Quick jump to seller module or page"
                  aria-expanded={isSearchOpen && searchResults.length > 0}
                  aria-controls="navbar-quick-nav"
                  placeholder="Jump to module or page (e.g. orders, inventory, payouts)..."
                  className="w-full bg-transparent px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none sm:text-sm [&::-webkit-search-cancel-button]:hidden"
                />

                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Clear search"
                    className="mr-2 flex h-6 w-6 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-500"
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                )}

                {!searchQuery && !isSearchFocused && (
                  <div className="pointer-events-none mr-3 hidden items-center rounded border border-slate-200/80 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 xl:flex">
                    <span>/</span>
                  </div>
                )}
              </div>

              <button
                type="submit"
                aria-label="Jump to top search match"
                className="flex min-w-[46px] cursor-pointer items-center justify-center bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 py-2.5 font-bold text-slate-950 shadow-sm transition-all hover:brightness-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600"
              >
                <Search size={16} className="text-slate-950" aria-hidden="true" />
              </button>
            </div>
          </form>

          {isSearchOpen && searchQuery.trim().length > 0 && (
            <div
              id="navbar-quick-nav"
              role="listbox"
              aria-label="Quick navigation results"
              className="scrollbar-thin absolute left-0 right-0 top-full z-50 mt-2 max-h-80 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 text-slate-800 shadow-2xl"
            >
              {searchResults.length === 0 ? (
                <div className="px-3 py-4 text-center text-sm text-slate-500">
                  No matching pages found for &ldquo;{searchQuery}&rdquo;
                </div>
              ) : (
                searchResults.map((item) => (
                  <button
                    key={item.route}
                    type="button"
                    role="option"
                    aria-selected={false}
                    onClick={() => handleSelectSearchTarget(item.route)}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-amber-50/70 hover:text-amber-950"
                  >
                    <span className="truncate font-semibold text-slate-800">{item.label}</span>
                    <span className="ml-3 shrink-0 rounded-md border border-amber-200/70 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
                      {item.section}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Right: Notifications & Account Menu */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/seller/notifications"
            aria-label={
              unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'
            }
            className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-transparent text-slate-700 transition-all hover:border-amber-200 hover:bg-amber-50 hover:text-amber-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <Bell size={19} aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gradient-to-r from-amber-400 to-amber-500 px-1 text-[10px] font-extrabold text-slate-950 shadow-sm ring-2 ring-white">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </Link>

          {/* Profile Dropdown */}
          <div ref={profileRef} className="relative">
            <button
              type="button"
              onClick={() => setIsProfileOpen((prev) => !prev)}
              aria-expanded={isProfileOpen}
              aria-haspopup="menu"
              aria-label="Account menu"
              className="group flex cursor-pointer items-center gap-2.5 rounded-xl border border-transparent px-2.5 py-1.5 text-slate-800 transition-all hover:border-amber-200 hover:bg-amber-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-sm font-bold text-amber-700">
                {initial}
              </div>
              <div className="hidden text-left leading-tight md:block">
                <div className="text-[11px] font-medium text-slate-500">
                  Hello, {greetingName}
                </div>
                <div className="flex items-center gap-1 text-xs font-bold text-slate-900 sm:text-sm">
                  <span className="max-w-[120px] truncate">{displayName}</span>
                  <ChevronDown
                    size={13}
                    aria-hidden="true"
                    className={cn(
                      'text-slate-400 transition-transform duration-200',
                      isProfileOpen ? 'rotate-180 text-amber-600' : 'group-hover:text-amber-600'
                    )}
                  />
                </div>
              </div>
            </button>

            {isProfileOpen && (
              <div
                role="menu"
                aria-label="Account options"
                className="absolute right-0 z-50 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 text-slate-800 shadow-2xl"
              >
                <div className="mb-1.5 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5">
                  <p className="truncate text-sm font-bold text-slate-900">{displayName}</p>
                  {displayEmail && (
                    <p className="truncate text-xs text-slate-500">{displayEmail}</p>
                  )}
                </div>

                <Link
                  href="/seller/settings/Profileinfo"
                  role="menuitem"
                  onClick={() => setIsProfileOpen(false)}
                  className="flex items-center rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-amber-50 hover:text-amber-700"
                >
                  <User size={16} className="mr-3 text-slate-400" aria-hidden="true" />
                  Profile Information
                </Link>

                <Link
                  href="/seller/account-review"
                  role="menuitem"
                  onClick={() => setIsProfileOpen(false)}
                  className="flex items-center rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-amber-50 hover:text-amber-700"
                >
                  <Settings size={16} className="mr-3 text-slate-400" aria-hidden="true" />
                  Account Review
                </Link>

                <div className="mt-1.5 border-t border-slate-100 pt-1.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex w-full items-center rounded-xl px-3 py-2 text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-50"
                  >
                    <LogOut size={16} className="mr-3" aria-hidden="true" />
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
