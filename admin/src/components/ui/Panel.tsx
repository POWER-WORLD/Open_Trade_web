'use client';

import type { ReactNode } from 'react';
import { ADMIN_PANEL_CLASS } from '@/lib/adminTheme';

interface PanelProps {
  children: ReactNode;
  className?: string;
}

export function Panel({ children, className = '' }: PanelProps) {
  return <div className={`${ADMIN_PANEL_CLASS} ${className}`}>{children}</div>;
}
