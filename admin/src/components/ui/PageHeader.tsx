'use client';

import type { ReactNode } from 'react';
import { ADMIN_LABEL_CLASS, ADMIN_SUBTITLE_CLASS, ADMIN_TITLE_CLASS } from '@/lib/adminTheme';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({ title, subtitle, eyebrow, actions, className = '' }: PageHeaderProps) {
  return (
    <div className={`flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between ${className}`}>
      <div className="space-y-2">
        {eyebrow ? <p className={ADMIN_LABEL_CLASS}>{eyebrow}</p> : null}
        <h1 className={ADMIN_TITLE_CLASS}>{title}</h1>
        {subtitle ? <p className={ADMIN_SUBTITLE_CLASS}>{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
