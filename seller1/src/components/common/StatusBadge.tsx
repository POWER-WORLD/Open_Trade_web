import React from 'react';
import { cn } from '@/lib/utils';

type StatusVariant =
  | 'active' | 'completed' | 'paid' | 'delivered' | 'published'
  | 'pending' | 'processing' | 'shipped'
  | 'cancelled' | 'failed' | 'rejected' | 'out_of_stock'
  | 'draft' | 'inactive'
  | 'low_stock' | 'refunded' | 'vip' | 'new';

const variants: Record<StatusVariant, string> = {
  active: 'bg-green-100 text-green-800 border-green-200',
  completed: 'bg-green-100 text-green-800 border-green-200',
  paid: 'bg-green-100 text-green-800 border-green-200',
  delivered: 'bg-green-100 text-green-800 border-green-200',
  published: 'bg-green-100 text-green-800 border-green-200',

  pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  processing: 'bg-blue-100 text-blue-800 border-blue-200',
  shipped: 'bg-indigo-100 text-indigo-800 border-indigo-200',

  cancelled: 'bg-red-100 text-red-800 border-red-200',
  failed: 'bg-red-100 text-red-800 border-red-200',
  rejected: 'bg-red-100 text-red-800 border-red-200',
  out_of_stock: 'bg-red-100 text-red-800 border-red-200',

  draft: 'bg-gray-100 text-gray-800 border-gray-200',
  inactive: 'bg-gray-100 text-gray-800 border-gray-200',

  low_stock: 'bg-orange-100 text-orange-800 border-orange-200',
  refunded: 'bg-purple-100 text-purple-800 border-purple-200',
  vip: 'bg-purple-100 text-purple-800 border-purple-200',
  new: 'bg-blue-50 text-blue-600 border-blue-100',
};

interface StatusBadgeProps {
  status?: string;
  className?: string;
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className }) => {
  const normalizedStatus = status?.toLowerCase().replace(' ', '_') as StatusVariant;
  const variantClass = variants[normalizedStatus] || 'bg-gray-100 text-gray-800 border-gray-200';

  return (
    <span className={cn(
      "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize",
      variantClass,
      className
    )}>
      {status?.replace(/_/g, ' ')}
    </span>
  );
};

export default StatusBadge;
