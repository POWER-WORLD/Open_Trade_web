import { queryOne } from '../../db/pool';
import { getMongoDb } from '../../database/mongodb';
import { buyerInternalClient, sellerInternalClient } from '../../services/buyerClient';
import { AppError } from '../../utils/appError';
import { normalizeCategories, normalizeSubcategories, parseTaxonomyQueryParam } from '../../utils/taxonomy';
import { mapOtpStatus, verifyCompletionOtp } from '../../utils/completionOtp';
import { normalizeServiceStatusInput, normalizeStringList } from '../../utils/workforceStatus';
import { dispatchCompletionOtp, verifyAndConsumeCompletionOtp } from '../workforce/workforceOtp.service';

const SERVICE_FLOW = [
  'assigned',
  'accepted',
  'on_the_way',
  'reached_location',
  'service_started',
  'in_progress',
  'ready_for_completion',
  'completed',
];

const SERVICE_TRANSITIONS: Record<string, string[]> = {
  booked: ['assigned', 'accepted'],
  confirmed: ['assigned', 'accepted'],
  assigned: ['accepted', 'rejected', 'cancelled'],
  accepted: ['on_the_way', 'reached_location', 'service_started', 'in_progress', 'rejected', 'cancelled'],
  on_the_way: ['reached_location', 'service_started', 'in_progress', 'failed', 'cancelled'],
  reached_location: ['service_started', 'in_progress', 'ready_for_completion', 'failed'],
  service_started: ['in_progress', 'paused', 'ready_for_completion', 'failed'],
  in_progress: ['paused', 'ready_for_completion', 'completed', 'failed'],
  paused: ['in_progress', 'ready_for_completion', 'cancelled', 'failed'],
  ready_for_completion: ['completed', 'in_progress', 'failed'],
  completed: [],
  cancelled: [],
  rejected: [],
  failed: ['in_progress', 'ready_for_completion'],
};

function buildExecutorFilter(executorIdentifier: string | number) {
  const idStr = String(executorIdentifier).trim();
  return {
    $or: [
      { executor_id: idStr },
      { provider_id: idStr },
      { operatorId: idStr },
      { employee_id: idStr },
      { employeeId: idStr },
    ],
  };
}

function normalizeServiceAddress(raw: Record<string, unknown> | string | null | undefined) {
  let obj: Record<string, unknown> = {};
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return {
        label: 'Service Location',
        address: raw,
        latitude: undefined,
        longitude: undefined,
      };
    }
  } else if (raw && typeof raw === 'object') {
    obj = raw;
  }

  const formatted = [
    obj.address,
    obj.address_line_1,
    obj.addressLine,
    obj.line1,
    obj.address_line,
    obj.city,
    obj.state,
    obj.pincode || obj.postalCode || obj.address_pin_code,
  ]
    .map((v) => (v == null ? '' : String(v).trim()))
    .filter(Boolean)
    .join(', ');

  return {
    label: String(obj.label || 'Service Location'),
    address: formatted || 'Customer Service Location',
    latitude: obj.latitude !== undefined ? Number(obj.latitude) : undefined,
    longitude: obj.longitude !== undefined ? Number(obj.longitude) : undefined,
  };
}

function buildTimeline(currentStatus: string, storedTimeline: any[] = []) {
  const logMap = new Map<string, any>();
  for (const log of Array.isArray(storedTimeline) ? storedTimeline : []) {
    if (log?.status && !logMap.has(log.status)) {
      logMap.set(log.status, log);
    }
  }
  const currentIndex = SERVICE_FLOW.indexOf(currentStatus);
  return SERVICE_FLOW.map((status, index) => {
    const log = logMap.get(status);
    return {
      status,
      label: status,
      timestamp: log?.timestamp || log?.created_at || null,
      completed: log ? Boolean(log.completed ?? true) : currentIndex >= 0 && index <= currentIndex,
      note: log?.note ?? null,
    };
  });
}

