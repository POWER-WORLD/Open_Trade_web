import { queryOne } from '../../db/pool';
import { getMongoDb } from '../../database/mongodb';
import { buyerInternalClient, sellerInternalClient } from '../../services/buyerClient';
import { AppError } from '../../utils/appError';
import { normalizeCategories, normalizeSubcategories } from '../../utils/taxonomy';
import { mapOtpStatus, verifyCompletionOtp } from '../../utils/completionOtp';
import { normalizeDeliveryStatusInput } from '../../utils/workforceStatus';
import { dispatchCompletionOtp, verifyAndConsumeCompletionOtp } from '../workforce/workforceOtp.service';

const DELIVERY_FLOW = [
  'placed',
  'confirmed',
  'packed',
  'assigned',
  'accepted',
  'picked_up',
  'out_for_delivery',
  'reached_location',
  'delivered',
  'rejected',
  'failed',
];

const DELIVERY_TRANSITIONS: Record<string, string[]> = {
  pending: ['assigned', 'accepted'],
  placed: ['confirmed', 'assigned'],
  confirmed: ['packed', 'assigned'],
  packed: ['assigned'],
  assigned: ['accepted', 'rejected'],
  accepted: ['picked_up', 'rejected'],
  picked_up: ['out_for_delivery'],
  out_for_delivery: ['reached_location', 'failed'],
  reached_location: ['delivered', 'failed'],
  delivered: [],
  rejected: [],
  failed: ['out_for_delivery', 'reached_location'],
};

function buildWorkerFilter(agentIdentifier: string | number) {
  const idStr = String(agentIdentifier).trim();
  return {
    $or: [
      { deliver_agent_id: idStr },
      { delivery_id: idStr },
      { employee_id: idStr },
      { employeeId: idStr },
    ],
  };
}

function normalizeAddress(address: Record<string, unknown> | null | undefined) {
  const safe = address && typeof address === 'object' ? address : {};
  const line1 = String(
    safe.address_line_1 || safe.addressLine || safe.line1 || safe.address_line || '',
  );
  const line2 = String(safe.address_line_2 || safe.line2 || safe.addressLine2 || '');
  const city = String(safe.address_city || safe.city || '');
  const state = String(safe.address_state || safe.state || '');
  const pin = String(safe.address_pin_code || safe.pincode || safe.postalCode || '');
  const country = String(safe.address_country || safe.country || 'India');

  return {
    address_line_1: line1,
    address_line_2: line2,
    address_city: city,
    address_state: state,
    address_pin_code: pin,
    address_country: country,
    line1,
    line2,
    city,
    state,
    postalCode: pin,
    country,
    latitude: safe.latitude !== undefined ? Number(safe.latitude) : undefined,
    longitude: safe.longitude !== undefined ? Number(safe.longitude) : undefined,
  };
}

function normalizePickup(pickup: Record<string, unknown> | null | undefined) {
  if (!pickup || typeof pickup !== 'object') {
    return null;
  }
  return {
    label: String(pickup.label || 'Merchant Store'),
    address: String(pickup.address || ''),
    latitude: pickup.latitude !== undefined ? Number(pickup.latitude) : undefined,
    longitude: pickup.longitude !== undefined ? Number(pickup.longitude) : undefined,
  };
}

function buildTimeline(currentStatus: string, storedTimeline: any[] = []) {
  const logMap = new Map<string, any>();
  for (const log of Array.isArray(storedTimeline) ? storedTimeline : []) {
    if (log?.status && !logMap.has(log.status)) {
      logMap.set(log.status, log);
    }
  }
  const currentIndex = DELIVERY_FLOW.indexOf(currentStatus);
  return DELIVERY_FLOW.map((status, index) => {
    const log = logMap.get(status);
    return {
      status,
      label: status,
      timestamp: log?.timestamp || log?.created_at || null,
      completed: log ? Boolean(log.completed ?? true) : index <= currentIndex,
    };
  });
}

