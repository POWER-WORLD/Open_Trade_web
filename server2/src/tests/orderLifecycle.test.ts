import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ORDER_LIFECYCLE_FLOW,
  VALID_STATUS_TRANSITIONS,
  normalizeOrderStatus,
  isValidStatusTransition,
  validateStatusTransition,
  getAvailableSellerActions,
  getDefaultEventMessage,
  getTrackingTimeline,
  CanonicalOrderStatus,
} from '../modules/orders/orderStateMachine';

import {
  generateOrderNumber,
  getPublicOrderNumber,
  generateEventId,
} from '../modules/orders/orderUtils';

test('Order State Machine - Valid forward progression', () => {
  assert.equal(isValidStatusTransition('pending', 'confirmed'), true);
  assert.equal(isValidStatusTransition('confirmed', 'processing'), true);
  assert.equal(isValidStatusTransition('processing', 'packed'), true);
  assert.equal(isValidStatusTransition('packed', 'pickup_requested'), true);
  assert.equal(isValidStatusTransition('packed', 'shipped'), true);
  assert.equal(isValidStatusTransition('pickup_requested', 'shipped'), true);
  assert.equal(isValidStatusTransition('shipped', 'in_transit'), true);
  assert.equal(isValidStatusTransition('shipped', 'out_for_delivery'), true);
  assert.equal(isValidStatusTransition('shipped', 'delivered'), true);
  assert.equal(isValidStatusTransition('in_transit', 'out_for_delivery'), true);
  assert.equal(isValidStatusTransition('in_transit', 'delivered'), true);
  assert.equal(isValidStatusTransition('out_for_delivery', 'delivered'), true);
});

test('Order State Machine - Valid returns and refunds', () => {
  assert.equal(isValidStatusTransition('delivered', 'returned'), true);
  assert.equal(isValidStatusTransition('returned', 'refunded'), true);
});

test('Order State Machine - Valid cancellations before shipment', () => {
  assert.equal(isValidStatusTransition('pending', 'cancelled'), true);
  assert.equal(isValidStatusTransition('confirmed', 'cancelled'), true);
  assert.equal(isValidStatusTransition('processing', 'cancelled'), true);
  assert.equal(isValidStatusTransition('packed', 'cancelled'), true);
  assert.equal(isValidStatusTransition('pickup_requested', 'cancelled'), true);
});

test('Order State Machine - Invalid backwards and illegal transitions', () => {
  assert.equal(isValidStatusTransition('delivered', 'processing'), false);
  assert.equal(isValidStatusTransition('delivered', 'pending'), false);
  assert.equal(isValidStatusTransition('cancelled', 'shipped'), false);
  assert.equal(isValidStatusTransition('cancelled', 'confirmed'), false);
  assert.equal(isValidStatusTransition('shipped', 'pending'), false);
  assert.equal(isValidStatusTransition('shipped', 'processing'), false);
  assert.equal(isValidStatusTransition('refunded', 'delivered'), false);
  assert.equal(isValidStatusTransition('out_for_delivery', 'packed'), false);
});

test('Order State Machine - validateStatusTransition returns error message on illegal transitions', () => {
  const result1 = validateStatusTransition('delivered', 'processing');
  assert.equal(result1.valid, false);
  assert.match(result1.errorMessage || '', /Invalid order status transition from "DELIVERED" to "PROCESSING"/);

  const result2 = validateStatusTransition('cancelled', 'shipped');
  assert.equal(result2.valid, false);
  assert.match(result2.errorMessage || '', /Invalid order status transition from "CANCELLED" to "SHIPPED"/);

  // Buyer cancellation constraint: allowed in pending/confirmed, rejected in processing
  const result3 = validateStatusTransition('processing', 'cancelled', 'buyer');
  assert.equal(result3.valid, false);
  assert.match(result3.errorMessage || '', /Order cannot be cancelled in "PROCESSING" status/);
});

