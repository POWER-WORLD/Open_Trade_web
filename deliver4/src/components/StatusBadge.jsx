const toneMap = {
  pending: 'badge badge-pending',
  out_for_delivery: 'badge badge-info',
  delivered: 'badge badge-success',
  in_progress: 'badge badge-info',
  completed: 'badge badge-success',
};

export default function StatusBadge({ status }) {
  const key = String(status || '').toLowerCase();
  const className = toneMap[key] || 'badge badge-neutral';
  return <span className={className}>{key.replace(/_/g, ' ') || 'unknown'}</span>;
}
