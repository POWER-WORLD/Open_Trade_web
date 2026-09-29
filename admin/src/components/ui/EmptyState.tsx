'use client';

import React from 'react';
import Link from 'next/link';
import { PackageOpen } from 'lucide-react';

export interface EmptyStateActionConfig {
  label: string;
  href?: string;
  onClick?: () => void;
}

export interface EmptyStateProps {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: React.ReactNode | EmptyStateActionConfig;
  className?: string;
}

export function EmptyState({
  icon: Icon = PackageOpen,
  title,
  description,
  action,
  className = '',
}: EmptyStateProps) {
  const renderAction = () => {
    if (!action) return null;
    if (React.isValidElement(action)) {
      return action;
    }
    if (typeof action === 'object' && 'label' in action) {
      const config = action as EmptyStateActionConfig;
      if (config.href) {
        return (
          <Link
            href={config.href}
            className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-black transition-colors"
          >
            {config.label}
          </Link>
        );
      }
      return (
        <button
          type="button"
          onClick={config.onClick}
          className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-black transition-colors cursor-pointer"
        >
          {config.label}
        </button>
      );
    }
    return null;
  };

  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-200 bg-white/60 p-8 sm:p-12 text-center ${className}`}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-600 mb-3 shadow-2xs">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-zinc-900">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-xs sm:text-sm text-zinc-500 leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{renderAction()}</div>}
    </div>
  );
}

export default EmptyState;
