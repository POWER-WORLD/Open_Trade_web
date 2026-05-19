'use client';

type StatusTone = { bg: string; text: string; border: string };

interface CreateStatusBadgeConfig {
  tones: Record<string, StatusTone>;
  fallbackTone: StatusTone;
  uppercase?: boolean;
  size?: 'sm' | 'md';
}

export interface StatusBadgeProps {
  status: string;
  className?: string;
  online?: boolean;
}

function humanizeStatus(status: string, uppercase: boolean) {
  const normalized = String(status || '')
    .replace(/_/g, ' ')
    .trim();

  if (!normalized) {
    return 'UNKNOWN';
  }

  if (uppercase) {
    return normalized.toUpperCase();
  }

  return normalized.replace(/\b\w/g, (character) => character.toUpperCase());
}

export function createStatusBadge({ tones, fallbackTone, uppercase = false, size = 'sm' }: CreateStatusBadgeConfig) {
  return function StatusBadge({ status, className = '', online = false }: StatusBadgeProps) {
    const tone = tones[String(status || '').toLowerCase()] || fallbackTone;
    const sizeClasses = size === 'md' ? 'px-3 py-1.5 text-sm' : 'px-3 py-1 text-xs';
    const label = humanizeStatus(status, uppercase);

    return (
      <span
        role="status"
        aria-label={`Status: ${label.toLowerCase()}`}
        className={`inline-flex items-center gap-2 rounded-full border font-semibold ${sizeClasses} ${tone.bg} ${tone.text} ${tone.border} ${className}`}
      >
        <span className={`h-2 w-2 rounded-full ${online ? 'bg-emerald-300 ring-1 ring-emerald-400' : 'bg-transparent'}`} aria-hidden />
        <span>{label}</span>
      </span>
    );
  };
}
