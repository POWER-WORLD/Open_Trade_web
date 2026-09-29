'use client';

import React from 'react';
import { Breadcrumbs, BreadcrumbItem } from './Breadcrumbs';

export interface SectionHeaderProps {
  title: string | React.ReactNode;
  subtitle?: string;
  eyebrow?: string;
  icon?: React.ComponentType<{ className?: string }> | React.ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  badge?: React.ReactNode;
  badgeTone?: 'neutral' | 'emerald' | 'amber' | 'rose' | 'blue' | string;
  actions?: React.ReactNode;
  className?: string;
}

const BADGE_TONE_STYLES: Record<string, string> = {
  neutral: 'border-zinc-200 bg-zinc-100 text-zinc-700',
  emerald: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  amber: 'border-amber-200 bg-amber-50 text-amber-800',
  rose: 'border-rose-200 bg-rose-50 text-rose-800',
  blue: 'border-blue-200 bg-blue-50 text-blue-800',
};

export function SectionHeader({
  title,
  subtitle,
  eyebrow,
  icon: Icon,
  breadcrumbs,
  badge,
  badgeTone = 'neutral',
  actions,
  className = '',
}: SectionHeaderProps) {
  const renderIcon = () => {
    if (!Icon) return null;
    if (React.isValidElement(Icon)) return Icon;
    const Component = Icon as React.ComponentType<{ className?: string }>;
    return <Component className="h-5 w-5 sm:h-6 sm:w-6 text-zinc-900 shrink-0" />;
  };

  const renderBadge = () => {
    if (!badge) return null;
    if (React.isValidElement(badge)) {
      return <div className="inline-flex items-center">{badge}</div>;
    }
    const toneStyle = BADGE_TONE_STYLES[badgeTone] || BADGE_TONE_STYLES.neutral;
    return (
      <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${toneStyle}`}>
        {badge}
      </span>
    );
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {breadcrumbs && breadcrumbs.length > 0 && (
        <Breadcrumbs items={breadcrumbs} />
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1 min-w-0">
          {eyebrow && (
            <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400">
              {eyebrow}
            </p>
          )}
          <div className="flex items-center gap-2.5 flex-wrap">
            {renderIcon()}
            {typeof title === 'string' ? (
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">
                {title}
              </h1>
            ) : (
              title
            )}
            {renderBadge()}
          </div>
          {subtitle && (
            <p className="text-xs sm:text-sm text-zinc-500 max-w-3xl leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}

export default SectionHeader;
