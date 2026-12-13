export function formatDateTime(value: string | Date | undefined | null): string {
  if (!value) return '—';
  const date = typeof value === 'string' ? new Date(value) : value;
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
}

export function formatCurrency(amount: number, currency = 'INR'): string {
  const numericAmount = Number(amount);
  const safeAmount = Number.isFinite(numericAmount) ? numericAmount : 0;
  const resolvedCurrency = (currency || 'INR').toUpperCase();
  const locale = resolvedCurrency === 'INR' ? 'en-IN' : 'en-US';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: resolvedCurrency,
      maximumFractionDigits: 2,
    }).format(safeAmount);
  } catch {
    return `${resolvedCurrency} ${safeAmount.toFixed(2)}`;
  }
}

export function capitalize(value: string | undefined | null): string {
  if (!value) return '';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function truncateText(text: string | undefined | null, length = 60): string {
  if (!text) return '';
  if (text.length <= length) return text;
  return text.slice(0, length) + '...';
}

export function formatAddressText(value: unknown): string {
  if (!value) return '';
  if (typeof value === 'string') return value.trim();
  if (typeof value !== 'object') return String(value);

  const record = value as Record<string, unknown>;
  const parts = [
    record.address,
    record.street,
    record.line1,
    record.line2,
    record.city,
    record.state,
    record.postal_code ?? record.pincode,
  ]
    .filter((part): part is string => typeof part === 'string' && part.trim().length > 0)
    .map((part) => part.trim());

  const label = typeof record.label === 'string' ? record.label.trim() : '';
  if (parts.length > 0) {
    const joined = parts.join(', ');
    return label && !joined.toLowerCase().startsWith(label.toLowerCase()) ? `${label}: ${joined}` : joined;
  }

  return label;
}
