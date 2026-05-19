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
  pending: { bg: 'bg-yellow-500/20', text: 'text-yellow-300', border: 'border-yellow-500/30' },
  under_review: { bg: 'bg-blue-500/20', text: 'text-blue-300', border: 'border-blue-500/30' },
  approved: { bg: 'bg-green-500/20', text: 'text-green-300', border: 'border-green-500/30' },
  rejected: { bg: 'bg-red-500/20', text: 'text-red-300', border: 'border-red-500/30' },
  resubmission_required: { bg: 'bg-orange-500/20', text: 'text-orange-300', border: 'border-orange-500/30' },
  
  // Agent status
  active: { bg: 'bg-green-500/20', text: 'text-green-300', border: 'border-green-500/30' },
  offline: { bg: 'bg-slate-500/20', text: 'text-slate-300', border: 'border-slate-500/30' },
  on_delivery: { bg: 'bg-blue-500/20', text: 'text-blue-300', border: 'border-blue-500/30' },
  suspended: { bg: 'bg-yellow-500/20', text: 'text-yellow-300', border: 'border-yellow-500/30' },
  blocked: { bg: 'bg-red-500/20', text: 'text-red-300', border: 'border-red-500/30' },
  unavailable: { bg: 'bg-gray-500/20', text: 'text-gray-300', border: 'border-gray-500/30' },
  inactive: { bg: 'bg-gray-500/20', text: 'text-gray-300', border: 'border-gray-500/30' },
  
  // Delivery status
  assigned: { bg: 'bg-blue-500/20', text: 'text-blue-300', border: 'border-blue-500/30' },
  accepted: { bg: 'bg-cyan-500/20', text: 'text-cyan-300', border: 'border-cyan-500/30' },
  picked_up: { bg: 'bg-purple-500/20', text: 'text-purple-300', border: 'border-purple-500/30' },
  in_progress: { bg: 'bg-indigo-500/20', text: 'text-indigo-300', border: 'border-indigo-500/30' },
  in_transit: { bg: 'bg-orange-500/20', text: 'text-orange-300', border: 'border-orange-500/30' },
  near_destination: { bg: 'bg-amber-500/20', text: 'text-amber-300', border: 'border-amber-500/30' },
  delayed: { bg: 'bg-rose-500/20', text: 'text-rose-300', border: 'border-rose-500/30' },
  delivered: { bg: 'bg-green-500/20', text: 'text-green-300', border: 'border-green-500/30' },
  failed: { bg: 'bg-red-500/20', text: 'text-red-300', border: 'border-red-500/30' },
  cancelled: { bg: 'bg-slate-500/20', text: 'text-slate-300', border: 'border-slate-500/30' },
  completed: { bg: 'bg-green-500/20', text: 'text-green-300', border: 'border-green-500/30' },
  accepted_for_delivery: { bg: 'bg-cyan-500/20', text: 'text-cyan-300', border: 'border-cyan-500/30' },
  settled: { bg: 'bg-emerald-500/20', text: 'text-emerald-300', border: 'border-emerald-500/30' },
  verified: { bg: 'bg-emerald-500/20', text: 'text-emerald-300', border: 'border-emerald-500/30' },
  pending_settlement: { bg: 'bg-yellow-500/20', text: 'text-yellow-300', border: 'border-yellow-500/30' },
  suspicious: { bg: 'bg-rose-500/20', text: 'text-rose-300', border: 'border-rose-500/30' },
};

export function DeliveryStatusBadge({ status, className = '', online = false }: DeliveryStatusBadgeProps) {
  const style = statusStyles[status] || statusStyles.pending;

  return (
    <span role="status" aria-label={`Status: ${status.replace(/_/g, ' ')}`} className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border ${style.bg} ${style.text} ${style.border} ${className}`}>
      <span className={`h-2 w-2 rounded-full ${online ? 'bg-emerald-300 ring-1 ring-emerald-400' : 'bg-transparent'}`} aria-hidden />
      <span>{status.replace(/_/g, ' ').toUpperCase()}</span>
    </span>
  );
}
