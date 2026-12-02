'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  LayoutDashboard,
  Users,
  Store,
  ShoppingBag,
  Briefcase,
  Package,
  Wrench,
  ShoppingCart,
  CalendarCheck,
  Star,
  FileText,
  Settings,
  ArrowRight,
} from 'lucide-react';

interface PaletteItem {
  id: string;
  title: string;
  category: 'Navigation' | 'Quick Actions';
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  keywords?: string[];
  badge?: string;
}

const PALETTE_ITEMS: PaletteItem[] = [
  // Navigation
  { id: 'nav-dashboard', title: 'Dashboard & Telemetry', category: 'Navigation', href: '/', icon: LayoutDashboard, keywords: ['home', 'overview', 'stats', 'analytics', 'revenue'] },
  { id: 'nav-users', title: 'User Management', category: 'Navigation', href: '/users', icon: Users, keywords: ['accounts', 'customers', 'members'] },
  { id: 'nav-sellers', title: 'Seller Directory', category: 'Navigation', href: '/sellers', icon: Store, keywords: ['vendors', 'merchants', 'stores'] },
  { id: 'nav-buyers', title: 'Buyer Directory', category: 'Navigation', href: '/buyers', icon: ShoppingBag, keywords: ['clients', 'consumers'] },
  { id: 'nav-shops', title: 'Shops & Outlets', category: 'Navigation', href: '/shops', icon: Briefcase, keywords: ['marketplace', 'branches'] },
  { id: 'nav-products', title: 'Product Catalog', category: 'Navigation', href: '/products', icon: Package, keywords: ['items', 'inventory', 'stock'] },
  { id: 'nav-services', title: 'Services Catalog', category: 'Navigation', href: '/services', icon: Wrench, keywords: ['offerings', 'skills'] },
  { id: 'nav-orders', title: 'Orders & Fulfillment', category: 'Navigation', href: '/orders', icon: ShoppingCart, keywords: ['sales', 'purchases', 'transactions'] },
  { id: 'nav-bookings', title: 'Service Bookings', category: 'Navigation', href: '/bookings', icon: CalendarCheck, keywords: ['appointments', 'reservations'] },
  { id: 'nav-reviews', title: 'Reviews & Feedback', category: 'Navigation', href: '/reviews', icon: Star, keywords: ['ratings', 'comments', 'testimonials'] },
  { id: 'nav-cms', title: 'Pages & CMS', category: 'Navigation', href: '/cms', icon: FileText, keywords: ['content', 'terms', 'privacy', 'policy'] },
  { id: 'nav-settings', title: 'Platform Settings', category: 'Navigation', href: '/settings', icon: Settings, keywords: ['configuration', 'preferences', 'system', 'api'] },

  // Quick Actions
  { id: 'act-sett-audit', title: 'Security & System Settings', category: 'Quick Actions', href: '/settings', icon: Settings, badge: 'Config' },
];

export interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  const inputRef = useRef<HTMLInputElement>(null);

  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
    }
  }

  useEffect(() => {
    if (!isOpen) return;
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 50);
    return () => clearTimeout(focusTimer);
  }, [isOpen]);

  const filteredItems = useMemo(() => {
    if (!query.trim()) return PALETTE_ITEMS;
    const q = query.toLowerCase().trim();
    return PALETTE_ITEMS.filter((item) => {
      const matchTitle = item.title.toLowerCase().includes(q);
      const matchCategory = item.category.toLowerCase().includes(q);
      const matchKeywords = item.keywords?.some((k) => k.toLowerCase().includes(q));
      return matchTitle || matchCategory || matchKeywords;
    });
  }, [query]);

  const handleSelect = useCallback((item: PaletteItem) => {
    onClose();
    router.push(item.href);
  }, [onClose, router]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredItems.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % Math.max(1, filteredItems.length));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredItems[selectedIndex]) {
          handleSelect(filteredItems[selectedIndex]);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredItems, selectedIndex, handleSelect, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global Search and Command Palette"
      className="fixed inset-0 z-50 flex items-start justify-center p-4 sm:p-6 md:p-20 overflow-y-auto bg-black/50 backdrop-blur-sm transition-opacity"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 border-b border-zinc-200 px-4 py-3.5 sm:px-5">
          <Search className="h-5 w-5 text-zinc-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Type a command, page, or search query... (e.g. Orders, Sellers)"
            className="w-full bg-transparent text-sm sm:text-base text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center rounded-md border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-500">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="max-h-[380px] overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-zinc-200 scrollbar-track-transparent">
          {filteredItems.length === 0 ? (
            <div className="py-12 text-center text-zinc-500 text-sm">
              <p className="font-medium text-zinc-700">No matching results found</p>
              <p className="text-xs text-zinc-400 mt-1">Try searching for keywords like &quot;orders&quot;, &quot;sellers&quot;, &quot;settings&quot;, or &quot;users&quot;.</p>
            </div>
          ) : (
            <div className="space-y-1">
              {filteredItems.map((item, index) => {
                const isSelected = index === selectedIndex;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs sm:text-sm transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-zinc-900 text-white'
                        : 'text-zinc-700 hover:bg-zinc-100'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-lg border shrink-0 transition-colors ${
                          isSelected
                            ? 'border-zinc-700 bg-zinc-800 text-white'
                            : 'border-zinc-200 bg-zinc-50 text-zinc-600'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="truncate">
                        <p className={`font-semibold truncate ${isSelected ? 'text-white' : 'text-zinc-900'}`}>
                          {item.title}
                        </p>
                        <p className={`text-[11px] truncate ${isSelected ? 'text-zinc-400' : 'text-zinc-500'}`}>
                          {item.category} • {item.href}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 ml-3">
                      {item.badge && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                            isSelected
                              ? 'bg-zinc-800 text-zinc-200 border border-zinc-700'
                              : 'bg-zinc-100 text-zinc-700 border border-zinc-200'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                      <ArrowRight className={`h-3.5 w-3.5 ${isSelected ? 'text-white' : 'text-zinc-400'}`} />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="flex items-center justify-between border-t border-zinc-100 bg-zinc-50/75 px-4 py-2.5 text-[11px] text-zinc-500">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 font-semibold text-zinc-600">↑↓</kbd>
              Navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 font-semibold text-zinc-600">↵</kbd>
              Select
            </span>
          </div>
          <span className="text-zinc-400 hidden sm:inline">openedtrade Universal Command Center</span>
        </div>
      </div>
    </div>
  );
}

export default CommandPalette;
