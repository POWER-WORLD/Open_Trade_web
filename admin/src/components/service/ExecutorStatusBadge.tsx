'use client';

interface ExecutorStatusBadgeProps {
  status: string;
  className?: string;
  online?: boolean;
}


export function ExecutorStatusBadge({ status, className = '', online = false }: ExecutorStatusBadgeProps) {
  const map: Record<string, { text: string; className: string }> = {
    active: { text: 'Active', className: 'bg-zinc-900 text-white border border-zinc-900 font-medium' },
    on_service: { text: 'On Service', className: 'bg-zinc-100 text-zinc-900 border border-zinc-300 font-semibold' },
    pending: { text: 'Pending', className: 'bg-zinc-100 text-zinc-700 border border-zinc-200 font-medium' },
    suspended: { text: 'Suspended', className: 'bg-zinc-50 text-zinc-600 border border-zinc-300 font-normal' },
    blocked: { text: 'Blocked', className: 'bg-zinc-50 text-zinc-500 border border-zinc-200 line-through' },
    offline: { text: 'Offline', className: 'bg-zinc-50 text-zinc-400 border border-zinc-200' },
  };

  const normalized = String(status || '').toLowerCase();
  const item = map[normalized] || { text: status ? status.replace(/_/g, ' ') : 'Unknown', className: 'bg-zinc-100 text-zinc-800 border border-zinc-200' };

  return (
    <span className={`inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full text-xs ${item.className} ${className}`} role="status" aria-label={`Status: ${item.text}`}>
      <span className={`h-2 w-2 rounded-full ${online ? 'bg-zinc-900 ring-1 ring-zinc-400' : 'bg-transparent'}`} aria-hidden />
      <span className="capitalize">{item.text}</span>
    </span>
  );
}