function mapAssignmentSummary(doc: any) {
  const statusValue = String(doc.delivery_status || doc.assignment_status || doc.status || 'assigned');
  const address = normalizeAddress(doc.delivery_address);
  const pickupLocation = normalizePickup(doc.pickup_address);
  const codAmount = Number(doc.cod_amount ?? doc.codAmount ?? 0);
  const totalAmount = Number(doc.order_total_amount ?? codAmount ?? 0);
  const paymentMethod = String(doc.order_payment_method || (doc.is_cod ? 'cod' : 'prepaid')).toLowerCase();
  const createdAt = String(doc.assigned_at || doc.created_at || doc.createdAt || new Date().toISOString());
  const updatedAt = String(doc.updated_at || doc.updatedAt || createdAt);

  return {
    assignment_id: String(doc.assignment_id || doc.assignmentId || ''),
    order_id: String(doc.order_id || ''),
    order_number: String(doc.order_number || doc.order_id || ''),
    buyer_id: String(doc.buyer_id || ''),
    buyer_full_name: String(doc.buyer_full_name || doc.customerName || 'Customer'),
    buyerName: String(doc.buyer_full_name || doc.customerName || 'Customer'),
    buyer_phone_number: doc.buyer_phone_number || doc.customerPhone || null,
    buyerPhone: doc.buyer_phone_number || doc.customerPhone || null,
    deliver_agent_id: String(doc.deliver_agent_id || doc.employee_id || doc.employeeId || ''),
    delivery_id: String(doc.deliver_agent_id || doc.employee_id || doc.employeeId || ''),
    delivery_address: address,
    deliveryAddress: address,
    pickup_location: pickupLocation,
    pickupLocation,
    delivery_status: statusValue,
    order_status: statusValue,
    status: statusValue,
    order_payment_method: paymentMethod,
    payment_method: paymentMethod,
    paymentType: paymentMethod === 'cod' ? 'cod' : 'prepaid',
    order_total_amount: totalAmount,
    cod_amount: codAmount,
    codAmount,
    delivery_distance_km: doc.delivery_distance_km !== undefined ? Number(doc.delivery_distance_km) : null,
    distanceKm: doc.delivery_distance_km !== undefined ? Number(doc.delivery_distance_km) : null,
    delivery_estimated_time_minutes: doc.estimated_time_minutes ?? null,
    etaMinutes: doc.estimated_time_minutes ?? null,
    priority: String(doc.priority || 'medium'),
    otpStatus: mapOtpStatus(doc),
    order_created_at: createdAt,
    createdAt,
    order_updated_at: updatedAt,
    updatedAt,
  };
}

function mapAssignmentDetail(doc: any, liveOrder?: any) {
  const statusValue = String(doc.delivery_status || doc.assignment_status || doc.status || 'assigned');
  const rawItems = Array.isArray(liveOrder?.order_items)
    ? liveOrder.order_items
    : Array.isArray(doc.items)
      ? doc.items
      : [];
  const codAmount = Number(doc.cod_amount ?? doc.codAmount ?? 0);
  const collectedAmount = Number(doc.cod_collected_amount ?? 0);
  const settlementStatus =
    doc.cod_settlement_status === 'settled'
      ? 'settled'
      : collectedAmount >= codAmount && codAmount > 0
        ? 'submitted'
        : 'pending';
  const proofDoc = doc.proof && typeof doc.proof === 'object' ? doc.proof : {};
  const otpStatus = mapOtpStatus(doc);

  return {
    ...mapAssignmentSummary(doc),
    shop_id: doc.shop_id ? String(doc.shop_id) : null,
    shopId: doc.shop_id ? String(doc.shop_id) : null,
    seller_id: doc.seller_id ? String(doc.seller_id) : null,
    sellerId: doc.seller_id ? String(doc.seller_id) : null,
    sellerName: doc.seller_name || (doc.shop_id ? `Shop ${doc.shop_id}` : null),
    sellerPhone: doc.seller_phone || null,
    items: rawItems.map((item: any) => ({
      order_item_id: String(item.order_item_id ?? item.id ?? item.product_id ?? ''),
      product_id: String(item.product_id ?? ''),
      order_item_name: String(item.order_item_name ?? item.name ?? 'Product'),
      name: String(item.order_item_name ?? item.name ?? 'Product'),
      order_item_quantity: Number(item.order_item_quantity ?? item.quantity ?? 0),
      quantity: Number(item.order_item_quantity ?? item.quantity ?? 0),
      order_item_price: Number(item.order_item_price ?? item.price ?? 0),
      price: Number(item.order_item_price ?? item.price ?? 0),
      order_item_total_amount: Number(item.order_item_total_amount ?? item.total_price ?? 0),
      totalPrice: Number(item.order_item_total_amount ?? item.total_price ?? 0),
      sku: item.sku ? String(item.sku) : undefined,
      thumbnail: item.order_item_thumbnail || item.thumbnail || undefined,
    })),
    timeline: buildTimeline(statusValue, doc.timeline),
    proof: {
      delivery_proof_image_url: proofDoc.delivery_proof_image_url || proofDoc.photoUrl || null,
      photoUrl: proofDoc.delivery_proof_image_url || proofDoc.photoUrl || null,
      otpRequired: true,
      otpDispatched: otpStatus.dispatched,
      otpVerified: otpStatus.verified,
      signature_name: proofDoc.signature_name || proofDoc.signatureName || null,
      signatureName: proofDoc.signature_name || proofDoc.signatureName || null,
      note: proofDoc.delivery_proof_notes || proofDoc.note || null,
    },
    codSummary: {
      amountDue: codAmount,
      amountCollected: collectedAmount,
      settlementStatus,
      collectedAt: doc.cod_collected_at || null,
    },
    notes: doc.workload_notes || proofDoc.delivery_proof_notes || null,
  };
}

