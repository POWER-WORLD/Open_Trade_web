'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Bell,
  Check,
  CheckCheck,
  AlertTriangle,
  Clock,
  Store,
  ShoppingBag,
  Package,
  ShieldAlert,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';

export interface AdminNotification {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
  category: 'sellers' | 'orders' | 'system' | 'catalog';
  tone: 'amber' | 'emerald' | 'blue' | 'rose';
  href: string;
}

const INITIAL_NOTIFICATIONS: AdminNotification[] = [
  {
    id: 'notif-1',
    title: 'Seller Account Verification',
    description: 'New merchant storefront registration submitted for identity and business documentation review.',
    timestamp: '15m ago',
    read: false,
    category: 'sellers',
    tone: 'amber',
    href: '/sellers',
  },
  {
    id: 'notif-2',
    title: 'Catalog Product Moderation',
    description: 'New product listings submitted by verified merchants requiring policy compliance check.',
    timestamp: '35m ago',
    read: false,
    category: 'catalog',
    tone: 'blue',
    href: '/products',
  },
  {
    id: 'notif-3',
    title: 'Order Settlement Completed',
    description: 'Batched payout reconciliation and marketplace commission processing completed successfully.',
    timestamp: '1h ago',
    read: true,
    category: 'orders',
    tone: 'emerald',
    href: '/orders',
  },
  {
    id: 'notif-4',
    title: 'System Security Audit',
    description: 'Automated policy check passed. All administrative roles verified and secure.',
    timestamp: '3h ago',
    read: true,
    category: 'system',
    tone: 'blue',
    href: '/settings',
  },
];

export function NotificationDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AdminNotification[]>(INITIAL_NOTIFICATIONS);
  const [activeTab, setActiveTab] = useState<'all' | 'unread'>('all');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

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

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const markAsRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const filteredNotifications = notifications.filter((n) => {
    if (activeTab === 'unread') return !n.read;
    return true;
  });

  const getCategoryIcon = (category: string, _tone: string) => {
    switch (category) {
      case 'sellers':
        return <Store className="h-4 w-4" />;
      case 'orders':
        return <ShoppingBag className="h-4 w-4" />;
      case 'catalog':
        return <Package className="h-4 w-4" />;
      case 'system':
        return <ShieldAlert className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="View notifications"
        aria-expanded={isOpen}
        className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer shadow-2xs"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-zinc-900 px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-orientation="vertical"
          className="absolute right-0 mt-2 w-[340px] sm:w-[380px] overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl z-50 animate-fade-in"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-zinc-900">Notifications</h3>
              {unreadCount > 0 && (
                <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-800">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="flex items-center gap-1 text-[11px] font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer transition-colors"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          {/* Filter Tabs */}
          <div className="flex border-b border-zinc-100 px-4 pt-1 bg-zinc-50/50">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`border-b-2 px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'all'
                  ? 'border-zinc-900 text-zinc-900'
                  : 'border-transparent text-zinc-500 hover:text-zinc-800'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('unread')}
              className={`border-b-2 px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'unread'
                  ? 'border-zinc-900 text-zinc-900'
                  : 'border-transparent text-zinc-500 hover:text-zinc-800'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {/* Notifications List */}
          <div className="max-h-[320px] overflow-y-auto divide-y divide-zinc-100 scrollbar-thin scrollbar-thumb-zinc-200">
            {filteredNotifications.length === 0 ? (
              <div className="py-10 text-center text-zinc-500 text-xs">
                No {activeTab === 'unread' ? 'unread ' : ''}notifications at this time.
              </div>
            ) : (
              filteredNotifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`p-3.5 transition-colors hover:bg-zinc-50 flex items-start gap-3 ${
                    !notif.read ? 'bg-zinc-50/80' : ''
                  }`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
                      notif.tone === 'amber'
                        ? 'border-amber-200 bg-amber-50 text-amber-800'
                        : notif.tone === 'emerald'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : notif.tone === 'blue'
                        ? 'border-blue-200 bg-blue-50 text-blue-800'
                        : 'border-zinc-200 bg-zinc-100 text-zinc-700'
                    }`}
                  >
                    {getCategoryIcon(notif.category, notif.tone)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <p className="font-semibold text-xs text-zinc-900 truncate">{notif.title}</p>
                      <span className="text-[10px] text-zinc-400 shrink-0">{notif.timestamp}</span>
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-0.5 line-clamp-2 leading-relaxed">
                      {notif.description}
                    </p>
                    <div className="mt-2 flex items-center gap-3">
                      <Link
                        href={notif.href}
                        onClick={() => {
                          markAsRead(notif.id);
                          setIsOpen(false);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-900 hover:underline"
                      >
                        Take action
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                      {!notif.read && (
                        <button
                          type="button"
                          onClick={() => markAsRead(notif.id)}
                          className="text-[10px] text-zinc-400 hover:text-zinc-700 cursor-pointer"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  </div>

                  {!notif.read && (
                    <span className="h-2 w-2 rounded-full bg-zinc-900 shrink-0 mt-1" />
                  )}
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-zinc-100 bg-zinc-50/75 p-2 text-center">
            <Link
              href="/orders"
              onClick={() => setIsOpen(false)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-700 hover:text-zinc-900"
            >
              <span>View marketplace orders</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default NotificationDropdown;
