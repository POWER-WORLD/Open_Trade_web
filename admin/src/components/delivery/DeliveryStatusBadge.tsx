/**
 * Delivery Status Badge Component
 * Reusable status badge for delivery operations
 */

'use client';

interface DeliveryStatusBadgeProps {
  status: string;
  className?: string;
  online?: boolean;
}

const statusStyles: Record<string, { bg: string; text: string; border: string }> = {
  // Applications
  pending: { bg: 'bg-zinc-100', text: 'text-zinc-700 font-medium', border: 'border-zinc-200' },
  under_review: { bg: 'bg-zinc-100', text: 'text-zinc-900 font-semibold', border: 'border-zinc-300' },
  approved: { bg: 'bg-zinc-900', text: 'text-white font-medium', border: 'border-zinc-900' },
  rejected: { bg: 'bg-zinc-50', text: 'text-zinc-500 line-through', border: 'border-zinc-200' },
  resubmission_required: { bg: 'bg-zinc-100', text: 'text-zinc-800 font-medium', border: 'border-zinc-300' },
  
  // Agent status
  active: { bg: 'bg-zinc-900', text: 'text-white font-medium', border: 'border-zinc-900' },
  offline: { bg: 'bg-zinc-50', text: 'text-zinc-500', border: 'border-zinc-200' },
  on_delivery: { bg: 'bg-zinc-100', text: 'text-zinc-900 font-semibold', border: 'border-zinc-300' },
  suspended: { bg: 'bg-zinc-50', text: 'text-zinc-600 font-medium', border: 'border-zinc-300' },
  blocked: { bg: 'bg-zinc-50', text: 'text-zinc-500 line-through', border: 'border-zinc-200' },
  unavailable: { bg: 'bg-zinc-50', text: 'text-zinc-400', border: 'border-zinc-200' },
  inactive: { bg: 'bg-zinc-50', text: 'text-zinc-400', border: 'border-zinc-200' },
  
  // Delivery status
  assigned: { bg: 'bg-zinc-100', text: 'text-zinc-800 font-medium', border: 'border-zinc-200' },
  accepted: { bg: 'bg-zinc-100', text: 'text-zinc-900 font-semibold', border: 'border-zinc-300' },
  picked_up: { bg: 'bg-zinc-100', text: 'text-zinc-900 font-semibold', border: 'border-zinc-300' },
  in_progress: { bg: 'bg-zinc-100', text: 'text-zinc-900 font-semibold', border: 'border-zinc-300' },
  in_transit: { bg: 'bg-zinc-100', text: 'text-zinc-900 font-medium', border: 'border-zinc-300' },
  near_destination: { bg: 'bg-zinc-100', text: 'text-zinc-900 font-medium', border: 'border-zinc-300' },
  delayed: { bg: 'bg-zinc-50', text: 'text-zinc-600 font-medium', border: 'border-zinc-300' },
  delivered: { bg: 'bg-zinc-900', text: 'text-white font-medium', border: 'border-zinc-900' },
  failed: { bg: 'bg-zinc-50', text: 'text-zinc-500 line-through', border: 'border-zinc-200' },
  cancelled: { bg: 'bg-zinc-50', text: 'text-zinc-500 line-through', border: 'border-zinc-200' },
  completed: { bg: 'bg-zinc-900', text: 'text-white font-medium', border: 'border-zinc-900' },
  accepted_for_delivery: { bg: 'bg-zinc-100', text: 'text-zinc-900 font-semibold', border: 'border-zinc-300' },
  settled: { bg: 'bg-zinc-900', text: 'text-white font-medium', border: 'border-zinc-900' },
  verified: { bg: 'bg-zinc-900', text: 'text-white font-medium', border: 'border-zinc-900' },
  pending_settlement: { bg: 'bg-zinc-100', text: 'text-zinc-800 font-medium', border: 'border-zinc-200' },
  suspicious: { bg: 'bg-zinc-50', text: 'text-zinc-700 font-semibold underline', border: 'border-zinc-300' },
};

export function DeliveryStatusBadge({ status, className = '', online = false }: DeliveryStatusBadgeProps) {
  const style = statusStyles[status] || statusStyles.pending;

  return (
    <span role="status" aria-label={`Status: ${status.replace(/_/g, ' ')}`} className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs border ${style.bg} ${style.text} ${style.border} ${className}`}>
      <span className={`h-2 w-2 rounded-full ${online ? 'bg-zinc-900 ring-1 ring-zinc-400' : 'bg-transparent'}`} aria-hidden />
      <span>{status.replace(/_/g, ' ').toUpperCase()}</span>
    </span>
  );
}
