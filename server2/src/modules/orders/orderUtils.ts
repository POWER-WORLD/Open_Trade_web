import crypto from 'node:crypto';

/**
 * Generates a professional, human-readable, stable Order ID / Number.
 * Format: OT-YYYY-XXXXXXXX (e.g., OT-2026-A1B2C3D4)
 */
export function generateOrderNumber(date: Date = new Date()): string {
  const year = date.getFullYear();
  const randomBytes = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `OT-${year}-${randomBytes}`;
}

/**
 * Returns a standardized public order number for an order record.
 * Falls back to deriving a stable OT-YYYY-XXXXXXXX if order_number is not set.
 */
export function getPublicOrderNumber(
  orderOrNumber?: any,
  orderIdParam?: string,
  createdAtParam?: Date | string
): string {
  if (typeof orderOrNumber === 'string' && orderOrNumber.trim()) {
    return orderOrNumber.trim();
  }

  if (orderOrNumber && typeof orderOrNumber === 'object') {
    const directNumber = orderOrNumber.order_number ?? orderOrNumber.orderNumber;
    if (directNumber && String(directNumber).trim()) {
      return String(directNumber).trim();
    }
    const id = orderOrNumber.order_id ?? orderOrNumber.orderId ?? orderIdParam;
    const createdAt = orderOrNumber.order_created_at ?? orderOrNumber.created_at ?? orderOrNumber.createdAt ?? createdAtParam;
    const date = createdAt ? new Date(createdAt) : new Date();
    const year = Number.isNaN(date.getFullYear()) ? new Date().getFullYear() : date.getFullYear();
    const cleanId = String(id || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase();
    return `OT-${year}-${cleanId || '00000000'}`;
  }

  if (orderIdParam) {
    const date = createdAtParam ? new Date(createdAtParam) : new Date();
    const year = Number.isNaN(date.getFullYear()) ? new Date().getFullYear() : date.getFullYear();
    const cleanId = String(orderIdParam).replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase();
    return `OT-${year}-${cleanId || '00000000'}`;
  }

  return 'OT-UNKNOWN';
}

/**
 * Generates an event ID for timeline audit entries.
 */
export function generateEventId(): string {
  const timestamp = Date.now();
  const randomSuffix = crypto.randomBytes(4).toString('hex');
  return `evt_${timestamp}_${randomSuffix}`;
}