function mapBookingSummary(doc: any) {
  const normalizedAddr = normalizeServiceAddress(doc.service_address || doc.serviceLocation);
  const status = String(doc.service_status || doc.assignment_status || doc.status || 'assigned');
  const categories = normalizeCategories(doc.categories, ['general']);
  const subcategories = normalizeSubcategories(doc.subcategories, []);
  const createdAt = String(doc.assigned_at || doc.created_at || doc.createdAt || new Date().toISOString());
  const updatedAt = String(doc.updated_at || doc.updatedAt || createdAt);
  const paymentStatus = String(doc.payment_status || 'pending').toLowerCase();

  return {
    assignment_id: String(doc.assignment_id || doc.assignmentId || ''),
    booking_id: String(doc.booking_id || doc.requestId || ''),
    bookingId: String(doc.booking_id || doc.requestId || ''),
    service_id: String(doc.service_id || ''),
    provider_id: String(doc.shop_id || doc.provider_id || ''),
    executor_id: String(doc.executor_id || doc.employee_id || doc.employeeId || ''),
    buyer_id: String(doc.buyer_id || ''),
    buyer_full_name: String(doc.buyer_full_name || doc.customerName || 'Customer'),
    customerName: String(doc.buyer_full_name || doc.customerName || 'Customer'),
    customerPhone: doc.buyer_phone_number || doc.customerPhone || null,
    service_name: String(doc.service_name || doc.serviceSummary || doc.service_id || 'Service'),
    serviceName: String(doc.service_name || doc.serviceSummary || doc.service_id || 'Service'),
    categories,
    subcategories,
    appointmentTime: String(doc.booking_date || createdAt),
    appointmentWindow: { start: String(doc.time_slot || '09:00'), end: String(doc.time_slot || '10:00') },
    customerAddress: normalizedAddr.address,
    serviceAddress: normalizedAddr,
    status,
    estimatedDurationMinutes: Number(doc.estimated_duration_minutes ?? 60),
    paymentType: paymentStatus === 'paid' ? 'prepaid' : 'onsite',
    payment_status: paymentStatus,
    service_fee: Number(doc.service_fee ?? 0),
    priority: String(doc.priority || 'medium'),
    otpStatus: mapOtpStatus(doc),
    createdAt,
    updatedAt,
  };
}

function mapBookingDetail(doc: any, liveBooking?: any) {
  const summary = mapBookingSummary(doc);
  const workSession = doc.work_session && typeof doc.work_session === 'object' ? doc.work_session : {};
  const completionProof = doc.completion_proof && typeof doc.completion_proof === 'object' ? doc.completion_proof : {};
  const livePaymentStatus = String(liveBooking?.payment_status || doc.payment_status || 'pending').toLowerCase();
  const otpStatus = mapOtpStatus(doc);

  return {
    ...summary,
    payment_status: livePaymentStatus,
    paymentType: livePaymentStatus === 'paid' ? 'prepaid' : 'onsite',
    customerPhone: liveBooking?.buyer_phone_number || doc.buyer_phone_number || doc.customerPhone || null,
    customerEmail: liveBooking?.buyer_email || doc.buyer_email || null,
    providerName: doc.provider_shop_name || null,
    providerPhone: doc.provider_shop_phone || null,
    serviceNotes: doc.service_notes || liveBooking?.notes || null,
    timeline: buildTimeline(summary.status, doc.timeline),
    liveTracking: {
      etaMinutes: null,
      distanceKm: null,
      routeStatus: summary.status,
    },
    workSession: {
      startTime: workSession.start_time ?? null,
      pauseTime: workSession.pause_time ?? null,
      resumeTime: workSession.resume_time ?? null,
      completionTime: workSession.completion_time ?? null,
      totalDurationMinutes: Number(workSession.total_duration_minutes ?? 0),
      isActive: Boolean(workSession.is_active ?? false),
    },
    completionProof: {
      beforeImages: Array.isArray(completionProof.before_images) ? completionProof.before_images : [],
      afterImages: Array.isArray(completionProof.after_images) ? completionProof.after_images : [],
      otpRequired: true,
      otpDispatched: otpStatus.dispatched,
      otpConfirmed: otpStatus.verified,
      signature_name: completionProof.signature_name ?? null,
      signatureName: completionProof.signature_name ?? null,
      note: completionProof.note ?? null,
    },
  };
}

