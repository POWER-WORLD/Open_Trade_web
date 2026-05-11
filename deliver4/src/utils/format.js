export function formatCurrency(value, currency = 'USD') {
  const number = Number(value || 0);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(number);
}

export function formatDate(value) {
  if (!value) return '-';
  const date = new Date(value);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatAddress(address) {
  if (!address) return '-';
  const parts = [
    address.addressLine || address.address_line,
    address.city,
    address.state,
    address.country,
    address.pincode,
  ].filter(Boolean);
  return parts.join(', ');
}
