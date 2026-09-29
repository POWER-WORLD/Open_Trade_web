import React from 'react';
import { Link } from 'react-router-dom';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  description?: string;
  breadcrumbs?: BreadcrumbItem[];
  badgeText?: string;
  badgeIcon?: React.ReactNode;
  actions?: React.ReactNode;
  variant?: 'gradient' | 'simple';
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  description,
  breadcrumbs,
  badgeText,
  badgeIcon,
  actions,
  variant = 'gradient',
  className = '',
}) => {
  const renderBreadcrumbs = () => {
    if (!breadcrumbs || breadcrumbs.length === 0) return null;
    return (
      <nav aria-label="Breadcrumb" className="mb-2">
        <ol className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500">
          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <li key={idx} className="flex items-center gap-1.5" aria-current={isLast ? 'page' : undefined}>
                {idx > 0 && <span className="text-slate-400" aria-hidden="true">/</span>}
                {crumb.href ? (
                  <Link to={crumb.href} className="hover:text-blue-600 transition-colors">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="text-slate-700">{crumb.label}</span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    );
  };

  const displaySubtitle = subtitle || description;

  // 1. Simple layout variant
  if (variant === 'simple') {
    return (
      <div className={`flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-100 pb-5 ${className}`}>
        <div className="space-y-1">
          {renderBreadcrumbs()}
          {badgeText && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
              {badgeIcon}
              {badgeText}
            </div>
          )}
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
          {displaySubtitle && (
            <p className="text-sm text-slate-500">{displaySubtitle}</p>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2">
            {actions}
          </div>
        )}
      </div>
    );
  }

  // 2. Default 'gradient' card layout variant
  return (
    <div className={`relative overflow-hidden rounded-3xl border border-blue-200/50 bg-gradient-to-br from-white via-blue-50 to-blue-600 px-6 py-8 shadow-[0_24px_80px_rgba(59,130,246,0.15)] sm:px-8 ${className}`}>
      <div className="absolute -right-24 -top-24 h-56 w-56 rounded-full bg-blue-400/10 blur-3xl" />
      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-3">
          {renderBreadcrumbs()}
          {badgeText && (
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/30 bg-blue-50/40 px-3 py-1 text-xs font-medium text-blue-700/80 backdrop-blur">
              {badgeIcon}
              {badgeText}
            </div>
          )}
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">{title}</h1>
          {displaySubtitle && (
            <p className="max-w-2xl text-sm leading-6 text-slate-700 sm:text-base">
              {displaySubtitle}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
};

export default PageHeader;
