export type CanonicalOrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'packed'
  | 'pickup_requested'
  | 'shipped'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'returned'
  | 'refunded';

export type CanonicalActorType = 'buyer' | 'seller' | 'delivery' | 'system' | 'admin';

export const ORDER_LIFECYCLE_FLOW: CanonicalOrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'packed',
  'pickup_requested',
  'shipped',
  'in_transit',
  'out_for_delivery',
  'delivered',
];

export const VALID_STATUS_TRANSITIONS: Record<CanonicalOrderStatus, CanonicalOrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['packed', 'cancelled'],
  packed: ['pickup_requested', 'shipped', 'cancelled'],
  pickup_requested: ['shipped', 'cancelled'],
  shipped: ['in_transit', 'out_for_delivery', 'delivered'],
  in_transit: ['out_for_delivery', 'delivered'],
  out_for_delivery: ['delivered'],
  delivered: ['returned'],
  returned: ['refunded'],
  cancelled: [],
  refunded: [],
};

const STATUS_ALIASES: Record<string, CanonicalOrderStatus> = {
  order_placed: 'pending',
  placed: 'pending',
  open: 'pending',
  seller_confirmed: 'confirmed',
  in_processing: 'processing',
  ready_for_shipment: 'pickup_requested',
  waiting_pickup: 'pickup_requested',
  dispatched: 'shipped',
  picked_up: 'shipped',
  in_transit: 'in_transit',
  near_destination: 'out_for_delivery',
  reached_location: 'out_for_delivery',
  arrived: 'out_for_delivery',
  out_for_delivery: 'out_for_delivery',
  completed: 'delivered',
  successful: 'delivered',
  canceled: 'cancelled',
  return_requested: 'returned',
};

export function normalizeOrderStatus(status: unknown): CanonicalOrderStatus {
  if (!status) return 'pending';
  const clean = String(status).trim().toLowerCase().replace(/[\s-]+/g, '_');
  const alias = STATUS_ALIASES[clean];
  if (alias) {
    return alias;
  }
  if (ORDER_LIFECYCLE_FLOW.includes(clean as CanonicalOrderStatus)) {
    return clean as CanonicalOrderStatus;
  }
  if (['cancelled', 'returned', 'refunded'].includes(clean)) {
    return clean as CanonicalOrderStatus;
  }
  return 'pending';
}

export function isValidStatusTransition(
  rawCurrentStatus: unknown,
  rawTargetStatus: unknown,
  actorType: CanonicalActorType = 'system',
): boolean {
  const result = validateStatusTransition(rawCurrentStatus, rawTargetStatus, actorType);
  return result.valid;
}

export function getTrackingTimeline(currentStatus: unknown): Array<{
  status: CanonicalOrderStatus;
  label: string;
  description: string;
  completed: boolean;
  current: boolean;
}> {
  const current = normalizeOrderStatus(currentStatus);
  const currentIndex = ORDER_LIFECYCLE_FLOW.indexOf(current);

  const STEP_METADATA: Record<CanonicalOrderStatus, { label: string; description: string }> = {
    pending: { label: 'Order Placed', description: 'Order submitted by customer' },
    confirmed: { label: 'Order Confirmed', description: 'Order accepted by seller' },
    processing: { label: 'Processing', description: 'Warehouse picking & packaging' },
    packed: { label: 'Packed', description: 'Package boxed and labeled' },
    pickup_requested: { label: 'Ready for Shipment', description: 'Carrier pickup scheduled' },
    shipped: { label: 'Dispatched', description: 'Handed over to carrier partner' },
    in_transit: { label: 'In Transit', description: 'Package en route to local hub' },
    out_for_delivery: { label: 'Out for Delivery', description: 'Courier delivering to doorstep' },
    delivered: { label: 'Delivered', description: 'Package delivered successfully' },
    cancelled: { label: 'Cancelled', description: 'Order was cancelled' },
    returned: { label: 'Returned', description: 'Item returned to merchant' },
    refunded: { label: 'Refunded', description: 'Payment refunded' },
  };

  return ORDER_LIFECYCLE_FLOW.map((status, index) => {
    const meta = STEP_METADATA[status];
    const isCompleted = currentIndex >= 0 && index <= currentIndex;
    const isCurrent = status === current;

    return {
      status,
      label: meta.label,
      description: meta.description,
      completed: isCompleted,
      current: isCurrent,
    };
  });
}

