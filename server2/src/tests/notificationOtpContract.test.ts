import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createInternalNotificationBodySchema,
  notificationsQuerySchema,
} from '../modules/messages/messages.schema';
import { normalizeOrderStatus, validateStatusTransition } from '../modules/orders/orderStateMachine';

void test('Internal notification schema - accepts delivery_otp with order_id and agent info', () => {
  const parsed = createInternalNotificationBodySchema.parse({
    buyer_id: 'BUY-12345',
    notification_type: 'delivery_otp',
    order_id: 'ord-999',
    order_number: 'OT-2026-ABCD1234',
    otp_code: '482910',
    agent_id: 'DEL-101',
    agent_name: 'Ravi Kumar',
    agent_phone: '+919876543210',
    expires_at: '2026-12-09T19:00:00.000Z',
  });

  assert.equal(parsed.buyer_id, 'BUY-12345');
  assert.equal(parsed.notification_type, 'delivery_otp');
  assert.equal(parsed.otp_code, '482910');
  assert.equal(parsed.agent_name, 'Ravi Kumar');
  assert.equal(parsed.order_number, 'OT-2026-ABCD1234');
});

void test('Internal notification schema - accepts service_otp with executor aliases and no buyer_id', () => {
  const parsed = createInternalNotificationBodySchema.parse({
    notification_type: 'service_otp',
    booking_id: 'bkg-555',
    service_name: 'AC Repair',
    otp: '739201',
    executor_id: 'EXE-202',
    executor_name: 'Anita Sharma',
    expiresAt: '2026-12-09T20:00:00.000Z',
  });

  assert.equal(parsed.buyer_id, undefined);
  assert.equal(parsed.booking_id, 'bkg-555');
  assert.equal(parsed.otp_code, '739201');
  assert.equal(parsed.agent_id, 'EXE-202');
  assert.equal(parsed.agent_name, 'Anita Sharma');
  assert.equal(parsed.expires_at, '2026-12-09T20:00:00.000Z');
});

void test('Internal notification schema - rejects OTP notification without otp_code', () => {
  assert.throws(() => {
    createInternalNotificationBodySchema.parse({
      buyer_id: 'BUY-12345',
      notification_type: 'delivery_otp',
      order_id: 'ord-999',
    });
  }, /otp_code is required/);
});

void test('Internal notification schema - rejects payload missing buyer_id and entity IDs', () => {
  assert.throws(() => {
    createInternalNotificationBodySchema.parse({
      notification_type: 'order_status',
    });
  }, /Provide buyer_id, order_id, order_number, or booking_id/);
});

void test('Notifications query schema - normalizes type and isRead aliases', () => {
  const parsed = notificationsQuerySchema.parse({
    page: '2',
    limit: '25',
    type: 'otp',
    isRead: 'false',
  });

  assert.equal(parsed.page, 2);
  assert.equal(parsed.limit, 25);
  assert.equal(parsed.notification_type, 'otp');
  assert.equal(parsed.notification_is_read, false);
});

void test('Order state machine - normalizes delivery workflow aliases cleanly', () => {
  assert.equal(normalizeOrderStatus('picked_up'), 'shipped');
  assert.equal(normalizeOrderStatus('reached_location'), 'out_for_delivery');
  assert.equal(normalizeOrderStatus('arrived'), 'out_for_delivery');

  const res = validateStatusTransition('confirmed', 'reached_location', 'delivery');
  assert.equal(res.valid, true);
  assert.equal(res.normalizedTarget, 'out_for_delivery');
});
