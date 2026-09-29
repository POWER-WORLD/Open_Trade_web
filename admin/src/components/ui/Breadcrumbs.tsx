'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight, Home } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  href?: string;
  icon?: React.ComponentType<{ className?: string }>;
}

export interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  homeHref?: string;
  showHome?: boolean;
  className?: string;
}

export function Breadcrumbs({
  items,
  homeHref = '/',
  showHome = true,
  className = '',
}: BreadcrumbsProps) {
  if (!items || items.length === 0) {
    return null;
  }

  return (
    <nav
      aria-label="Breadcrumb"
      className={`flex items-center text-xs text-zinc-500 overflow-x-auto no-scrollbar py-0.5 ${className}`}
    >
      <ol className="flex items-center gap-1.5 whitespace-nowrap">
        {showHome && (
          <li className="flex items-center gap-1.5">
            <Link
              href={homeHref}
              className="inline-flex items-center gap-1 text-zinc-400 hover:text-zinc-900 transition-colors p-0.5 rounded focus:outline-none focus-visible:ring-1 focus-visible:ring-zinc-900"
              title="Dashboard Home"
            >
              <Home className="h-3.5 w-3.5" />
              <span className="sr-only">Home</span>
            </Link>
            <ChevronRight className="h-3 w-3 text-zinc-300 shrink-0" aria-hidden="true" />
          </li>
        )}

        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          const Icon = item.icon;

          return (
            <li key={`${item.label}-${index}`} className="flex items-center gap-1.5">
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-900 transition-colors font-medium p-0.5 rounded focus:outline-none focus-visible:ring-1 focus-visible:ring-zinc-900"
                >
                  {Icon && <Icon className="h-3.5 w-3.5" />}
                  <span>{item.label}</span>
                </Link>
              ) : (
                <span
                  className={`inline-flex items-center gap-1 ${
                    isLast
                      ? 'font-semibold text-zinc-900 truncate max-w-[200px] sm:max-w-xs'
                      : 'text-zinc-500 font-medium'
                  }`}
                  aria-current={isLast ? 'page' : undefined}
                >
                  {Icon && <Icon className="h-3.5 w-3.5" />}
                  <span>{item.label}</span>
                </span>
              )}

              {!isLast && (
                <ChevronRight className="h-3 w-3 text-zinc-300 shrink-0" aria-hidden="true" />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default Breadcrumbs;