export function validateStatusTransition(
  rawCurrentStatus: unknown,
  rawTargetStatus: unknown,
  actorType: CanonicalActorType = 'system',
): {
  valid: boolean;
  normalizedCurrent: CanonicalOrderStatus;
  normalizedTarget: CanonicalOrderStatus;
  errorMessage?: string;
} {
  const normalizedCurrent = normalizeOrderStatus(rawCurrentStatus);
  const normalizedTarget = normalizeOrderStatus(rawTargetStatus);

  // Idempotent transition to the same status is always valid (no-op)
  if (normalizedCurrent === normalizedTarget) {
    return { valid: true, normalizedCurrent, normalizedTarget };
  }

  // Check state machine transitions (delivery partners can advance assigned orders directly through fulfillment)
  const isDeliveryForwardStep =
    actorType === 'delivery' &&
    ['pending', 'confirmed', 'processing', 'packed', 'pickup_requested', 'shipped', 'in_transit', 'out_for_delivery'].includes(
      normalizedCurrent,
    ) &&
    ['shipped', 'in_transit', 'out_for_delivery', 'delivered'].includes(normalizedTarget);

  const allowed = VALID_STATUS_TRANSITIONS[normalizedCurrent] || [];
  if (!isDeliveryForwardStep && !allowed.includes(normalizedTarget)) {
    return {
      valid: false,
      normalizedCurrent,
      normalizedTarget,
      errorMessage: `Invalid order status transition from "${normalizedCurrent.toUpperCase()}" to "${normalizedTarget.toUpperCase()}". Allowed next states: ${allowed.map((s) => s.toUpperCase()).join(', ') || 'None (Terminal state)'}.`,
    };
  }

  // Actor-specific constraints
  if (actorType === 'buyer') {
    if (normalizedTarget !== 'cancelled') {
      return {
        valid: false,
        normalizedCurrent,
        normalizedTarget,
        errorMessage: 'Buyers are only authorized to cancel orders before warehouse dispatch.',
      };
    }
    if (!['pending', 'confirmed'].includes(normalizedCurrent)) {
      return {
        valid: false,
        normalizedCurrent,
        normalizedTarget,
        errorMessage: `Order cannot be cancelled in "${normalizedCurrent.toUpperCase()}" status because fulfillment has already commenced.`,
      };
    }
  }

  return { valid: true, normalizedCurrent, normalizedTarget };
}

export function getAvailableSellerActions(currentStatus: unknown): Array<{
  status: CanonicalOrderStatus;
  label: string;
  tone: 'neutral' | 'blue' | 'emerald' | 'amber' | 'rose' | 'violet';
}> {
  const current = normalizeOrderStatus(currentStatus);

  switch (current) {
    case 'pending':
      return [
        { status: 'confirmed', label: 'Confirm Order', tone: 'blue' },
        { status: 'cancelled', label: 'Cancel Order', tone: 'rose' },
      ];
    case 'confirmed':
      return [
        { status: 'processing', label: 'Start Processing', tone: 'blue' },
        { status: 'cancelled', label: 'Cancel Order', tone: 'rose' },
      ];
    case 'processing':
      return [
        { status: 'packed', label: 'Mark as Packed', tone: 'violet' },
        { status: 'cancelled', label: 'Cancel Order', tone: 'rose' },
      ];
    case 'packed':
      return [
        { status: 'pickup_requested', label: 'Request Carrier Pickup', tone: 'blue' },
        { status: 'shipped', label: 'Mark as Shipped', tone: 'emerald' },
        { status: 'cancelled', label: 'Cancel Order', tone: 'rose' },
      ];
    case 'pickup_requested':
      return [
        { status: 'shipped', label: 'Confirm Carrier Handover (Shipped)', tone: 'emerald' },
        { status: 'cancelled', label: 'Cancel Order', tone: 'rose' },
      ];
    case 'shipped':
      return [
        { status: 'in_transit', label: 'Mark In Transit', tone: 'blue' },
        { status: 'out_for_delivery', label: 'Mark Out for Delivery', tone: 'blue' },
        { status: 'delivered', label: 'Mark as Delivered', tone: 'emerald' },
      ];
    case 'in_transit':
      return [
        { status: 'out_for_delivery', label: 'Mark Out for Delivery', tone: 'blue' },
        { status: 'delivered', label: 'Mark as Delivered', tone: 'emerald' },
      ];
    case 'out_for_delivery':
      return [
        { status: 'delivered', label: 'Mark as Delivered', tone: 'emerald' },
      ];
    case 'delivered':
      return [
        { status: 'returned', label: 'Accept Customer Return', tone: 'amber' },
      ];
    case 'returned':
      return [
        { status: 'refunded', label: 'Process Refund', tone: 'emerald' },
      ];
    default:
      return [];
  }
}

export function getDefaultEventMessage(status: CanonicalOrderStatus, actorType: CanonicalActorType): string {
  switch (status) {
    case 'pending':
      return 'Order placed successfully by buyer.';
    case 'confirmed':
      return 'Order confirmed by seller.';
    case 'processing':
      return 'Order is being prepared and packed at seller facility.';
    case 'packed':
      return 'Items packed and sealed in warehouse. Shipping label generated.';
    case 'pickup_requested':
      return 'Pickup request submitted to delivery logistics partner.';
    case 'shipped':
      return 'Package handed over to carrier and dispatched from warehouse.';
    case 'in_transit':
      return 'Package in transit through logistics sorting hub.';
    case 'out_for_delivery':
      return 'Courier agent is out for delivery to buyer destination.';
    case 'delivered':
      return 'Package delivered safely to recipient.';
    case 'cancelled':
      return actorType === 'buyer'
        ? 'Order cancelled by buyer.'
        : 'Order cancelled by seller.';
    case 'returned':
      return 'Return received and verified at merchant facility.';
    case 'refunded':
      return 'Refund processed and settled.';
    default:
      return `Order status updated to ${status}.`;
  }
}