function mapServer2BookingPayload(nextStatus: string, executorId: string, executorName: string, notes?: string) {
  if (nextStatus === 'accepted' || nextStatus === 'assigned') {
    return {
      status: 'executor_assigned',
      completion_status: 'assigned',
      executor_id: executorId,
      executor_name: executorName,
      message: notes || `Service accepted by ${executorName}`,
    };
  }
  if (['on_the_way', 'reached_location', 'service_started', 'in_progress', 'ready_for_completion'].includes(nextStatus)) {
    return {
      status: 'in_progress',
      completion_status: nextStatus === 'ready_for_completion' ? 'ready_for_completion' : 'in_progress',
      executor_id: executorId,
      executor_name: executorName,
      message: notes || `Service status updated to ${nextStatus}`,
    };
  }
  if (nextStatus === 'paused') {
    return {
      status: 'paused',
      completion_status: 'paused',
      executor_id: executorId,
      executor_name: executorName,
      message: notes || 'Service paused',
    };
  }
  if (nextStatus === 'completed') {
    return {
      status: 'completed',
      completion_status: 'completed',
      payment_status: 'paid',
      executor_id: executorId,
      executor_name: executorName,
      message: notes || `Service completed and verified by ${executorName}`,
    };
  }
  if (nextStatus === 'cancelled' || nextStatus === 'rejected') {
    return {
      status: 'cancelled',
      completion_status: nextStatus,
      executor_id: executorId,
      executor_name: executorName,
      message: notes || `Service ${nextStatus}`,
    };
  }
  if (nextStatus === 'failed') {
    return {
      status: 'failed',
      completion_status: 'failed',
      executor_id: executorId,
      executor_name: executorName,
      message: notes || 'Service failed',
    };
  }
  return { status: nextStatus, executor_id: executorId, executor_name: executorName, message: notes };
}

async function assertExecutorActive(executorIdStr: string) {
  const db = getMongoDb();
  const [pgExecutor, mongoExecutor] = await Promise.all([
    queryOne<{ status: string }>(
      'SELECT status FROM service_operators WHERE id = $1 OR operator_id = $1 OR provider_id = $1 LIMIT 1',
      [executorIdStr],
    ),
    db.collection('service_executors').findOne(buildExecutorFilter(executorIdStr), {
      projection: { status: 1, provider_status: 1 },
    }),
  ]);

  const workerStatus = String(
    pgExecutor?.status || mongoExecutor?.provider_status || mongoExecutor?.status || 'active',
  ).toLowerCase();
  if (['inactive', 'deactivated', 'suspended', 'rejected', 'banned', 'blocked'].includes(workerStatus)) {
    throw new AppError(
      403,
      `Your service executor account is currently ${workerStatus}. Operational service actions are disabled.`,
    );
  }
}

