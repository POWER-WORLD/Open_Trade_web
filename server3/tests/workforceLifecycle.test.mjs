import test from 'node:test';
import assert from 'node:assert/strict';

import {
  generateCompletionOtp,
  generateSecureTempPassword,
  mapOtpStatus,
  verifyCompletionOtp,
} from '../dist/utils/completionOtp.js';
import {
  buildApplicationStatusFilter,
  isWorkerEligibleForAssignment,
  normalizeDeliveryStatusInput,
  normalizeServiceStatusInput,
  resolveCanonicalApplicationStatus,
} from '../dist/utils/workforceStatus.js';

test('generateSecureTempPassword generates strong, unique passwords', () => {
  const p1 = generateSecureTempPassword();
  const p2 = generateSecureTempPassword();
  assert.ok(p1.startsWith('OT-'));
  assert.ok(p1.length >= 12);
  assert.notEqual(p1, p2);
});

test('completionOtp: generate, verify, reject wrong OTP, and enforce expiry & max attempts', () => {
  const assignmentId = 'DLV-ASG-TEST-001';
  const generated = generateCompletionOtp(assignmentId, 30);
  assert.match(generated.otp, /^\d{6}$/);
  assert.ok(generated.hash);
  assert.ok(generated.salt);

  const validDoc = {
    completion_otp_hash: generated.hash,
    completion_otp_salt: generated.salt,
    completion_otp_expires_at: generated.expiresAt,
    completion_otp_attempts: 0,
  };

  assert.deepEqual(verifyCompletionOtp(assignmentId, generated.otp, validDoc), { valid: true });

  const mismatch = verifyCompletionOtp(assignmentId, '000000', validDoc);
  assert.equal(mismatch.valid, false);
  assert.equal(mismatch.code, 'INVALID_OTP');

  const expired = verifyCompletionOtp(assignmentId, generated.otp, {
    ...validDoc,
    completion_otp_expires_at: new Date(Date.now() - 10_000).toISOString(),
  });
  assert.equal(expired.valid, false);
  assert.equal(expired.code, 'OTP_EXPIRED');

  const maxed = verifyCompletionOtp(assignmentId, generated.otp, {
    ...validDoc,
    completion_otp_attempts: 5,
  });
  assert.equal(maxed.valid, false);
  assert.equal(maxed.code, 'OTP_MAX_ATTEMPTS');

  const status = mapOtpStatus(validDoc);
  assert.equal(status.dispatched, true);
  assert.equal(status.verified, false);
  assert.equal(status.attemptsRemaining, 5);
});

test('resolveCanonicalApplicationStatus & buildApplicationStatusFilter prevent approved apps in pending', () => {
  assert.equal(
    resolveCanonicalApplicationStatus({
      status: 'approved',
      delivery_status: 'pending',
      employeeId: 'DLV-20261209-1001',
    }),
    'approved',
  );
  assert.equal(
    resolveCanonicalApplicationStatus({
      status: 'pending',
      provider_status: 'approved',
    }),
    'approved',
  );
  assert.equal(
    resolveCanonicalApplicationStatus({
      status: 'pending',
      delivery_status: 'pending',
    }),
    'pending',
  );

  const pendingFilter = buildApplicationStatusFilter('pending');
  assert.ok(pendingFilter);
  assert.ok(Array.isArray(pendingFilter.$and));
  const statusExclusion = pendingFilter.$and.find((clause) => clause.status?.$not instanceof RegExp);
  assert.ok(statusExclusion);
  assert.equal(statusExclusion.status.$not.test('approved'), true);
  assert.equal(statusExclusion.status.$not.test('pending'), false);
  const employeeIdClause = pendingFilter.$and.find((clause) =>
    Array.isArray(clause.$or) && clause.$or.some((sub) => Object.prototype.hasOwnProperty.call(sub, 'employeeId')),
  );
  assert.ok(employeeIdClause);

  const approvedFilter = buildApplicationStatusFilter('approved');
  assert.ok(approvedFilter.$or);
});

test('status normalization & worker assignment eligibility checks', () => {
  assert.equal(normalizeDeliveryStatusInput('arrived'), 'reached_location');
  assert.equal(normalizeDeliveryStatusInput('in_transit'), 'out_for_delivery');
  assert.equal(normalizeServiceStatusInput('en_route'), 'on_the_way');
  assert.equal(normalizeServiceStatusInput('arrived'), 'reached_location');

  assert.equal(
    isWorkerEligibleForAssignment({ status: 'active', verification_status: 'verified' }).ok,
    true,
  );
  assert.equal(
    isWorkerEligibleForAssignment({ status: 'suspended', verification_status: 'verified' }).ok,
    false,
  );
  assert.equal(
    isWorkerEligibleForAssignment({ status: 'active', verification_status: 'pending' }).ok,
    false,
  );
});
