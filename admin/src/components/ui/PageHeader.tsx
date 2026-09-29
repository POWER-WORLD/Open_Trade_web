'use client';

import type { ReactNode } from 'react';
import { Breadcrumbs, type BreadcrumbItem } from './Breadcrumbs';
import { ADMIN_LABEL_CLASS, ADMIN_SUBTITLE_CLASS, ADMIN_TITLE_CLASS } from '@/lib/adminTheme';

export interface PageHeaderProps {
  title: string | ReactNode;
  subtitle?: string;
  eyebrow?: string;
  icon?: ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  badge?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  icon,
  breadcrumbs,
  badge,
  actions,
  className = '',
}: PageHeaderProps) {
  return (
    <div className={`space-y-3 ${className}`}>
      {breadcrumbs && breadcrumbs.length > 0 && (
        <Breadcrumbs items={breadcrumbs} />
      )}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1.5 min-w-0">
          {eyebrow ? <p className={ADMIN_LABEL_CLASS}>{eyebrow}</p> : null}
          <div className="flex items-center gap-2.5 flex-wrap">
            {icon ? <span className="text-zinc-900">{icon}</span> : null}
            {typeof title === 'string' ? (
              <h1 className={ADMIN_TITLE_CLASS}>{title}</h1>
            ) : (
              title
            )}
            {badge ? <div className="inline-flex items-center">{badge}</div> : null}
          </div>
          {subtitle ? <p className={ADMIN_SUBTITLE_CLASS}>{subtitle}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div> : null}
      </div>
    </div>
  );
}

export default PageHeader;
