import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, Search, Settings, User, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useSidebarModules } from '@/hooks/useSidebarModules';
import { getNotifications } from '@/services/communicationService';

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
  const navigate = useNavigate();
  const sections = useSidebarModules(currentUser);

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  const profileRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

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

  const handleLogout = () => {
    setIsProfileOpen(false);
    logout();
    navigate('/seller/login');
  };

  const handleSelectSearchTarget = (route: string) => {
    setSearchQuery('');
    setIsSearchOpen(false);
    navigate(route);
  };

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && searchResults.length > 0) {
      event.preventDefault();
      handleSelectSearchTarget(searchResults[0].route);
    }
  };

  const displayName = currentUser?.seller_full_name || currentUser?.full_name || 'Seller';
  const displayEmail = currentUser?.seller_email || currentUser?.email || '';
  const initial = displayName.charAt(0).toUpperCase() || 'S';

  return (
    <header className="fixed top-0 z-30 h-16 w-full border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
      <div className="flex h-full items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: Logo & Mobile Menu Toggle */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            aria-label={isSidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isSidebarOpen}
            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:hidden"
          >
            <Menu size={22} aria-hidden="true" />
          </button>
          <Link to="/seller/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <span className="text-base font-bold">O</span>
            </div>
            <span className="hidden text-lg font-bold tracking-tight text-foreground sm:block">
              openedtrade
            </span>
          </Link>
        </div>

        {/* Center: Quick Navigation Search */}
        <div ref={searchRef} className="relative mx-4 hidden max-w-xl flex-1 md:flex">
          <div className="relative w-full">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              autoComplete="off"
              value={searchQuery}
              onFocus={() => setIsSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsSearchOpen(true);
              }}
              onKeyDown={handleSearchKeyDown}
              aria-label="Quick jump to seller module or page"
              aria-expanded={isSearchOpen && searchResults.length > 0}
              aria-controls="navbar-quick-nav"
              placeholder="Jump to module or page (e.g. orders, inventory, payouts)..."
              className="block w-full rounded-xl border border-input bg-muted/50 py-2 pl-9 pr-8 text-sm text-foreground placeholder:text-muted-foreground transition focus:border-ring focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          {isSearchOpen && searchQuery.trim().length > 0 && (
            <div
              id="navbar-quick-nav"
              role="listbox"
              aria-label="Quick navigation results"
              className="absolute left-0 right-0 top-full z-50 mt-2 max-h-80 overflow-y-auto rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-xl"
            >
              {searchResults.length === 0 ? (
                <div className="px-3 py-4 text-center text-sm text-muted-foreground">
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
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-muted"
                  >
                    <span className="truncate font-medium text-foreground">{item.label}</span>
                    <span className="ml-3 shrink-0 rounded-md bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
                      {item.section}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            to="/seller/notifications"
            aria-label={
              unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'
            }
            className="relative rounded-full p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Bell size={20} aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground ring-2 ring-card">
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
              className="flex items-center gap-2 rounded-full p-1 pr-2 transition-colors hover:bg-muted"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-sm font-bold text-primary">
                {initial}
              </div>
              <div className="hidden text-left md:block">
                <p className="max-w-[120px] truncate text-sm font-medium text-foreground">
                  {displayName}
                </p>
              </div>
            </button>

            {isProfileOpen && (
              <div
                role="menu"
                aria-label="Account options"
                className="absolute right-0 z-50 mt-2 w-60 rounded-xl border border-border bg-popover py-1.5 text-popover-foreground shadow-xl"
              >
                <div className="border-b border-border px-4 py-3">
                  <p className="truncate text-sm font-semibold text-foreground">{displayName}</p>
                  {displayEmail && (
                    <p className="truncate text-xs text-muted-foreground">{displayEmail}</p>
                  )}
                </div>

                <Link
                  to="/seller/settings/Profileinfo"
                  role="menuitem"
                  onClick={() => setIsProfileOpen(false)}
                  className="flex items-center px-4 py-2 text-sm text-foreground transition-colors hover:bg-muted"
                >
                  <User size={16} className="mr-3 text-muted-foreground" aria-hidden="true" />
                  Profile Information
                </Link>

                <Link
                  to="/seller/account-review"
                  role="menuitem"
                  onClick={() => setIsProfileOpen(false)}
                  className="flex items-center px-4 py-2 text-sm text-foreground transition-colors hover:bg-muted"
                >
                  <Settings size={16} className="mr-3 text-muted-foreground" aria-hidden="true" />
                  Account Review
                </Link>

                <div className="mt-1 border-t border-border pt-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex w-full items-center px-4 py-2 text-sm font-medium text-destructive transition-colors hover:bg-rose-50"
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
