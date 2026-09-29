'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  User,
  Settings,
  ShieldCheck,
  ShoppingBag,
  LogOut,
  ChevronDown,
} from 'lucide-react';

export function ProfileDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const handleSignOut = () => {
    if (confirm('Are you sure you want to sign out of the Admin Control Center?')) {
      setLoggingOut(true);
      // Clean sign out action
      setTimeout(() => {
        window.location.href = '/';
      }, 500);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Admin Profile Menu"
        aria-expanded={isOpen}
        className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white p-1 sm:px-2.5 sm:py-1.5 transition-all hover:bg-zinc-100 hover:border-zinc-300 cursor-pointer shadow-2xs"
      >
        <div className="relative flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-zinc-900 text-xs font-bold text-white shadow-2xs">
          <span>SA</span>
          <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
        </div>

        <div className="hidden sm:block text-left">
          <p className="text-xs font-bold text-zinc-900 leading-tight">Super Admin</p>
          <p className="text-[10px] text-zinc-500 leading-tight">Root Access</p>
        </div>

        <ChevronDown className={`hidden sm:block h-3.5 w-3.5 text-zinc-400 transition-transform ${isOpen ? 'rotate-180 text-zinc-900' : ''}`} />
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-orientation="vertical"
          className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl z-50 animate-fade-in"
        >
          {/* User Card */}
          <div className="border-b border-zinc-100 bg-zinc-50/75 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-900 text-sm font-bold text-white shadow-sm">
                SA
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-sm text-zinc-900 truncate">Super Admin</p>
                <p className="text-xs text-zinc-500 truncate">admin@openedtrade.com</p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-zinc-700">
                <ShieldCheck className="h-3 w-3 text-emerald-600" />
                Root Authority
              </span>
              <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                Online
              </span>
            </div>
          </div>

          {/* Links */}
          <div className="p-1.5 space-y-0.5">
            <Link
              href="/settings"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
            >
              <Settings className="h-4 w-4 text-zinc-500" />
              <span>Platform Settings</span>
            </Link>

            <Link
              href="/users"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
            >
              <User className="h-4 w-4 text-zinc-500" />
              <span>User Directory</span>
            </Link>

            <Link
              href="/orders"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
            >
              <ShoppingBag className="h-4 w-4 text-zinc-500" />
              <span>Orders Overview</span>
            </Link>
          </div>

          {/* Sign Out */}
          <div className="border-t border-zinc-100 p-1.5">
            <button
              type="button"
              onClick={handleSignOut}
              disabled={loggingOut}
              className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4 text-zinc-500" />
              <span>{loggingOut ? 'Signing out...' : 'Sign Out'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProfileDropdown;
