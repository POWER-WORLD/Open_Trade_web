import React, { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useSidebarModules } from '@/hooks/useSidebarModules';
import { resolveSidebarBreadcrumbs } from '@/lib/sidebarBreadcrumbs';
import { cn } from '@/lib/utils';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  description?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: React.ReactNode;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  refreshLabel?: string;
  variant?: 'gradient' | 'simple';
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  description,
  breadcrumbs,
  actions,
  onRefresh,
  isRefreshing = false,
  refreshLabel = 'Refresh',
  variant = 'gradient',
  className = '',
}) => {
  const { pathname } = useLocation();
  const { currentUser } = useAuth();
  const sidebarSections = useSidebarModules(currentUser);

  const validBreadcrumbs = useMemo(() => {
    const resolved =
      breadcrumbs && breadcrumbs.length > 0
        ? breadcrumbs
        : resolveSidebarBreadcrumbs(pathname, sidebarSections);

    const items =
      resolved.length > 0
        ? resolved
        : [{ label: 'Dashboard', href: '/seller/dashboard' }, { label: title }];

    return items.filter((crumb) => crumb.label.trim().length > 0);
  }, [breadcrumbs, pathname, sidebarSections, title]);

  const renderBreadcrumbs = () => {
    if (validBreadcrumbs.length === 0) return null;
    return (
      <nav aria-label="Breadcrumb" className="mb-2">
        <ol className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted-foreground">
          {validBreadcrumbs.map((crumb, idx) => {
            const isLast = idx === validBreadcrumbs.length - 1;
            return (
              <li
                key={`${crumb.label}-${idx}`}
                className="inline-flex items-center gap-1.5"
              >
                {idx > 0 && (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" aria-hidden="true" />
                )}
                {crumb.href && !isLast ? (
                  <Link
                    to={crumb.href}
                    className="rounded-sm transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span
                    aria-current={isLast ? 'page' : undefined}
                    className={cn(isLast ? 'font-semibold text-foreground' : 'text-muted-foreground')}
                  >
                    {crumb.label}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    );
  };

  const renderActionGroup = () => {
    if (!onRefresh && !actions) return null;
    return (
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {onRefresh && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-busy={isRefreshing}
            className="gap-2 rounded-xl bg-card/90"
          >
            <RefreshCw
              className={cn('h-4 w-4', isRefreshing && 'animate-spin')}
              aria-hidden="true"
            />
            <span>{refreshLabel}</span>
          </Button>
        )}
        {actions}
      </div>
    );
  };

  const displaySubtitle = subtitle || description;

  if (variant === 'simple') {
    return (
      <div
        className={cn(
          'flex flex-col gap-4 border-b border-border pb-5 md:flex-row md:items-center md:justify-between',
          className
        )}
      >
        <div className="space-y-1">
          {renderBreadcrumbs()}
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{title}</h1>
          {displaySubtitle && (
            <p className="text-sm text-muted-foreground">{displaySubtitle}</p>
          )}
        </div>
        {renderActionGroup()}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-card via-blue-50/70 to-blue-100/90 px-6 py-7 shadow-sm sm:px-8',
        className
      )}
    >
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-primary/10 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-2.5">
          {renderBreadcrumbs()}
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
            {title}
          </h1>
          {displaySubtitle && (
            <p className="max-w-2xl text-sm leading-6 text-foreground/80 sm:text-base">
              {displaySubtitle}
            </p>
          )}
        </div>
        {renderActionGroup()}
      </div>
    </div>
  );
};

export default PageHeader;
