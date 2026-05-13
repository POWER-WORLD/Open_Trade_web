'use client';

interface ExecutorStatusBadgeProps {
  status: string;
  className?: string;
  online?: boolean;
}

const styles: Record<string, string> = {
  active: 'bg-green-500/20 text-green-300 border-green-500/30',
  suspended: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  blocked: 'bg-red-500/20 text-red-300 border-red-500/30',
  unavailable: 'bg-gray-500/20 text-gray-300 border-gray-500/30',
  offline: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
  on_service: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  pending: 'bg-yellow-600/20 text-yellow-300 border-yellow-600/30',
};

export function ExecutorStatusBadge({ status, className = '', online = false }: ExecutorStatusBadgeProps) {
  const map: Record<string, { text: string; className: string }> = {
    active: { text: 'Active', className: 'bg-green-600 text-white' },
    pending: { text: 'Pending', className: 'bg-yellow-500 text-black' },
    suspended: { text: 'Suspended', className: 'bg-red-600 text-white' },
  };

  const item = map[status] || { text: status, className: 'bg-slate-700 text-white' };

  return (
    <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm ${item.className}`} role="status" aria-label={`Status: ${item.text}`}>
      <span className={`h-2 w-2 rounded-full ${online ? 'bg-emerald-300 ring-1 ring-emerald-400' : 'bg-transparent'}`} aria-hidden />
      <span>{item.text}</span>
    </span>
  );
}