test('Order State Machine - getAvailableSellerActions returns valid next actions only', () => {
  const pendingActions = getAvailableSellerActions('pending').map((a) => a.status);
  assert.deepEqual(pendingActions, ['confirmed', 'cancelled']);

  const packedActions = getAvailableSellerActions('packed').map((a) => a.status);
  assert.deepEqual(packedActions, ['pickup_requested', 'shipped', 'cancelled']);

  const shippedActions = getAvailableSellerActions('shipped').map((a) => a.status);
  assert.deepEqual(shippedActions, ['in_transit', 'out_for_delivery', 'delivered']);

  const terminalActions = getAvailableSellerActions('cancelled').map((a) => a.status);
  assert.deepEqual(terminalActions, []);
});

test('Order Number Generation - format and uniqueness', () => {
  const orderNum1 = generateOrderNumber();
  const orderNum2 = generateOrderNumber();

  assert.match(orderNum1, /^OT-\d{4}-[A-Z0-9]{8}$/);
  assert.match(orderNum2, /^OT-\d{4}-[A-Z0-9]{8}$/);
  assert.notEqual(orderNum1, orderNum2);
});

test('Public Order Number resolution - fallback and preservation', () => {
  assert.equal(
    getPublicOrderNumber({ order_number: 'OT-2026-ABCDEF12', order_id: '123' }),
    'OT-2026-ABCDEF12'
  );
  assert.equal(
    getPublicOrderNumber({ order_number: 'OT-2026-ZYXWV987', order_id: '456' }),
    'OT-2026-ZYXWV987'
  );
  assert.equal(
    getPublicOrderNumber({ order_id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', order_created_at: '2026-01-01' }),
    'OT-2026-A1B2C3D4'
  );
  assert.equal(
    getPublicOrderNumber(null),
    'OT-UNKNOWN'
  );
});

test('Event ID generation - format', () => {
  const eventId = generateEventId();
  assert.match(eventId, /^evt_[a-z0-9]+_[a-z0-9]+$/);
});

test('Tracking steps progression', () => {
  const stepsPending = getTrackingTimeline('pending');
  assert.equal(stepsPending.length, 9);
  assert.equal(stepsPending[0]?.status, 'pending');
  assert.equal(stepsPending[0]?.current, true);
  assert.equal(stepsPending[0]?.completed, true);
  assert.equal(stepsPending[1]?.completed, false);

  const stepsPacked = getTrackingTimeline('packed');
  const packedStep = stepsPacked.find((s) => s.status === 'packed');
  const pendingStep = stepsPacked.find((s) => s.status === 'pending');
  const shippedStep = stepsPacked.find((s) => s.status === 'shipped');

  assert.equal(packedStep?.current, true);
  assert.equal(packedStep?.completed, true);
  assert.equal(pendingStep?.completed, true);
  assert.equal(pendingStep?.current, false);
  assert.equal(shippedStep?.completed, false);

  const stepsDelivered = getTrackingTimeline('delivered');
  const deliveredStep = stepsDelivered.find((s) => s.status === 'delivered');
  assert.equal(deliveredStep?.current, true);
  assert.equal(deliveredStep?.completed, true);
  assert.equal(stepsDelivered.every((s) => s.completed), true);
});

test('Order event message generator', () => {
  assert.equal(
    getDefaultEventMessage('confirmed', 'seller'),
    'Order confirmed by seller.'
  );
  assert.equal(
    getDefaultEventMessage('processing', 'seller'),
    'Order is being prepared and packed at seller facility.'
  );
  assert.equal(
    getDefaultEventMessage('packed', 'seller'),
    'Items packed and sealed in warehouse. Shipping label generated.'
  );
  assert.equal(
    getDefaultEventMessage('delivered', 'delivery'),
    'Package delivered safely to recipient.'
  );
  assert.equal(
    getDefaultEventMessage('cancelled', 'buyer'),
    'Order cancelled by buyer.'
  );
});
