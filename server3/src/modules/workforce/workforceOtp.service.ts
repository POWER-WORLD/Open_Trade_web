import { getMongoDb } from '../../database/mongodb';
import { buyerInternalClient } from '../../services/buyerClient';
import { AppError } from '../../utils/appError';
import { generateCompletionOtp, verifyCompletionOtp } from '../../utils/completionOtp';

export type OtpDomain = 'delivery' | 'service';

const COLLECTION_BY_DOMAIN: Record<OtpDomain, string> = {
  delivery: 'delivery_assignments',
  service: 'service_assignments',
};

export function hasActiveUnexpiredOtp(assignment: Record<string, any>): boolean {
  if (!assignment?.completion_otp_hash || !assignment?.completion_otp_expires_at) {
    return false;
  }
  const expiresMs = new Date(assignment.completion_otp_expires_at).getTime();
  return Number.isFinite(expiresMs) && expiresMs > Date.now() + 60_000;
}

export async function dispatchCompletionOtp(params: {
  domain: OtpDomain;
  assignment: Record<string, any>;
  workerId: string;
  forceRegenerate?: boolean;
}) {
  const { domain, assignment, workerId, forceRegenerate = true } = params;
  if (!forceRegenerate && hasActiveUnexpiredOtp(assignment)) {
    return {
      otpDispatched: true,
      sentAt: String(assignment.completion_otp_sent_at),
      expiresAt: String(assignment.completion_otp_expires_at),
      buyerNotified: true,
      reusedActiveOtp: true,
    };
  }

  const db = getMongoDb();
  const collection = COLLECTION_BY_DOMAIN[domain];
  const assignmentId = String(assignment.assignment_id || assignment.assignmentId || assignment._id);
  const { otp, hash, salt, sentAt, expiresAt } = generateCompletionOtp(assignmentId, 30);

  await db.collection(collection).updateOne(
    { _id: assignment._id },
    {
      $set: {
        completion_otp_hash: hash,
        completion_otp_salt: salt,
        completion_otp_sent_at: sentAt,
        completion_otp_expires_at: expiresAt,
        completion_otp_attempts: 0,
        updated_at: sentAt,
        updatedAt: sentAt,
      },
      $unset: {
        delivery_otp: '',
        service_otp: '',
        completion_otp_verified_at: '',
      },
    },
  );

  const isDelivery = domain === 'delivery';
  const orderId = isDelivery ? String(assignment.order_id || '') : undefined;
  const orderNumber = isDelivery ? String(assignment.order_number || assignment.order_id || '') : undefined;
  const bookingId = !isDelivery ? String(assignment.booking_id || assignment.requestId || '') : undefined;
  const entityId = isDelivery ? orderId! : bookingId!;
  const workerName = String(assignment.worker_name || (isDelivery ? 'Delivery Agent' : 'Service Executor'));
  const workerPhone = String(assignment.worker_phone || '');

  const notifRes = await buyerInternalClient.sendNotification({
    buyer_id: assignment.buyer_id ? String(assignment.buyer_id) : undefined,
    notification_type: isDelivery ? 'delivery_otp' : 'service_otp',
    actor_id: workerId,
    notification_title: isDelivery
      ? `Delivery Completion OTP for Order ${orderNumber || orderId}`
      : `Service Completion OTP for ${assignment.service_name || bookingId}`,
    notification_content: isDelivery
      ? `Share OTP ${otp} with ${workerName} to complete delivery of order ${orderNumber || orderId}. Valid for 30 minutes.`
      : `Share OTP ${otp} with ${workerName} to complete your ${assignment.service_name || 'service'} booking. Valid for 30 minutes.`,
    entity_type: isDelivery ? 'order' : 'booking',
    entity_id: entityId,
    otp_code: otp,
    order_id: orderId,
    order_number: orderNumber,
    booking_id: bookingId,
    agent_id: workerId,
    ...(isDelivery ? {} : { executor_id: workerId }),
    agent_name: workerName,
    agent_phone: workerPhone || undefined,
    service_name: !isDelivery ? String(assignment.service_name || '') : undefined,
    expires_at: expiresAt,
    notification_metadata: {
      assignment_id: assignmentId,
      otp_code: otp,
      expires_at: expiresAt,
      worker_id: workerId,
      worker_name: workerName,
      ...(orderId ? { order_id: orderId, order_number: orderNumber } : {}),
      ...(bookingId ? { booking_id: bookingId, service_name: assignment.service_name } : {}),
    },
  });

  return {
    otpDispatched: true,
    sentAt,
    expiresAt,
    buyerNotified: notifRes.ok,
    reusedActiveOtp: false,
  };
}

export async function verifyAndConsumeCompletionOtp(params: {
  domain: OtpDomain;
  assignment: Record<string, any>;
  providedOtp: unknown;
}): Promise<{ verifiedAt: string }> {
  const { domain, assignment, providedOtp } = params;
  const db = getMongoDb();
  const collection = COLLECTION_BY_DOMAIN[domain];
  const assignmentId = String(assignment.assignment_id || assignment.assignmentId || assignment._id);

  const check = verifyCompletionOtp(assignmentId, providedOtp, assignment);
  if (!check.valid) {
    if (check.code === 'INVALID_OTP') {
      await db.collection(collection).updateOne(
        { _id: assignment._id },
        { $inc: { completion_otp_attempts: 1 } },
      );
    }
    throw new AppError(400, check.message || 'Invalid completion OTP.', {
      code: check.code || 'INVALID_OTP',
    });
  }

  return { verifiedAt: new Date().toISOString() };
}
