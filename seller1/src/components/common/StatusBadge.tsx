import React from 'react';
import { cn } from '@/lib/utils';
import { BADGE_VARIANTS, type BadgeVariant } from '@/components/ui/badge';

export type StatusVariant =
  | 'active'
  | 'completed'
  | 'paid'
  | 'delivered'
  | 'published'
  | 'confirmed'
  | 'approved'
  | 'resolved'
  | 'open'
  | 'pending'
  | 'processing'
  | 'packed'
  | 'pickup_requested'
  | 'shipped'
  | 'in_transit'
  | 'out_for_delivery'
  | 'executor_assigned'
  | 'in_progress'
  | 'paused'
  | 'cancelled'
  | 'failed'
  | 'rejected'
  | 'out_of_stock'
  | 'suspended'
  | 'blocked'
  | 'flagged'
  | 'returned'
  | 'refunded'
  | 'hidden'
  | 'draft'
  | 'inactive'
  | 'closed'
  | 'expired'
  | 'low_stock'
  | 'vip'
  | 'new';

const STATUS_BADGE_MAP: Record<StatusVariant, BadgeVariant> = {
  active: 'success',
  completed: 'success',
  paid: 'success',
  delivered: 'success',
  published: 'success',
  confirmed: 'success',
  approved: 'success',
  resolved: 'success',

  open: 'info',
  processing: 'info',
  packed: 'info',
  pickup_requested: 'info',
  shipped: 'info',
  in_transit: 'info',
  out_for_delivery: 'info',
  executor_assigned: 'info',
  in_progress: 'info',
  new: 'info',

  pending: 'warning',
  paused: 'warning',
  low_stock: 'warning',

  cancelled: 'error',
  failed: 'error',
  rejected: 'error',
  out_of_stock: 'error',
  suspended: 'error',
  blocked: 'error',
  flagged: 'error',
  expired: 'error',

  returned: 'purple',
  refunded: 'purple',
  vip: 'purple',

  hidden: 'neutral',
  draft: 'neutral',
  inactive: 'neutral',
  closed: 'neutral',
};

export interface StatusBadgeProps {
  status?: string;
  label?: string;
  size?: 'sm' | 'md';
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  label,
  size = 'md',
  className,
}) => {
  const normalizedStatus = (status || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_') as StatusVariant;

  const badgeVariant = STATUS_BADGE_MAP[normalizedStatus] || 'neutral';
  const displayLabel = label || (status ? status.replace(/_/g, ' ') : 'Unknown');

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border font-medium capitalize',
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs',
        BADGE_VARIANTS[badgeVariant],
        className
      )}
    >
      {displayLabel}
    </span>
  );
};

export default StatusBadge;