function mapServer2StatusPayload(
  nextStatus: string,
  agentId: string,
  agentName: string,
  isCod: boolean,
  notes?: string,
  codCollectedAmount?: number,
) {
  const payload: {
    order_status?: string;
    order_shipping_status: string;
    order_payment_status?: string;
    delivery_id: string;
    actor_type: string;
    changed_by: string;
    agent_name: string;
    message: string;
  } = {
    order_shipping_status: nextStatus,
    delivery_id: agentId,
    actor_type: 'delivery',
    changed_by: agentId,
    agent_name: agentName,
    message: notes || `Delivery status updated to ${nextStatus}`,
  };

  if (nextStatus === 'picked_up') {
    payload.order_status = 'shipped';
    payload.order_shipping_status = 'in_transit';
  } else if (nextStatus === 'out_for_delivery') {
    payload.order_status = 'out_for_delivery';
    payload.order_shipping_status = 'near_destination';
  } else if (nextStatus === 'reached_location') {
    payload.order_status = 'out_for_delivery';
    payload.order_shipping_status = 'near_destination';
  } else if (nextStatus === 'delivered') {
    payload.order_status = 'delivered';
    payload.order_shipping_status = 'delivered';
    if (isCod || (typeof codCollectedAmount === 'number' && codCollectedAmount > 0)) {
      payload.order_payment_status = 'paid';
    }
  } else if (nextStatus === 'failed' || nextStatus === 'rejected') {
    payload.order_shipping_status = nextStatus;
  }

  return payload;
}

async function assertWorkerActive(agentIdStr: string) {
  const db = getMongoDb();
  const [pgAgent, mongoAgent] = await Promise.all([
    queryOne<{ status: string }>(
      'SELECT status FROM delivery_agents WHERE id = $1 OR agent_id = $1 OR delivery_id = $1 LIMIT 1',
      [agentIdStr],
    ),
    db.collection('delivery_agents').findOne(buildWorkerFilter(agentIdStr), {
      projection: { status: 1, delivery_status: 1, deliver_agent_status: 1 },
    }),
  ]);

  const workerStatus = String(
    pgAgent?.status || mongoAgent?.deliver_agent_status || mongoAgent?.delivery_status || mongoAgent?.status || 'active',
  ).toLowerCase();
  if (['inactive', 'deactivated', 'suspended', 'rejected', 'banned', 'blocked'].includes(workerStatus)) {
    throw new AppError(
      403,
      `Your delivery agent account is currently ${workerStatus}. Operational delivery actions are disabled.`,
    );
  }
}