export const serviceExecutorService = {
  async listBookings(
    executorIdentifier: string | number,
    params: { status?: string; categories?: string | string[]; subcategories?: string | string[]; search?: string; page: number; limit: number },
  ) {
    const db = getMongoDb();
    const col = db.collection('service_assignments');
    const andConditions: Record<string, unknown>[] = [buildExecutorFilter(executorIdentifier)];

    if (params.status) {
      const normalized = normalizeServiceStatusInput(params.status);
      andConditions.push({
        $or: [{ service_status: normalized }, { assignment_status: normalized }, { status: normalized }],
      });
    }

    const categoriesFilter = parseTaxonomyQueryParam(params.categories).filter((item) => item !== 'All Categories');
    if (categoriesFilter.length > 0) {
      andConditions.push({ categories: { $in: categoriesFilter } });
    }

    const subcategoriesFilter = parseTaxonomyQueryParam(params.subcategories);
    if (subcategoriesFilter.length > 0) {
      andConditions.push({ subcategories: { $in: subcategoriesFilter } });
    }

    if (params.search) {
      const escaped = params.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rx = new RegExp(escaped, 'i');
      andConditions.push({
        $or: [
          { booking_id: rx },
          { service_name: rx },
          { buyer_full_name: rx },
          { buyer_phone_number: rx },
        ],
      });
    }

    const filter = andConditions.length === 1 ? andConditions[0] : { $and: andConditions };
    const skip = (params.page - 1) * params.limit;

    const [total, rows] = await Promise.all([
      col.countDocuments(filter),
      col.find(filter).sort({ assigned_at: -1, created_at: -1 }).skip(skip).limit(params.limit).toArray(),
    ]);

    return {
      bookings: rows.map(mapBookingSummary),
      pagination: {
        page: params.page,
        limit: params.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / params.limit)),
      },
    };
  },

  async getBookingById(executorIdentifier: string | number, bookingId: string) {
    const db = getMongoDb();
    const assignment = await db.collection('service_assignments').findOne({
      $and: [
        buildExecutorFilter(executorIdentifier),
        { $or: [{ booking_id: bookingId }, { requestId: bookingId }, { assignment_id: bookingId }] },
      ],
    });

    if (!assignment) {
      throw new AppError(404, 'Booking not found for this executor.');
    }

    const canonicalBookingId = String(assignment.booking_id || bookingId);
    const liveRes = await buyerInternalClient.getBookingById(canonicalBookingId);
    const liveBooking = liveRes.ok ? liveRes.booking : null;

    return mapBookingDetail(assignment, liveBooking);
  },

  async requestCompletionOtp(executorIdentifier: string | number, bookingId: string) {
    const db = getMongoDb();
    const executorIdStr = String(executorIdentifier).trim();
    await assertExecutorActive(executorIdStr);

    const assignment = await db.collection('service_assignments').findOne({
      $and: [
        buildExecutorFilter(executorIdStr),
        { $or: [{ booking_id: bookingId }, { requestId: bookingId }, { assignment_id: bookingId }] },
      ],
    });

    if (!assignment) {
      throw new AppError(404, 'Booking not found for this executor.');
    }

    const currentStatus = String(assignment.service_status || assignment.assignment_status || 'assigned');
    if (['completed', 'cancelled', 'rejected'].includes(currentStatus)) {
      throw new AppError(400, `Cannot request OTP when service status is "${currentStatus}".`);
    }

    return dispatchCompletionOtp({
      domain: 'service',
      assignment,
      workerId: executorIdStr,
      forceRegenerate: true,
    });
  },

  async updateBookingStatus(
    executorIdentifier: string | number,
    bookingId: string,
    rawNextStatus: string,
    otp?: string,
    notes?: string,
  ) {
    const db = getMongoDb();
    const executorIdStr = String(executorIdentifier).trim();
    const nextStatus = normalizeServiceStatusInput(rawNextStatus);

    await assertExecutorActive(executorIdStr);

    const assignment = await db.collection('service_assignments').findOne({
      $and: [
        buildExecutorFilter(executorIdStr),
        { $or: [{ booking_id: bookingId }, { requestId: bookingId }, { assignment_id: bookingId }] },
      ],
    });

    if (!assignment) {
      throw new AppError(404, 'Booking not found for this executor.');
    }

    const currentStatus = String(assignment.service_status || assignment.assignment_status || 'assigned');
    if (currentStatus === nextStatus) {
      throw new AppError(409, 'Booking is already in that status.');
    }

    const allowed = SERVICE_TRANSITIONS[currentStatus];
    if (allowed && !allowed.includes(nextStatus)) {
      throw new AppError(400, `Invalid status transition from "${currentStatus}" to "${nextStatus}".`);
    }

    let otpVerifiedAt: string | null = null;
    if (nextStatus === 'completed') {
      const verified = await verifyAndConsumeCompletionOtp({
        domain: 'service',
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

    const workSession = {
      ...(assignment.work_session || {}),
    };
    if ((nextStatus === 'accepted' || nextStatus === 'service_started' || nextStatus === 'in_progress') && !workSession.start_time) {
      workSession.start_time = nowIso;
      workSession.is_active = true;
    }
    if (nextStatus === 'paused') {
      workSession.pause_time = nowIso;
      workSession.is_active = false;
    }
    if (nextStatus === 'in_progress' && workSession.pause_time) {
      workSession.resume_time = nowIso;
      workSession.is_active = true;
    }
    if (nextStatus === 'completed') {
      workSession.completion_time = nowIso;
      workSession.is_active = false;
      if (workSession.start_time) {
        const mins = Math.max(1, Math.round((new Date(nowIso).getTime() - new Date(workSession.start_time).getTime()) / 60000));
        workSession.total_duration_minutes = mins;
      }
    }

    const completionProof = {
      ...(assignment.completion_proof || {}),
      otp_required: true,
      ...(otpVerifiedAt ? { otp_confirmed: true } : {}),
    };

    const setFields: Record<string, unknown> = {
      service_status: nextStatus,
      assignment_status: nextStatus,
      status: nextStatus,
      timeline: nextTimeline,
      work_session: workSession,
      completion_proof: completionProof,
      updated_at: nowIso,
      updatedAt: nowIso,
      [`${nextStatus}_at`]: nowIso,
      ...(otpVerifiedAt ? { completion_otp_verified_at: otpVerifiedAt } : {}),
      ...(nextStatus === 'completed' ? { payment_status: 'paid', is_paid: true, completed_at: nowIso } : {}),
    };

    if (notes) {
      setFields.service_notes = notes;
    }

    const updateOp: Record<string, unknown> = { $set: setFields };
    if (otpVerifiedAt) {
      updateOp.$unset = {
        completion_otp_hash: '',
        completion_otp_salt: '',
        service_otp: '',
      };
    }

    await db.collection('service_assignments').updateOne({ _id: assignment._id }, updateOp);

    // Auto-dispatch Buyer Completion OTP when ready for completion (or first entering in_progress if not dispatched)
    if (nextStatus === 'ready_for_completion') {
      await dispatchCompletionOtp({
        domain: 'service',
        assignment,
        workerId: executorIdStr,
        forceRegenerate: false,
      });
    }

    const canonicalBookingId = String(assignment.booking_id || bookingId);
    const workerName = String(assignment.worker_name || 'Service Executor');
    const [syncRes] = await Promise.all([
      buyerInternalClient.updateBookingStatus(
        canonicalBookingId,
        mapServer2BookingPayload(nextStatus, executorIdStr, workerName, notes),
      ),
      sellerInternalClient.syncWorkforceEvent({
        event: 'service_status_updated',
        entity_type: 'booking',
        entity_id: canonicalBookingId,
        assignment_id: String(assignment.assignment_id || ''),
        seller_id: assignment.seller_id ? String(assignment.seller_id) : undefined,
        shop_id: assignment.shop_id ? String(assignment.shop_id) : undefined,
        worker_id: executorIdStr,
        worker_name: workerName,
        status: nextStatus,
        note: notes,
        otp_verified: Boolean(otpVerifiedAt),
      }),
      ...(nextStatus === 'completed'
        ? [
            buyerInternalClient.sendNotification({
              buyer_id: assignment.buyer_id ? String(assignment.buyer_id) : undefined,
              notification_type: 'booking_status',
              actor_id: executorIdStr,
              notification_title: `Service Completed: ${assignment.service_name || canonicalBookingId}`,
              notification_content: `Your service booking has been completed and verified by ${workerName}.`,
              entity_type: 'booking',
              entity_id: canonicalBookingId,
              booking_id: canonicalBookingId,
              agent_id: executorIdStr,
              executor_id: executorIdStr,
              agent_name: workerName,
              service_name: String(assignment.service_name || ''),
            }),
          ]
        : []),
    ]);

    if (nextStatus === 'completed') {
      await db.collection('service_executors').updateOne(buildExecutorFilter(executorIdStr), {
        $inc: {
          completedServices: 1,
          completed_services: 1,
          earnings: Number(assignment.service_fee ?? 0),
          totalEarnings: Number(assignment.service_fee ?? 0),
        },
        $set: { updatedAt: nowIso, updated_at: nowIso },
      });
    }

    const updated = await db.collection('service_assignments').findOne({ _id: assignment._id });
    const detail = mapBookingDetail(updated || { ...assignment, ...setFields }, syncRes.booking);
    return {
      booking: detail,
      timeline: detail.timeline,
    };
  },

  async saveProof(
    executorIdentifier: string | number,
    bookingId: string,
    payload: { beforeImages?: string[]; afterImages?: string[]; otp?: string; signatureName?: string; note?: string },
  ) {
    const db = getMongoDb();
    const executorIdStr = String(executorIdentifier).trim();
    const assignment = await db.collection('service_assignments').findOne({
      $and: [
        buildExecutorFilter(executorIdStr),
        { $or: [{ booking_id: bookingId }, { requestId: bookingId }, { assignment_id: bookingId }] },
      ],
    });

    if (!assignment) {
      throw new AppError(404, 'Booking not found for this executor.');
    }

    if (payload.otp) {
      const assignmentId = String(assignment.assignment_id || assignment.assignmentId || assignment._id);
      const check = verifyCompletionOtp(assignmentId, payload.otp, assignment);
      if (!check.valid) {
        throw new AppError(400, check.message || 'Invalid service OTP provided.');
      }
    }

    const nowIso = new Date().toISOString();
    const existingProof = assignment.completion_proof && typeof assignment.completion_proof === 'object' ? assignment.completion_proof : {};
    const nextProof = {
      before_images: Array.isArray(payload.beforeImages) ? payload.beforeImages : existingProof.before_images || [],
      after_images: Array.isArray(payload.afterImages) ? payload.afterImages : existingProof.after_images || [],
      otp_required: true,
      otp_confirmed: Boolean(existingProof.otp_confirmed),
      signature_name: payload.signatureName || existingProof.signature_name || null,
      note: payload.note || existingProof.note || null,
      submitted_at: nowIso,
    };

    await Promise.all([
      db.collection('service_proofs').insertOne({
        booking_id: String(assignment.booking_id || bookingId),
        assignment_id: String(assignment.assignment_id || ''),
        executor_id: executorIdStr,
        ...nextProof,
        created_at: nowIso,
      }),
      db.collection('service_assignments').updateOne(
        { _id: assignment._id },
        {
          $set: {
            completion_proof: nextProof,
            updated_at: nowIso,
            updatedAt: nowIso,
          },
        },
      ),
    ]);

    const updated = await db.collection('service_assignments').findOne({ _id: assignment._id });
    const detail = mapBookingDetail(updated || { ...assignment, completion_proof: nextProof });
    return { booking: detail, timeline: detail.timeline };
  },

  async saveLocation(
    executorIdentifier: string | number,
    bookingId: string,
    latitude: number,
    longitude: number,
    accuracy?: number,
  ) {
    const db = getMongoDb();
    const executorIdStr = String(executorIdentifier).trim();
    const assignment = await db.collection('service_assignments').findOne({
      $and: [
        buildExecutorFilter(executorIdStr),
        { $or: [{ booking_id: bookingId }, { requestId: bookingId }, { assignment_id: bookingId }] },
      ],
    });

    if (!assignment) {
      throw new AppError(404, 'Booking not found for this executor.');
    }

    await db.collection('service_locations').insertOne({
      employeeId: executorIdStr,
      executor_id: executorIdStr,
      booking_id: String(assignment.booking_id || bookingId),
      assignment_id: String(assignment.assignment_id || ''),
      latitude,
      longitude,
      accuracy_meters: accuracy ?? null,
      recordedAt: new Date().toISOString(),
    });
  },

  async getDashboard(executorIdentifier: string | number) {
    const db = getMongoDb();
    const filter = buildExecutorFilter(executorIdentifier);
    const todayPrefix = new Date().toISOString().slice(0, 10);

    const [allAssignments, execDoc, recent] = await Promise.all([
      db.collection('service_assignments').find(filter).toArray(),
      db.collection('service_executors').findOne(filter, { projection: { provider_rating: 1, customerRating: 1 } }),
      this.listBookings(executorIdentifier, { page: 1, limit: 5 }),
    ]);

    let completedServices = 0;
    let pendingBookings = 0;
    let activeServices = 0;
    let todayBookings = 0;
    let earningsToday = 0;
    let totalMinutes = 0;
    let timedCount = 0;

    for (const a of allAssignments) {
      const st = String(a.service_status || a.assignment_status || '').toLowerCase();
      const created = String(a.assigned_at || a.created_at || '');
      const completedAt = String(a.completed_at || '');

      if (st === 'completed') {
        completedServices += 1;
        if (completedAt.startsWith(todayPrefix)) {
          earningsToday += Number(a.service_fee ?? 0);
        }
        const dur = Number(a.work_session?.total_duration_minutes ?? 0);
        if (dur > 0) {
          totalMinutes += dur;
          timedCount += 1;
        }
      } else if (!['cancelled', 'rejected', 'failed'].includes(st)) {
        pendingBookings += 1;
        if (['in_progress', 'service_started', 'on_the_way', 'reached_location', 'ready_for_completion'].includes(st)) {
          activeServices += 1;
        }
      }

      if (created.startsWith(todayPrefix)) {
        todayBookings += 1;
      }
    }

    const totalAttempts = completedServices + pendingBookings;
    const stats = {
      todayBookings,
      pendingBookings,
      activeServices,
      completedServices,
      earningsToday,
      customerRating: Number(execDoc?.provider_rating ?? execDoc?.customerRating ?? 0),
      completionRate: totalAttempts > 0 ? Math.round((completedServices / totalAttempts) * 100) : 0,
      averageCompletionMinutes: timedCount > 0 ? Math.round(totalMinutes / timedCount) : 0,
    };

    return { stats, activeBookings: recent.bookings };
  },

  async getNotifications(executorIdentifier: string | number) {
    const db = getMongoDb();
    const executorIdStr = String(executorIdentifier).trim();
    const execDoc = await db.collection('service_executors').findOne(buildExecutorFilter(executorIdStr), {
      projection: { shop_id: 1 },
    });
    const shopId = execDoc?.shop_id ? String(execDoc.shop_id).trim() : '';

    const workerMatch: Record<string, unknown> = {
      $or: [
        { employeeId: executorIdStr },
        { employee_id: executorIdStr },
        { executor_id: executorIdStr },
        { provider_id: executorIdStr },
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
      .collection('service_notifications')
      .find(filter)
      .sort({ createdAt: -1, created_at: -1 })
      .limit(50)
      .toArray();

    return {
      notifications: rows.map((r: any) => ({
        id: String(r.notification_id || r._id),
        title: String(r.title || 'Notification'),
        body: String(r.body || ''),
        categories: normalizeCategories(r.categories, ['general']),
        subcategories: normalizeSubcategories(r.subcategories, []),
        severity: (r.severity || 'info') as 'info' | 'warning' | 'urgent',
        createdAt: String(r.createdAt || r.created_at || new Date().toISOString()),
        isRead: Boolean(r.isRead ?? r.is_read ?? false),
      })),
    };
  },

  async getEarnings(executorIdentifier: string | number) {
    const db = getMongoDb();
    const assignments = await db.collection('service_assignments').find(buildExecutorFilter(executorIdentifier)).toArray();
    let total = 0;
    for (const a of assignments) {
      if (String(a.service_status || a.assignment_status || '').toLowerCase() === 'completed') {
        total += Number(a.service_fee ?? 0);
      }
    }
    return { total };
  },

  async getPerformance(executorIdentifier: string | number) {
    const db = getMongoDb();
    const filter = buildExecutorFilter(executorIdentifier);
    const [assignments, execDoc] = await Promise.all([
      db.collection('service_assignments').find(filter).toArray(),
      db.collection('service_executors').findOne(filter, { projection: { provider_rating: 1, customerRating: 1 } }),
    ]);

    const total = assignments.length;
    let completed = 0;
    let failed = 0;
    let totalMinutes = 0;
    let timedCount = 0;
    let totalEarnings = 0;

    for (const a of assignments) {
      const st = String(a.service_status || a.assignment_status || '').toLowerCase();
      if (st === 'completed') {
        completed += 1;
        totalEarnings += Number(a.service_fee ?? 0);
        const dur = Number(a.work_session?.total_duration_minutes ?? 0);
        if (dur > 0) {
          totalMinutes += dur;
          timedCount += 1;
        }
      } else if (st === 'failed') {
        failed += 1;
      }
    }

    return {
      performance: {
        completedServices: completed,
        averageCompletionMinutes: timedCount > 0 ? Math.round(totalMinutes / timedCount) : 0,
        totalEarnings,
        customerRating: Number(execDoc?.provider_rating ?? execDoc?.customerRating ?? 0),
        completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
        successRate: total > 0 ? Math.round((completed / total) * 100) : 0,
        failedServices: failed,
      },
    };
  },

  async getProfile(executorIdentifier: string | number) {
    const db = getMongoDb();
    const executor = await db.collection('service_executors').findOne(buildExecutorFilter(executorIdentifier), {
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

    if (!executor) {
      throw new AppError(404, 'Service executor profile not found.');
    }

    const employeeId = String(executor.employeeId || executor.provider_id || executor.operatorId || executorIdentifier);
    return {
      profile: {
        employee_id: employeeId,
        executor_id: employeeId,
        provider_id: employeeId,
        full_name: String(executor.provider_name || executor.fullName || executor.name || ''),
        email: String(executor.provider_email || executor.email || ''),
        phone: String(executor.provider_phone_number || executor.phone || ''),
        shop_id: String(executor.shop_id || ''),
        shop_name: String(executor.shop_name || ''),
        city: String(executor.city || ''),
        state: String(executor.state || ''),
        address: String(executor.address || ''),
        status: String(executor.provider_status || executor.status || 'active'),
        is_available: Boolean(executor.online ?? true),
        categories: normalizeCategories(executor.categories, ['general']),
        subcategories: normalizeSubcategories(executor.subcategories, []),
        experience_years: Number(executor.provider_experience ?? executor.experienceYears ?? 0),
        skills: normalizeStringList(executor.skills),
        assigned_regions: normalizeStringList(executor.assignedRegions),
        completed_tasks: Number(executor.completedServices ?? executor.completed_services ?? 0),
        rating: Number(executor.provider_rating ?? executor.customerRating ?? 0),
        account_activated_at: executor.accountActivatedAt || executor.createdAt || null,
      },
    };
  },

  async updateProfile(
    executorIdentifier: string | number,
    payload: { is_available?: boolean; city?: string; state?: string; skills?: string | string[] },
  ) {
    const db = getMongoDb();
    const filter = buildExecutorFilter(executorIdentifier);
    const nowIso = new Date().toISOString();
    const updates: Record<string, unknown> = { updatedAt: nowIso, updated_at: nowIso };

    if (payload.is_available !== undefined) {
      updates.online = Boolean(payload.is_available);
      updates.provider_is_available = Boolean(payload.is_available);
    }
    if (payload.city !== undefined) updates.city = payload.city.trim();
    if (payload.state !== undefined) updates.state = payload.state.trim();
    if (payload.skills !== undefined) updates.skills = normalizeStringList(payload.skills);

    await db.collection('service_executors').updateOne(filter, { $set: updates });
    return this.getProfile(executorIdentifier);
  },
};