export const deliveryService = {
  async getAssignedOrders(agentIdentifier: string | number, page: number, limit: number) {
    const db = getMongoDb();
    const col = db.collection('delivery_assignments');
    const filter = buildWorkerFilter(agentIdentifier);
    const skip = (page - 1) * limit;

    const [total, rows] = await Promise.all([
      col.countDocuments(filter),
      col.find(filter).sort({ assigned_at: -1, created_at: -1 }).skip(skip).limit(limit).toArray(),
    ]);

    return {
      items: rows.map(mapAssignmentSummary),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },

  async listOrders(
    agentIdentifier: string | number,
    queryParams: { status?: string; search?: string; page: number; limit: number },
  ) {
    const db = getMongoDb();
    const col = db.collection('delivery_assignments');
    const andConditions: Record<string, unknown>[] = [buildWorkerFilter(agentIdentifier)];

    if (queryParams.status) {
      const normalized = normalizeDeliveryStatusInput(queryParams.status);
      if (normalized === 'assigned') {
        andConditions.push({ delivery_status: { $in: ['assigned', 'pending'] } });
      } else {
        andConditions.push({
          $or: [{ delivery_status: normalized }, { assignment_status: normalized }],
        });
      }
    }

    if (queryParams.search) {
      const escaped = queryParams.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rx = new RegExp(escaped, 'i');
      andConditions.push({
        $or: [
          { order_id: rx },
          { order_number: rx },
          { buyer_full_name: rx },
          { buyer_phone_number: rx },
        ],
      });
    }

    const filter = andConditions.length === 1 ? andConditions[0] : { $and: andConditions };
    const skip = (queryParams.page - 1) * queryParams.limit;

    const [total, rows] = await Promise.all([
      col.countDocuments(filter),
      col.find(filter).sort({ assigned_at: -1, created_at: -1 }).skip(skip).limit(queryParams.limit).toArray(),
    ]);

    return {
      orders: rows.map(mapAssignmentSummary),
      pagination: {
        page: queryParams.page,
        limit: queryParams.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / queryParams.limit)),
      },
    };
  },

  async getOrderById(agentIdentifier: string | number, order_id: string) {
    const db = getMongoDb();
    const assignment = await db.collection('delivery_assignments').findOne({
      $and: [
        buildWorkerFilter(agentIdentifier),
        { $or: [{ order_id }, { order_number: order_id }, { assignment_id: order_id }] },
      ],
    });

    if (!assignment) {
      throw new AppError(404, 'Order not found for this agent.');
    }

    const canonicalOrderId = String(assignment.order_id || order_id);
    const liveRes = await buyerInternalClient.getOrderById(canonicalOrderId);
    const liveOrder = liveRes.ok ? liveRes.order : null;

    return mapAssignmentDetail(assignment, liveOrder);
  },

  async requestCompletionOtp(agentIdentifier: string | number, order_id: string) {
    const db = getMongoDb();
    const agentIdStr = String(agentIdentifier).trim();
    await assertWorkerActive(agentIdStr);

    const assignment = await db.collection('delivery_assignments').findOne({
      $and: [
        buildWorkerFilter(agentIdStr),
        { $or: [{ order_id }, { order_number: order_id }, { assignment_id: order_id }] },
      ],
    });

    if (!assignment) {
      throw new AppError(404, 'Order not found for this agent.');
    }

    const currentStatus = String(assignment.delivery_status || assignment.assignment_status || 'assigned');
    if (['delivered', 'rejected', 'cancelled'].includes(currentStatus)) {
      throw new AppError(400, `Cannot request OTP when delivery status is "${currentStatus}".`);
    }

    return dispatchCompletionOtp({
      domain: 'delivery',
      assignment,
      workerId: agentIdStr,
      forceRegenerate: true,
    });
  },

  async updateOrderStatus(
    agentIdentifier: string | number,
    order_id: string,
    rawNextStatus: string,
    otp?: string,
    notes?: string,
    codCollectedAmount?: number,
  ) {
    const db = getMongoDb();
    const agentIdStr = String(agentIdentifier).trim();
    const nextStatus = normalizeDeliveryStatusInput(rawNextStatus);

    await assertWorkerActive(agentIdStr);

    const assignment = await db.collection('delivery_assignments').findOne({
      $and: [
        buildWorkerFilter(agentIdStr),
        { $or: [{ order_id }, { order_number: order_id }, { assignment_id: order_id }] },
      ],
    });

    if (!assignment) {
      throw new AppError(404, 'Order not found for this agent.');
    }

    const currentStatus = String(assignment.delivery_status || assignment.assignment_status || 'assigned');
    if (currentStatus === nextStatus) {
      throw new AppError(409, 'Order is already in that status.');
    }

    const allowed = DELIVERY_TRANSITIONS[currentStatus] || [];
    if (!allowed.includes(nextStatus)) {
      throw new AppError(400, `Invalid status transition from "${currentStatus}" to "${nextStatus}".`);
    }

    let otpVerifiedAt: string | null = null;
    if (nextStatus === 'delivered') {
      const verified = await verifyAndConsumeCompletionOtp({
        domain: 'delivery',
        assignment,
        providedOtp: otp,
      });
      otpVerifiedAt = verified.verifiedAt;
    }

    const nowIso = new Date().toISOString();
    const existingTimeline = Array.isArray(assignment.timeline) ? assignment.timeline : [];
    const nextTimeline = [
      ...existingTimeline,
      {
        status: nextStatus,
        label: nextStatus,
        timestamp: nowIso,
        completed: true,
        note: notes || null,
      },
    ];

    const isCod = Boolean(assignment.is_cod);
    const codDue = Number(assignment.cod_amount ?? 0);
    const resolvedCodCollected =
      typeof codCollectedAmount === 'number'
        ? codCollectedAmount
        : nextStatus === 'delivered' && isCod
          ? codDue
          : Number(assignment.cod_collected_amount ?? 0);

    const setFields: Record<string, unknown> = {
      delivery_status: nextStatus,
      assignment_status: nextStatus,
      status: nextStatus,
      timeline: nextTimeline,
      updated_at: nowIso,
      updatedAt: nowIso,
      [`${nextStatus}_at`]: nowIso,
    };

    if (otpVerifiedAt) {
      setFields.completion_otp_verified_at = otpVerifiedAt;
      setFields['proof.otp_confirmed'] = true;
    }

    if (notes) {
      setFields.workload_notes = notes;
    }

    if (typeof codCollectedAmount === 'number' || (nextStatus === 'delivered' && isCod)) {
      setFields.cod_collected_amount = resolvedCodCollected;
      setFields.cod_collected_at = nowIso;
      setFields.cod_settlement_status = resolvedCodCollected > 0 ? 'submitted' : assignment.cod_settlement_status;
    }

    const updateOp: Record<string, unknown> = { $set: setFields };
    if (otpVerifiedAt) {
      updateOp.$unset = {
        completion_otp_hash: '',
        completion_otp_salt: '',
        delivery_otp: '',
      };
    }

    await db.collection('delivery_assignments').updateOne({ _id: assignment._id }, updateOp);

    // Auto-dispatch Buyer Completion OTP upon arrival at destination
    if (nextStatus === 'reached_location') {
      await dispatchCompletionOtp({
        domain: 'delivery',
        assignment,
        workerId: agentIdStr,
        forceRegenerate: false,
      });
    }

    const canonicalOrderId = String(assignment.order_id || order_id);
    const workerName = String(assignment.worker_name || 'Delivery Agent');
    const server2Payload = mapServer2StatusPayload(
      nextStatus,
      agentIdStr,
      workerName,
      isCod,
      notes,
      resolvedCodCollected,
    );

    const [syncRes] = await Promise.all([
      buyerInternalClient.updateOrderStatus(canonicalOrderId, server2Payload),
      sellerInternalClient.syncWorkforceEvent({
        event: 'delivery_status_updated',
        entity_type: 'order',
        entity_id: canonicalOrderId,
        assignment_id: String(assignment.assignment_id || ''),
        seller_id: assignment.seller_id ? String(assignment.seller_id) : undefined,
        shop_id: assignment.shop_id ? String(assignment.shop_id) : undefined,
        worker_id: agentIdStr,
        worker_name: workerName,
        status: nextStatus,
        note: notes,
        otp_verified: Boolean(otpVerifiedAt),
      }),
      ...(nextStatus === 'delivered'
        ? [
            buyerInternalClient.sendNotification({
              buyer_id: assignment.buyer_id ? String(assignment.buyer_id) : undefined,
              notification_type: 'order_status',
              actor_id: agentIdStr,
              notification_title: `Order ${assignment.order_number || canonicalOrderId} Delivered`,
              notification_content: `Your order has been delivered and verified by ${workerName}.`,
              entity_type: 'order',
              entity_id: canonicalOrderId,
              order_id: canonicalOrderId,
              order_number: String(assignment.order_number || canonicalOrderId),
              agent_id: agentIdStr,
              agent_name: workerName,
            }),
          ]
        : []),
    ]);

    if (nextStatus === 'delivered') {
      await db.collection('delivery_agents').updateOne(buildWorkerFilter(agentIdStr), {
        $inc: {
          completedDeliveries: 1,
          completed_deliveries: 1,
          ...(resolvedCodCollected > 0 ? { totalCODCollected: resolvedCodCollected } : {}),
        },
        $set: { updatedAt: nowIso, updated_at: nowIso },
      });
    } else if (nextStatus === 'failed') {
      await db.collection('delivery_agents').updateOne(buildWorkerFilter(agentIdStr), {
        $inc: { failedDeliveries: 1, failed_deliveries: 1 },
        $set: { updatedAt: nowIso, updated_at: nowIso },
      });
    }

    const updatedAssignment = await db.collection('delivery_assignments').findOne({ _id: assignment._id });
    return mapAssignmentDetail(updatedAssignment || { ...assignment, ...setFields }, syncRes.order);
  },

  async saveProof(
    agentIdentifier: string | number,
    order_id: string,
    payload: { photoUrl?: string; otp?: string; signatureName?: string; note?: string },
  ) {
    const db = getMongoDb();
    const agentIdStr = String(agentIdentifier).trim();
    const assignment = await db.collection('delivery_assignments').findOne({
      $and: [
        buildWorkerFilter(agentIdStr),
        { $or: [{ order_id }, { order_number: order_id }, { assignment_id: order_id }] },
      ],
    });

    if (!assignment) {
      throw new AppError(404, 'Order not found for this agent.');
    }

    if (payload.otp) {
      const assignmentId = String(assignment.assignment_id || assignment.assignmentId || assignment._id);
      const check = verifyCompletionOtp(assignmentId, payload.otp, assignment);
      if (!check.valid) {
        throw new AppError(400, check.message || 'Invalid delivery OTP provided.');
      }
    }

    const nowIso = new Date().toISOString();
    const existingProof = assignment.proof && typeof assignment.proof === 'object' ? assignment.proof : {};
    const nextProof = {
      delivery_proof_image_url: payload.photoUrl || existingProof.delivery_proof_image_url || null,
      photoUrl: payload.photoUrl || existingProof.photoUrl || null,
      signature_name: payload.signatureName || existingProof.signature_name || null,
      signatureName: payload.signatureName || existingProof.signatureName || null,
      delivery_proof_notes: payload.note || existingProof.delivery_proof_notes || null,
      note: payload.note || existingProof.note || null,
      submitted_at: nowIso,
    };

    await Promise.all([
      db.collection('delivery_proofs').insertOne({
        order_id: String(assignment.order_id || order_id),
        assignment_id: String(assignment.assignment_id || ''),
        deliver_agent_id: agentIdStr,
        ...nextProof,
        created_at: nowIso,
      }),
      db.collection('delivery_assignments').updateOne(
        { _id: assignment._id },
        {
          $set: {
            proof: nextProof,
            proof_status: 'submitted',
            updated_at: nowIso,
            updatedAt: nowIso,
          },
        },
      ),
    ]);

    const updatedAssignment = await db.collection('delivery_assignments').findOne({ _id: assignment._id });
    return mapAssignmentDetail(updatedAssignment || { ...assignment, proof: nextProof });
  },

  async saveLocation(
    agentIdentifier: string | number,
    order_id: string,
    latitude: number,
    longitude: number,
    accuracy?: number,
  ) {
    const db = getMongoDb();
    const agentIdStr = String(agentIdentifier).trim();
    const assignment = await db.collection('delivery_assignments').findOne({
      $and: [
        buildWorkerFilter(agentIdStr),
        { $or: [{ order_id }, { order_number: order_id }, { assignment_id: order_id }] },
      ],
    });

    if (!assignment) {
      throw new AppError(404, 'Order not found for this agent.');
    }

    const nowIso = new Date().toISOString();
    await db.collection('delivery_locations').insertOne({
      employeeId: agentIdStr,
      deliver_agent_id: agentIdStr,
      order_id: String(assignment.order_id || order_id),
      assignment_id: String(assignment.assignment_id || ''),
      latitude,
      longitude,
      accuracy_meters: accuracy ?? null,
      recordedAt: nowIso,
    });
  },

  async getDashboard(agentIdentifier: string | number) {
    const db = getMongoDb();
    const filter = buildWorkerFilter(agentIdentifier);
    const todayPrefix = new Date().toISOString().slice(0, 10);

    const [allAssignments, agentDoc, recent] = await Promise.all([
      db.collection('delivery_assignments').find(filter).toArray(),
      db.collection('delivery_agents').findOne(filter, { projection: { delivery_rating: 1, customerRating: 1 } }),
      deliveryService.listOrders(agentIdentifier, { page: 1, limit: 5 }),
    ]);

    let completedDeliveries = 0;
    let activeDeliveries = 0;
    let todayDeliveries = 0;
    let codPending = 0;
    let earningsToday = 0;

    for (const a of allAssignments) {
      const st = String(a.delivery_status || a.assignment_status || '').toLowerCase();
      const created = String(a.assigned_at || a.created_at || '');
      const deliveredAt = String(a.delivered_at || '');

      if (st === 'delivered') {
        completedDeliveries += 1;
        if (deliveredAt.startsWith(todayPrefix)) {
          earningsToday += Number(a.delivery_fee ?? 0);
        }
      } else if (!['failed', 'rejected', 'cancelled'].includes(st)) {
        activeDeliveries += 1;
      }

      if (created.startsWith(todayPrefix)) {
        todayDeliveries += 1;
      }

      if (a.is_cod) {
        const due = Number(a.cod_amount ?? 0);
        const collected = Number(a.cod_collected_amount ?? 0);
        codPending += Math.max(0, due - collected);
      }
    }

    const customerRating = Number(agentDoc?.delivery_rating ?? agentDoc?.customerRating ?? 0);
    const totalAttempts = activeDeliveries + completedDeliveries;

    const stats = {
      todayDeliveries,
      pendingDeliveries: activeDeliveries,
      completedDeliveries,
      activeDeliveries,
      codPending,
      earningsToday,
      customerRating,
      performanceScore: totalAttempts > 0 ? Math.round((completedDeliveries / totalAttempts) * 100) : 0,
    };

    return {
      stats,
      activeOrders: recent.orders,
    };
  },

  async getNotifications(agentIdentifier: string | number) {
    const db = getMongoDb();
    const agentIdStr = String(agentIdentifier).trim();
    const agentDoc = await db.collection('delivery_agents').findOne(buildWorkerFilter(agentIdStr), {
      projection: { shop_id: 1 },
    });
    const shopId = agentDoc?.shop_id ? String(agentDoc.shop_id).trim() : '';

    const workerMatch: Record<string, unknown> = {
      $or: [
        { employeeId: agentIdStr },
        { employee_id: agentIdStr },
        { deliver_agent_id: agentIdStr },
      ],
    };
    const filter = shopId
      ? {
          $and: [
            workerMatch,
            { $or: [{ shop_id: shopId }, { shop_id: { $exists: false } }, { shop_id: '' }] },
          ],
        }
      : workerMatch;

    const rows = await db
      .collection('delivery_notifications')
      .find(filter)
      .sort({ createdAt: -1, created_at: -1 })
      .limit(50)
      .toArray();

    return {
      notifications: rows.map((row: any) => ({
        id: String(row.notification_id || row._id),
        title: String(row.title || 'Notification'),
        body: String(row.body || ''),
        categories: normalizeCategories(row.categories, ['general']),
        subcategories: normalizeSubcategories(row.subcategories, []),
        severity: (row.severity || 'info') as 'info' | 'warning' | 'urgent',
        createdAt: String(row.createdAt || row.created_at || new Date().toISOString()),
        isRead: Boolean(row.isRead ?? row.is_read ?? false),
      })),
    };
  },

  async getEarnings(agentIdentifier: string | number) {
    const db = getMongoDb();
    const assignments = await db.collection('delivery_assignments').find(buildWorkerFilter(agentIdentifier)).toArray();

    let total = 0;
    let pendingCod = 0;
    let settlements = 0;

    for (const a of assignments) {
      if (String(a.delivery_status || a.assignment_status || '').toLowerCase() === 'delivered') {
        total += Number(a.delivery_fee ?? 0);
      }
      if (a.is_cod) {
        if (a.cod_settlement_status === 'settled') {
          settlements += 1;
        } else {
          pendingCod += Math.max(0, Number(a.cod_amount ?? 0) - Number(a.cod_collected_amount ?? 0));
        }
      }
    }

    return { total, pendingCod, settlements };
  },

  async getPerformance(agentIdentifier: string | number) {
    const db = getMongoDb();
    const filter = buildWorkerFilter(agentIdentifier);
    const [assignments, agentDoc] = await Promise.all([
      db.collection('delivery_assignments').find(filter).toArray(),
      db.collection('delivery_agents').findOne(filter, { projection: { delivery_rating: 1, customerRating: 1 } }),
    ]);

    const total = assignments.length;
    let completed = 0;
    let failed = 0;
    let totalMinutes = 0;
    let timedCount = 0;
    let totalEarnings = 0;

    for (const a of assignments) {
      const st = String(a.delivery_status || a.assignment_status || '').toLowerCase();
      if (st === 'delivered') {
        completed += 1;
        totalEarnings += Number(a.delivery_fee ?? 0);
        if (a.picked_up_at && a.delivered_at) {
          const mins = (new Date(a.delivered_at).getTime() - new Date(a.picked_up_at).getTime()) / 60000;
          if (Number.isFinite(mins) && mins >= 0) {
            totalMinutes += mins;
            timedCount += 1;
          }
        }
      } else if (st === 'failed') {
        failed += 1;
      }
    }

    return {
      performance: {
        completedDeliveries: completed,
        averageDeliveryMinutes: timedCount > 0 ? Math.round(totalMinutes / timedCount) : 0,
        totalEarnings,
        customerRating: Number(agentDoc?.delivery_rating ?? agentDoc?.customerRating ?? 0),
        completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
        failedDeliveries: failed,
      },
    };
  },

  async getProfile(agentIdentifier: string | number) {
    const db = getMongoDb();
    const agent = await db.collection('delivery_agents').findOne(buildWorkerFilter(agentIdentifier), {
      projection: {
        passwordHash: 0,
        password_hash: 0,
        hashedPassword: 0,
        password: 0,
        temporaryPassword: 0,
        tempPasswordHash: 0,
        consumedTempPasswordHash: 0,
      },
    });

    if (!agent) {
      throw new AppError(404, 'Delivery agent profile not found.');
    }

    const employeeId = String(agent.deliver_agent_id || agent.delivery_id || agent.employeeId || agentIdentifier);
    return {
      profile: {
        employee_id: employeeId,
        deliver_agent_id: employeeId,
        full_name: String(agent.deliver_agent_full_name || agent.delivery_full_name || agent.fullName || agent.name || ''),
        email: String(agent.deliver_agent_email || agent.delivery_email || agent.email || ''),
        phone: String(agent.deliver_agent_phone || agent.delivery_phone_number || agent.phone || ''),
        shop_id: String(agent.shop_id || ''),
        shop_name: String(agent.shop_name || ''),
        city: String(agent.city || ''),
        state: String(agent.state || ''),
        address: String(agent.address || ''),
        status: String(agent.deliver_agent_status || agent.delivery_status || agent.status || 'active'),
        is_available: Boolean(agent.delivery_is_available ?? agent.online ?? true),
        vehicle_type: String(agent.deliver_agent_vehicle_type || agent.delivery_vehicle_type || ''),
        vehicle_number: String(agent.deliver_agent_vehicle_number || agent.delivery_vehicle_number || ''),
        assigned_regions: Array.isArray(agent.assignedRegions) ? agent.assignedRegions : [],
        completed_tasks: Number(agent.completedDeliveries ?? agent.completed_deliveries ?? 0),
        rating: Number(agent.delivery_rating ?? agent.customerRating ?? 0),
        account_activated_at: agent.accountActivatedAt || agent.createdAt || null,
      },
    };
  },

  async updateProfile(
    agentIdentifier: string | number,
    payload: { is_available?: boolean; vehicle_type?: string; vehicle_number?: string; city?: string; state?: string },
  ) {
    const db = getMongoDb();
    const filter = buildWorkerFilter(agentIdentifier);
    const nowIso = new Date().toISOString();
    const updates: Record<string, unknown> = { updatedAt: nowIso, updated_at: nowIso };

    if (payload.is_available !== undefined) {
      updates.delivery_is_available = Boolean(payload.is_available);
      updates.online = Boolean(payload.is_available);
    }
    if (payload.vehicle_type !== undefined) {
      updates.deliver_agent_vehicle_type = payload.vehicle_type.trim();
      updates.delivery_vehicle_type = payload.vehicle_type.trim();
    }
    if (payload.vehicle_number !== undefined) {
      updates.deliver_agent_vehicle_number = payload.vehicle_number.trim();
      updates.delivery_vehicle_number = payload.vehicle_number.trim();
    }
    if (payload.city !== undefined) updates.city = payload.city.trim();
    if (payload.state !== undefined) updates.state = payload.state.trim();

    await db.collection('delivery_agents').updateOne(filter, { $set: updates });
    return this.getProfile(agentIdentifier);
  },
};
