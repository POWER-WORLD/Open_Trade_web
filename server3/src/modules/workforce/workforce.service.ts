import crypto from 'node:crypto';
import { getMongoDb } from '../../database/mongodb';
import { pool } from '../../db/pool';
import { logger } from '../../config/logger';
import { AppError } from '../../utils/appError';
import { hashPassword } from '../../utils/password';
import { generateSecureTempPassword } from '../../utils/completionOtp';
import { normalizeCategories, normalizeSubcategories, parseTaxonomyQueryParam } from '../../utils/taxonomy';
import { buyerInternalClient, sellerInternalClient } from '../../services/buyerClient';
import {
  buildApplicationStatusFilter,
  cleanText,
  computeAuthoritativeTrustScore,
  escapeRegex,
  isVerificationChecklistComplete,
  isWorkerEligibleForAssignment,
  normalizeApplicationStatus,
  normalizeStringList,
  resolveCanonicalApplicationStatus,
  type CanonicalApplicationStatus,
  type WorkforceRole,
} from '../../utils/workforceStatus';

interface RoleConfig {
  role: WorkforceRole;
  workerType: 'delivery' | 'service';
  idPrefix: 'DLV' | 'EXE';
  appCollection: string;
  workerCollection: string;
  assignmentCollection: string;
  activityCollection: string;
  notificationCollection: string;
  pgTable: 'delivery_agents' | 'service_operators';
  pgIdColumn: 'agent_id' | 'operator_id';
  statusField: 'delivery_status' | 'provider_status';
  idAliases: string[];
  completedStatuses: string[];
  failedStatuses: string[];
}

const ROLE_CONFIGS: Record<WorkforceRole, RoleConfig> = {
  'delivery-agent': {
    role: 'delivery-agent',
    workerType: 'delivery',
    idPrefix: 'DLV',
    appCollection: 'delivery_agent_applications',
    workerCollection: 'delivery_agents',
    assignmentCollection: 'delivery_assignments',
    activityCollection: 'delivery_activity_logs',
    notificationCollection: 'delivery_notifications',
    pgTable: 'delivery_agents',
    pgIdColumn: 'agent_id',
    statusField: 'delivery_status',
    idAliases: ['deliver_agent_id', 'delivery_id', 'employeeId', 'employee_id', 'agentId', 'agent_id'],
    completedStatuses: ['delivered', 'completed'],
    failedStatuses: ['failed', 'rejected', 'cancelled'],
  },
  'service-executor': {
    role: 'service-executor',
    workerType: 'service',
    idPrefix: 'EXE',
    appCollection: 'service_executor_applications',
    workerCollection: 'service_executors',
    assignmentCollection: 'service_assignments',
    activityCollection: 'service_activity_logs',
    notificationCollection: 'service_notifications',
    pgTable: 'service_operators',
    pgIdColumn: 'operator_id',
    statusField: 'provider_status',
    idAliases: ['executor_id', 'provider_id', 'operatorId', 'operator_id', 'employeeId', 'employee_id'],
    completedStatuses: ['completed'],
    failedStatuses: ['failed', 'rejected', 'cancelled'],
  },
};

const WORKER_LIST_PROJECTION = {
  passwordHash: 0,
  password_hash: 0,
  hashedPassword: 0,
  password: 0,
  temporaryPassword: 0,
  tempPasswordHash: 0,
  consumedTempPasswordHash: 0,
};

const APP_LIST_PROJECTION = {
  temporaryPassword: 0,
  tempPasswordHash: 0,
};

function parsePagination(query: Record<string, unknown>, defaultLimit = 20, maxLimit = 200) {
  const rawPage = Number(query.page ?? 1);
  const rawLimit = Number(query.limit ?? defaultLimit);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(Math.floor(rawLimit), maxLimit) : defaultLimit;
  return { page, limit, skip: (page - 1) * limit };
}

function buildPaginationMeta(total: number, page: number, limit: number) {
  return {
    total,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

function buildShopFilter(shopId: string): Record<string, unknown> | null {
  const cleanShop = cleanText(shopId);
  if (!cleanShop) return null;
  return { $or: [{ shop_id: cleanShop }, { 'draft.shop_id': cleanShop }] };
}

function buildWorkerIdFilter(cfg: RoleConfig, employeeId: string): Record<string, unknown> {
  const cleanId = cleanText(employeeId);
  return {
    $or: cfg.idAliases.map((field) => ({ [field]: cleanId })),
  };
}

function formatAssignmentAddress(value: unknown): string {
  if (!value) return '';
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const direct = cleanText(obj.address || obj.address_line_1 || obj.street);
    const cityStatePin = [cleanText(obj.city), cleanText(obj.state), cleanText(obj.pincode || obj.postal_code || obj.address_pin_code)]
      .filter(Boolean)
      .join(', ');
    if (direct && cityStatePin) return `${direct}, ${cityStatePin}`;
    if (direct) return direct;
    return [cleanText(obj.label), cleanText(obj.landmark), cityStatePin, cleanText(obj.country)]
      .filter(Boolean)
      .join(', ');
  }
  return '';
}

function publicApplication(doc: Record<string, any>, role: WorkforceRole) {
  const draft = doc?.draft && typeof doc.draft === 'object' && !Array.isArray(doc.draft) ? doc.draft : {};
  const fullName = cleanText(
    doc.delivery_full_name || doc.provider_name || doc.fullName || draft.fullName || draft.delivery_full_name,
  );
  const email = cleanText(doc.delivery_email || doc.provider_email || doc.email || draft.email || draft.delivery_email);
  const phone = cleanText(
    doc.delivery_phone_number || doc.provider_phone_number || doc.phone || draft.phone || draft.delivery_phone_number,
  );
  const canonicalStatus = resolveCanonicalApplicationStatus(doc);
  const uploads = Array.isArray(doc.uploads)
    ? doc.uploads
    : Array.isArray(draft.uploads)
      ? draft.uploads
      : [];
  const addressLine = cleanText(doc.address_line_1 || doc.address || draft.address_line_1 || draft.address);
  const trustScore = computeAuthoritativeTrustScore({ ...doc, uploads });
  const employeeId = cleanText(doc.employeeId || doc.employee_id || doc.delivery_id || doc.provider_id) || null;
  const vehicleType = cleanText(doc.delivery_vehicle_type || draft.delivery_vehicle_type || draft.vehicleType);
  const vehicleNumber = cleanText(doc.delivery_vehicle_number || draft.delivery_vehicle_number || draft.vehicleNumber);

  return {
    applicationId: String(doc.applicationId || doc.applicationNumber || doc._id),
    role,
    employeeId,
    delivery_id: role === 'delivery-agent' ? employeeId : undefined,
    provider_id: role === 'service-executor' ? employeeId : undefined,
    fullName,
    delivery_full_name: fullName,
    provider_name: role === 'service-executor' ? fullName : undefined,
    email,
    delivery_email: email,
    provider_email: role === 'service-executor' ? email : undefined,
    phone,
    delivery_phone_number: phone,
    provider_phone_number: role === 'service-executor' ? phone : undefined,
    delivery_vehicle_type: vehicleType,
    delivery_vehicle_number: vehicleNumber,
    vehicleType,
    vehicleNumber,
    status: canonicalStatus,
    delivery_status: role === 'delivery-agent' ? canonicalStatus : undefined,
    provider_status: role === 'service-executor' ? canonicalStatus : undefined,
    shop_id: cleanText(doc.shop_id || draft.shop_id),
    shop_name: cleanText(doc.shop_name || draft.shop_name),
    seller_id: cleanText(doc.seller_id || draft.seller_id),
    address_line_1: addressLine,
    address: addressLine,
    city: cleanText(doc.city || draft.city),
    state: cleanText(doc.state || draft.state),
    country: cleanText(doc.country || draft.country),
    address_pin_code: cleanText(doc.address_pin_code || draft.address_pin_code || draft.pincode),
    activatedAt: doc.activatedAt ?? null,
    rejectionReason: doc.rejectionReason ?? null,
    reviewNotes: doc.reviewNotes ?? null,
    resubmissionRequiredFor: Array.isArray(doc.resubmissionRequiredFor) ? doc.resubmissionRequiredFor : [],
    verificationChecklist: doc.verificationChecklist || null,
    trust_score: trustScore,
    trustScore,
    test_unverified_override: Boolean(doc.test_unverified_override),
    override_reason: doc.override_reason ?? null,
    verification_status: doc.verification_status ?? null,
    compensationRate: doc.compensationRate ?? null,
    verifiedBy: doc.verifiedBy ?? null,
    mustChangePassword: doc.mustChangePassword ?? doc.must_change_password ?? false,
    tempPasswordUsed: doc.tempPasswordUsed ?? false,
    categories: normalizeCategories(doc.categories ?? draft.categories, ['general']),
    subcategories: normalizeSubcategories(doc.subcategories ?? draft.subcategories, []),
    experienceYears: Number(doc.experienceYears ?? draft.experienceYears ?? draft.yearsOfExperience ?? 0),
    skills: cleanText(doc.skills || draft.skills),
    certifications: doc.certifications ?? draft.certifications ?? [],
    documents: Array.isArray(doc.documents) ? doc.documents : Array.isArray(draft.documents) ? draft.documents : [],
    portfolio: Array.isArray(doc.portfolio) ? doc.portfolio : Array.isArray(draft.portfolio) ? draft.portfolio : [],
    emergencyContact: doc.emergencyContact ?? draft.emergencyContact ?? null,
    preferredZones: normalizeStringList(doc.preferredZones ?? doc.preferredDeliveryZones ?? draft.preferredZones ?? draft.preferredDeliveryZones ?? draft.preferredWorkingZones),
    uploads,
    submittedAt: String(doc.submittedAt || doc.createdAt || new Date().toISOString()),
    updatedAt: String(doc.updatedAt || doc.submittedAt || new Date().toISOString()),
    draft,
  };
}

function publicWorker(doc: Record<string, any>, role: WorkforceRole) {
  if (role === 'delivery-agent') {
    const id = cleanText(doc.deliver_agent_id || doc.delivery_id || doc.employeeId || doc.agent_id);
    const fullName = cleanText(doc.deliver_agent_full_name || doc.delivery_full_name || doc.fullName || doc.name);
    const email = cleanText(doc.deliver_agent_email || doc.delivery_email || doc.email);
    const phone = cleanText(doc.deliver_agent_phone || doc.delivery_phone_number || doc.phone);
    const vehicleType = cleanText(doc.deliver_agent_vehicle_type || doc.delivery_vehicle_type || doc.vehicleType);
    const vehicleNumber = cleanText(doc.deliver_agent_vehicle_number || doc.delivery_vehicle_number || doc.vehicleNumber);
    const status = cleanText(doc.deliver_agent_status || doc.delivery_status || doc.status || 'active') || 'active';
    const rating = Number(doc.deliver_agent_rating ?? doc.delivery_rating ?? doc.customerRating ?? doc.rating ?? 0);
    const completedDeliveries = Number(doc.completedDeliveries ?? doc.completed_deliveries ?? 0);
    const failedDeliveries = Number(doc.failedDeliveries ?? doc.failed_deliveries ?? 0);
    const total = completedDeliveries + failedDeliveries;
    const completionRate = Number(doc.deliveryCompletionRate ?? (total > 0 ? Math.round((completedDeliveries / total) * 100) : 0));

    return {
      _id: String(doc._id || id),
      employeeId: id,
      deliver_agent_id: id,
      delivery_id: id,
      deliver_agent_full_name: fullName,
      delivery_full_name: fullName,
      fullName,
      name: fullName,
      deliver_agent_email: email,
      delivery_email: email,
      email,
      deliver_agent_phone: phone,
      delivery_phone_number: phone,
      phone,
      deliver_agent_vehicle_type: vehicleType,
      delivery_vehicle_type: vehicleType,
      deliver_agent_vehicle_number: vehicleNumber,
      delivery_vehicle_number: vehicleNumber,
      deliver_agent_status: status,
      delivery_status: status,
      status,
      deliver_agent_rating: rating,
      delivery_rating: rating,
      completed_deliveries: completedDeliveries,
      completedDeliveries,
      failed_deliveries: failedDeliveries,
      failedDeliveries,
      delivery_completion_rate: completionRate,
      deliveryCompletionRate: completionRate,
      assigned_regions: normalizeStringList(doc.assignedRegions),
      assignedRegions: normalizeStringList(doc.assignedRegions),
      shop_id: cleanText(doc.shop_id),
      shop_name: cleanText(doc.shop_name),
      seller_id: cleanText(doc.seller_id),
      city: cleanText(doc.city),
      state: cleanText(doc.state),
      address: cleanText(doc.address),
      verification_status: cleanText(doc.verification_status || 'verified'),
      mustChangePassword: Boolean(doc.mustChangePassword ?? doc.must_change_password),
      tempPasswordUsed: Boolean(doc.tempPasswordUsed),
      online: Boolean(doc.online ?? doc.delivery_is_available),
      accountActivatedAt: doc.accountActivatedAt ?? null,
      lastLoginAt: doc.lastLoginAt ?? null,
    };
  }

  const id = cleanText(doc.provider_id || doc.executor_id || doc.operatorId || doc.employeeId);
  const fullName = cleanText(doc.provider_name || doc.fullName || doc.name);
  const email = cleanText(doc.provider_email || doc.email);
  const phone = cleanText(doc.provider_phone_number || doc.phone);
  const status = cleanText(doc.provider_status || doc.status || 'active') || 'active';
  const rating = Number(doc.provider_rating ?? doc.customerRating ?? doc.rating ?? 0);
  const experience = Number(doc.provider_experience ?? doc.experienceYears ?? 0);
  const completedServices = Number(doc.completedServices ?? doc.completed_services ?? 0);

  return {
    _id: String(doc._id || id),
    employeeId: id,
    provider_id: id,
    executor_id: id,
    operatorId: id,
    provider_name: fullName,
    fullName,
    name: fullName,
    provider_email: email,
    email,
    provider_phone_number: phone,
    phone,
    provider_status: status,
    status,
    provider_rating: rating,
    provider_experience: experience,
    experienceYears: experience,
    completed_services: completedServices,
    completedServices,
    categories: normalizeCategories(doc.categories, ['general']),
    subcategories: normalizeSubcategories(doc.subcategories, []),
    assigned_regions: normalizeStringList(doc.assignedRegions),
    assignedRegions: normalizeStringList(doc.assignedRegions),
    shop_id: cleanText(doc.shop_id),
    shop_name: cleanText(doc.shop_name),
    seller_id: cleanText(doc.seller_id),
    city: cleanText(doc.city),
    state: cleanText(doc.state),
    address: cleanText(doc.address),
    verification_status: cleanText(doc.verification_status || 'verified'),
    mustChangePassword: Boolean(doc.mustChangePassword ?? doc.must_change_password),
    tempPasswordUsed: Boolean(doc.tempPasswordUsed),
    online: Boolean(doc.online ?? doc.provider_is_available),
    accountActivatedAt: doc.accountActivatedAt ?? null,
    lastLoginAt: doc.lastLoginAt ?? null,
  };
}

function publicAssignment(doc: Record<string, any>, role: WorkforceRole) {
  const assignment_id = cleanText(doc.assignment_id || doc.assignmentId);
  const assigned_at = cleanText(doc.assigned_at || doc.assignedAt || doc.created_at || doc.createdAt);
  const otpDispatched = Boolean(doc.completion_otp_hash || doc.completion_otp_sent_at);
  const otpVerified = Boolean(doc.completion_otp_verified_at || doc.completion_proof?.otp_confirmed);

  const base = {
    assignment_id,
    assignmentId: assignment_id,
    shop_id: cleanText(doc.shop_id),
    seller_id: cleanText(doc.seller_id),
    worker_name: cleanText(doc.worker_name),
    worker_phone: cleanText(doc.worker_phone),
    buyer_id: cleanText(doc.buyer_id),
    buyer_full_name: cleanText(doc.buyer_full_name || doc.customerName),
    buyer_phone_number: cleanText(doc.buyer_phone_number || doc.customerPhone),
    priority: cleanText(doc.priority || 'medium'),
    otp_dispatched: otpDispatched,
    otp_sent_at: doc.completion_otp_sent_at ?? null,
    otp_expires_at: doc.completion_otp_expires_at ?? null,
    otp_verified: otpVerified,
    otp_verified_at: doc.completion_otp_verified_at ?? null,
    assigned_at,
    assignedAt: assigned_at,
    created_at: cleanText(doc.created_at || doc.createdAt || assigned_at),
    updated_at: cleanText(doc.updated_at || doc.updatedAt || assigned_at),
    timeline: Array.isArray(doc.timeline) ? doc.timeline : [],
  };

  if (role === 'delivery-agent') {
    const deliver_agent_id = cleanText(doc.deliver_agent_id || doc.employee_id || doc.employeeId);
    const assignment_status = cleanText(doc.assignment_status || doc.delivery_status || doc.status || 'assigned');
    return {
      ...base,
      order_id: cleanText(doc.order_id),
      order_number: cleanText(doc.order_number || doc.order_id),
      deliver_agent_id,
      employeeId: deliver_agent_id,
      pickup_address: formatAssignmentAddress(doc.pickup_address || doc.pickupAddress),
      delivery_address: formatAssignmentAddress(doc.delivery_address || doc.deliveryAddress),
      assignment_status,
      delivery_status: assignment_status,
      status: assignment_status,
      is_cod: Boolean(doc.is_cod ?? doc.isCOD),
      cod_amount: Number(doc.cod_amount ?? doc.codAmount ?? 0),
      cod_collected_amount: Number(doc.cod_collected_amount ?? 0),
      order_total_amount: Number(doc.order_total_amount ?? 0),
      order_payment_method: cleanText(doc.order_payment_method || 'cod'),
      delivery_zone: cleanText(doc.delivery_zone),
    };
  }

  const executor_id = cleanText(doc.executor_id || doc.employee_id || doc.employeeId || doc.provider_id);
  const assignment_status = cleanText(doc.assignment_status || doc.service_status || doc.status || 'assigned');
  return {
    ...base,
    booking_id: cleanText(doc.booking_id || doc.requestId),
    requestId: cleanText(doc.booking_id || doc.requestId),
    executor_id,
    employeeId: executor_id,
    service_id: cleanText(doc.service_id),
    service_name: cleanText(doc.service_name || doc.serviceSummary),
    service_address: formatAssignmentAddress(doc.service_address || doc.serviceLocation),
    service_fee: Number(doc.service_fee ?? doc.serviceFee ?? 0),
    is_paid: Boolean(doc.is_paid ?? doc.isPaid),
    payment_status: cleanText(doc.payment_status || 'pending'),
    booking_date: doc.booking_date ?? null,
    time_slot: cleanText(doc.time_slot),
    assignment_status,
    service_status: assignment_status,
    status: assignment_status,
  };
}

async function generateUniqueWorkerId(cfg: RoleConfig): Promise<string> {
  const db = getMongoDb();
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const prefix = `${cfg.idPrefix}-${stamp}`;

  for (let attempt = 0; attempt < 25; attempt += 1) {
    const suffix = String(crypto.randomInt(1000, 10000));
    const candidate = `${prefix}-${suffix}`;
    const [pgExisting, mongoWorker, mongoApp] = await Promise.all([
      pool
        .query(`SELECT 1 FROM ${cfg.pgTable} WHERE ${cfg.pgIdColumn} = $1 LIMIT 1`, [candidate])
        .then((r) => r.rows.length > 0)
        .catch(() => false),
      db
        .collection(cfg.workerCollection)
        .findOne(buildWorkerIdFilter(cfg, candidate), { projection: { _id: 1 } }),
      db
        .collection(cfg.appCollection)
        .findOne({ employeeId: candidate }, { projection: { _id: 1 } }),
    ]);

    if (!pgExisting && !mongoWorker && !mongoApp) {
      return candidate;
    }
  }

  return `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

async function syncWorkerToPostgres(
  cfg: RoleConfig,
  params: {
    workerId: string;
    name: string;
    email: string;
    phone: string;
    passwordHash?: string;
    status: string;
  },
) {
  const { workerId, name, email, phone, passwordHash, status } = params;
  const uuid = crypto.randomUUID();

  if (cfg.role === 'delivery-agent') {
    const existing = await pool.query(
      `SELECT id, agent_id FROM delivery_agents WHERE agent_id = $1 OR delivery_id = $1 OR LOWER(email) = LOWER($2) LIMIT 1`,
      [workerId, email],
    );
    if (existing.rows.length > 0) {
      const existingRow = existing.rows[0];
      if (existingRow.agent_id && existingRow.agent_id !== workerId) {
        throw new AppError(409, `A delivery agent with email ${email} already exists (${existingRow.agent_id}).`);
      }
      await pool.query(
        `UPDATE delivery_agents
         SET name = $1, delivery_full_name = $1, email = $2, delivery_email = $2, phone = $3, delivery_phone_number = $3,
             status = $4, delivery_status = $4
             ${passwordHash ? ', password_hash = $6, delivery_password_hash = $6' : ''}
         WHERE id = $5`,
        passwordHash
          ? [name, email, phone, status, existingRow.id, passwordHash]
          : [name, email, phone, status, existingRow.id],
      );
    } else {
      await pool.query(
        `INSERT INTO delivery_agents (id, agent_id, delivery_id, name, delivery_full_name, email, delivery_email, phone, delivery_phone_number, password_hash, delivery_password_hash, status, delivery_status, created_at)
         VALUES ($1, $2, $2, $3, $3, $4, $4, $5, $5, $6, $6, $7, $7, NOW())`,
        [uuid, workerId, name, email, phone, passwordHash || '', status],
      );
    }
    return;
  }

  const existing = await pool.query(
    `SELECT id, operator_id FROM service_operators WHERE operator_id = $1 OR provider_id = $1 OR LOWER(email) = LOWER($2) LIMIT 1`,
    [workerId, email],
  );
  if (existing.rows.length > 0) {
    const existingRow = existing.rows[0];
    if (existingRow.operator_id && existingRow.operator_id !== workerId) {
      throw new AppError(409, `A service executor with email ${email} already exists (${existingRow.operator_id}).`);
    }
    await pool.query(
      `UPDATE service_operators
       SET name = $1, provider_name = $1, email = $2, provider_email = $2, phone = $3, provider_phone_number = $3,
           status = $4, provider_status = $4
           ${passwordHash ? ', password_hash = $6' : ''}
       WHERE id = $5`,
      passwordHash
        ? [name, email, phone, status, existingRow.id, passwordHash]
        : [name, email, phone, status, existingRow.id],
    );
  } else {
    await pool.query(
      `INSERT INTO service_operators (id, operator_id, provider_id, name, provider_name, email, provider_email, phone, provider_phone_number, password_hash, status, provider_status, created_at)
       VALUES ($1, $2, $2, $3, $3, $4, $4, $5, $5, $6, $7, $7, NOW())`,
      [uuid, workerId, name, email, phone, passwordHash || '', status],
    );
  }
}

export const workforceService = {
  async listApplications(role: WorkforceRole, query: Record<string, unknown>, shopId: string) {
    const cfg = ROLE_CONFIGS[role];
    const db = getMongoDb();
    const collection = db.collection(cfg.appCollection);
    const { page, limit, skip } = parsePagination(query, 20, 200);

    const baseAnd: Record<string, unknown>[] = [];
    const shopFilter = buildShopFilter(shopId);
    if (shopFilter) baseAnd.push(shopFilter);

    const city = cleanText(query.city);
    if (city) baseAnd.push({ city: new RegExp(escapeRegex(city), 'i') });

    const vehicleType = cleanText(query.delivery_vehicle_type);
    if (vehicleType && role === 'delivery-agent') {
      const rx = new RegExp(escapeRegex(vehicleType), 'i');
      baseAnd.push({ $or: [{ delivery_vehicle_type: rx }, { 'draft.delivery_vehicle_type': rx }] });
    }

    const categories = parseTaxonomyQueryParam(query.categories as string | string[] | undefined);
    if (categories.length > 0 && role === 'service-executor') {
      baseAnd.push({ $or: [{ categories: { $in: categories } }, { 'draft.categories': { $in: categories } }] });
    }

    const q = cleanText(query.q || query.search);
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      baseAnd.push({
        $or: [
          { fullName: rx },
          { delivery_full_name: rx },
          { provider_name: rx },
          { email: rx },
          { delivery_email: rx },
          { provider_email: rx },
          { phone: rx },
          { delivery_phone_number: rx },
          { provider_phone_number: rx },
          { applicationId: rx },
        ],
      });
    }

    const statusFilter = buildApplicationStatusFilter(query.status);
    const listAnd = statusFilter ? [...baseAnd, statusFilter] : baseAnd;
    const listQuery = listAnd.length > 0 ? { $and: listAnd } : {};
    const countsBaseQuery = shopFilter ? shopFilter : {};

    const [total, rawDocs, allForCounts] = await Promise.all([
      collection.countDocuments(listQuery),
      collection
        .find(listQuery, { projection: APP_LIST_PROJECTION })
        .sort({ submittedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
      collection
        .find(countsBaseQuery, {
          projection: {
            status: 1,
            delivery_status: 1,
            provider_status: 1,
            employeeId: 1,
            activatedAt: 1,
          },
        })
        .toArray(),
    ]);

    const counts: Record<'all' | CanonicalApplicationStatus, number> = {
      all: allForCounts.length,
      pending: 0,
      under_review: 0,
      resubmission_required: 0,
      approved: 0,
      rejected: 0,
    };
    for (const doc of allForCounts) {
      const st = resolveCanonicalApplicationStatus(doc);
      counts[st] += 1;
    }

    return {
      applications: rawDocs.map((doc) => publicApplication(doc, role)),
      ...buildPaginationMeta(total, page, limit),
      counts,
    };
  },

  async getApplicationById(role: WorkforceRole, applicationId: string, shopId?: string) {
    const cfg = ROLE_CONFIGS[role];
    const db = getMongoDb();
    const doc = await db.collection(cfg.appCollection).findOne(
      { $or: [{ applicationId }, { applicationNumber: applicationId }] },
      { projection: APP_LIST_PROJECTION },
    );
    if (!doc) {
      throw new AppError(404, 'Application not found.');
    }
    const appShopId = cleanText(doc.shop_id || doc.draft?.shop_id);
    if (shopId && appShopId && appShopId !== shopId) {
      throw new AppError(403, 'Forbidden: application belongs to another shop.');
    }
    return publicApplication(doc, role);
  },

  async createApplication(role: WorkforceRole, body: Record<string, unknown>) {
    const cfg = ROLE_CONFIGS[role];
    const db = getMongoDb();
    const applicationId = cleanText(
      body.applicationId || body.applicationNumber || `${cfg.idPrefix}-APP-${Date.now()}`,
    );
    const now = new Date().toISOString();
    const uploads = Array.isArray(body.uploads) && body.uploads.length > 0
      ? body.uploads
      : Array.isArray(body.documents)
        ? body.documents
        : [];
    const addressLine = cleanText(body.address_line_1 || body.address);

    const baseDoc: Record<string, unknown> = {
      applicationId,
      role,
      fullName: cleanText(body.fullName || body.delivery_full_name || body.provider_name),
      phone: cleanText(body.phone || body.delivery_phone_number || body.provider_phone_number),
      email: cleanText(body.email || body.delivery_email || body.provider_email).toLowerCase(),
      shop_id: cleanText(body.shop_id),
      shop_name: cleanText(body.shop_name || body.shopName),
      seller_id: cleanText(body.seller_id),
      address_line_1: addressLine,
      address: addressLine,
      city: cleanText(body.city),
      state: cleanText(body.state),
      country: cleanText(body.country || 'India'),
      address_pin_code: cleanText(body.address_pin_code || body.pincode),
      delivery_vehicle_type: cleanText(body.delivery_vehicle_type || body.vehicleType),
      delivery_vehicle_number: cleanText(body.delivery_vehicle_number || body.vehicleNumber),
      skills: cleanText(body.skills),
      yearsOfExperience: body.yearsOfExperience ?? body.experienceYears ?? 0,
      certifications: body.certifications ?? [],
      categories: normalizeCategories(body.categories, ['general']),
      subcategories: normalizeSubcategories(body.subcategories, []),
      status: 'pending',
      ...(role === 'delivery-agent' ? { delivery_status: 'pending' } : { provider_status: 'pending' }),
      submittedAt: now,
      updatedAt: now,
      uploads,
      documents: Array.isArray(body.documents) ? body.documents : uploads,
      draft: body,
    };

    const trustScore = computeAuthoritativeTrustScore(baseDoc);
    const document = {
      ...baseDoc,
      trust_score: trustScore,
      trustScore,
    };

    await db.collection(cfg.appCollection).updateOne({ applicationId }, { $set: document }, { upsert: true });
    return publicApplication(document, role);
  },

  async approveApplication(role: WorkforceRole, applicationId: string, body: Record<string, unknown>, shopId?: string) {
    const cfg = ROLE_CONFIGS[role];
    const db = getMongoDb();
    const appCollection = db.collection(cfg.appCollection);

    const application = await appCollection.findOne({
      $or: [{ applicationId }, { applicationNumber: applicationId }],
    });
    if (!application) {
      throw new AppError(404, 'Application not found.');
    }

    const appShopId = cleanText(application.shop_id || application.draft?.shop_id);
    if (shopId && appShopId && appShopId !== shopId) {
      throw new AppError(403, 'Forbidden: application belongs to another shop.');
    }

    const currentStatus = resolveCanonicalApplicationStatus(application);
    if (currentStatus === 'approved' && application.employeeId) {
      throw new AppError(409, `Application ${application.applicationId} is already approved (${application.employeeId}).`);
    }
    if (currentStatus === 'rejected') {
      throw new AppError(400, `Application ${application.applicationId} was rejected and cannot be approved directly.`);
    }

    const uploads = Array.isArray(application.uploads)
      ? application.uploads
      : Array.isArray(application.draft?.uploads)
        ? application.draft.uploads
        : [];
    const documents = Array.isArray(application.documents) ? application.documents : [];
    const hasDocuments = uploads.length > 0 || documents.length > 0;

    const rawChecklist = (body.verification_checklist || body.verificationChecklist || {}) as Record<string, unknown>;
    const checklistComplete = isVerificationChecklistComplete(rawChecklist, role);
    const testUnverifiedOverride = Boolean(body.test_unverified_override);
    const overrideReason = cleanText(body.override_reason);

    if ((!hasDocuments || !checklistComplete) && !testUnverifiedOverride) {
      const missingParts: string[] = [];
      if (!hasDocuments) missingParts.push('supporting documents');
      if (!checklistComplete) missingParts.push('100% due-diligence checklist completion');
      throw new AppError(
        400,
        `Standard approval blocked: ${missingParts.join(' and ')} required. Use explicit test_unverified_override with override_reason for QA test accounts.`,
      );
    }

    if (testUnverifiedOverride && overrideReason.length < 3) {
      throw new AppError(400, 'override_reason is required when test_unverified_override is enabled.');
    }

    const requestedTempPassword = cleanText(body.temporary_password || body.tempPassword || body.password);
    if (requestedTempPassword && requestedTempPassword.length < 6) {
      throw new AppError(400, 'temporary_password must be at least 6 characters.');
    }

    const plainTempPassword = requestedTempPassword || generateSecureTempPassword();
    const [employeeId, tempPasswordHash] = await Promise.all([
      generateUniqueWorkerId(cfg),
      hashPassword(plainTempPassword),
    ]);

    const resolvedName = cleanText(
      application.delivery_full_name || application.provider_name || application.fullName || application.draft?.fullName,
    );
    const resolvedEmail = cleanText(
      application.delivery_email || application.provider_email || application.email || application.draft?.email,
    ).toLowerCase();
    const resolvedPhone = cleanText(
      application.delivery_phone_number || application.provider_phone_number || application.phone || application.draft?.phone,
    );
    const resolvedShopId = cleanText(application.shop_id || application.draft?.shop_id || body.shop_id || shopId);
    const resolvedShopName = cleanText(application.shop_name || application.draft?.shop_name || body.shop_name);
    const resolvedSellerId = cleanText(application.seller_id || application.draft?.seller_id || body.seller_id);
    const resolvedVehicleType = cleanText(
      application.delivery_vehicle_type || application.draft?.delivery_vehicle_type || body.delivery_vehicle_type,
    ) || 'motorcycle';
    const resolvedVehicleNumber = cleanText(
      application.delivery_vehicle_number || application.draft?.delivery_vehicle_number || body.delivery_vehicle_number,
    );
    const regions = normalizeStringList(body.assigned_regions || body.assignedRegions || body.assignedZones);
    const categories = normalizeCategories(body.categories ?? application.categories ?? application.draft?.categories, ['general']);
    const subcategories = normalizeSubcategories(body.subcategories ?? application.subcategories ?? application.draft?.subcategories, []);
    const authoritativeTrustScore = computeAuthoritativeTrustScore({ ...application, uploads });
    const verificationStatus = testUnverifiedOverride ? 'unverified_qa_override' : 'verified';
    const reviewerId = cleanText(body.seller_id || body.admin_id || 'seller');
    const nowIso = new Date().toISOString();

    await syncWorkerToPostgres(cfg, {
      workerId: employeeId,
      name: resolvedName,
      email: resolvedEmail,
      phone: resolvedPhone,
      passwordHash: tempPasswordHash,
      status: 'active',
    });

    const workerProfile: Record<string, unknown> = {
      ...(role === 'delivery-agent'
        ? {
            deliver_agent_id: employeeId,
            delivery_id: employeeId,
            agent_id: employeeId,
            deliver_agent_full_name: resolvedName,
            delivery_full_name: resolvedName,
            deliver_agent_email: resolvedEmail,
            delivery_email: resolvedEmail,
            deliver_agent_phone: resolvedPhone,
            delivery_phone_number: resolvedPhone,
            deliver_agent_vehicle_type: resolvedVehicleType,
            delivery_vehicle_type: resolvedVehicleType,
            deliver_agent_vehicle_number: resolvedVehicleNumber,
            delivery_vehicle_number: resolvedVehicleNumber,
            deliver_agent_status: 'active',
            delivery_status: 'active',
            deliver_agent_rating: 0,
            delivery_rating: 0,
          }
        : {
            provider_id: employeeId,
            executor_id: employeeId,
            operatorId: employeeId,
            provider_name: resolvedName,
            provider_email: resolvedEmail,
            provider_phone_number: resolvedPhone,
            provider_status: 'active',
            provider_rating: 0,
            skills: cleanText(application.skills || application.draft?.skills),
            provider_experience: Number(application.experienceYears ?? application.draft?.yearsOfExperience ?? 0),
          }),
      employeeId,
      fullName: resolvedName,
      name: resolvedName,
      email: resolvedEmail,
      phone: resolvedPhone,
      shop_id: resolvedShopId,
      shop_name: resolvedShopName,
      seller_id: resolvedSellerId,
      address: cleanText(application.address_line_1 || application.address || application.draft?.address_line_1),
      city: cleanText(application.city || application.draft?.city),
      state: cleanText(application.state || application.draft?.state),
      status: 'active',
      verification_status: verificationStatus,
      test_unverified_override: testUnverifiedOverride,
      override_reason: testUnverifiedOverride ? overrideReason : null,
      override_at: testUnverifiedOverride ? nowIso : null,
      accountActivatedAt: nowIso,
      lastLoginAt: null,
      online: false,
      must_change_password: true,
      mustChangePassword: true,
      isTemporaryPassword: true,
      tempPasswordHash,
      tempPasswordUsed: false,
      tempPasswordUsedAt: null,
      tempPasswordUsedCount: 0,
      tempPasswordIssuedAt: nowIso,
      assignedRegions: regions,
      categories,
      subcategories,
      completedDeliveries: 0,
      failedDeliveries: 0,
      customerRating: 0,
      deliveryCompletionRate: 0,
      totalCODCollected: 0,
      totalEarnings: 0,
      completedServices: 0,
      earnings: 0,
      rating: 0,
      updatedAt: nowIso,
    };

    await Promise.all([
      db.collection(cfg.workerCollection).updateOne(
        { $or: [{ employeeId }, { email: resolvedEmail }] },
        {
          $set: workerProfile,
          $unset: {
            temporaryPassword: '',
            passwordHash: '',
            password_hash: '',
            hashedPassword: '',
            password: '',
            consumedTempPasswordHash: '',
          },
          $setOnInsert: { createdAt: nowIso },
        },
        { upsert: true },
      ),
      appCollection.updateOne(
        { _id: application._id },
        {
          $set: {
            status: 'approved',
            delivery_status: 'approved',
            provider_status: 'approved',
            employeeId,
            ...(role === 'delivery-agent' ? { delivery_id: employeeId } : { provider_id: employeeId }),
            activatedAt: nowIso,
            must_change_password: true,
            mustChangePassword: true,
            isTemporaryPassword: true,
            tempPasswordUsed: false,
            tempPasswordUsedCount: 0,
            reviewNotes: cleanText(body.review_notes || body.reviewNotes || body.notes),
            verificationChecklist: rawChecklist,
            trust_score: authoritativeTrustScore,
            trustScore: authoritativeTrustScore,
            verification_status: verificationStatus,
            test_unverified_override: testUnverifiedOverride,
            override_reason: testUnverifiedOverride ? overrideReason : null,
            override_at: testUnverifiedOverride ? nowIso : null,
            compensationRate: body.compensation_rate ?? body.compensationRate ?? null,
            verifiedBy: reviewerId,
            reviewedAt: nowIso,
            updatedAt: nowIso,
          },
          $unset: {
            temporaryPassword: '',
            tempPasswordHash: '',
          },
        },
      ),
      db.collection(cfg.activityCollection).insertOne({
        applicationId: application.applicationId,
        employeeId,
        action: testUnverifiedOverride ? 'qa_unverified_override_approval' : 'application_approved',
        admin_id: reviewerId,
        details: {
          assignedRegions: regions,
          categories,
          subcategories,
          verification_status: verificationStatus,
          test_unverified_override: testUnverifiedOverride,
        },
        createdAt: nowIso,
      }),
      db.collection(cfg.notificationCollection).insertOne({
        notification_id: `${cfg.idPrefix}-NTF-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
        employeeId,
        employee_id: employeeId,
        ...(role === 'delivery-agent' ? { deliver_agent_id: employeeId } : { executor_id: employeeId }),
        shop_id: resolvedShopId,
        title: 'Account approved',
        body: `Your workforce account has been activated. Employee ID: ${employeeId}`,
        categories: ['approval'],
        subcategories: [],
        severity: 'info',
        isRead: false,
        is_read: false,
        createdAt: nowIso,
        created_at: nowIso,
      }),
    ]);

    return {
      applicationId: application.applicationId,
      application_id: application.applicationId,
      employeeId,
      employee_id: employeeId,
      ...(role === 'delivery-agent' ? { deliver_agent_id: employeeId } : { executor_id: employeeId }),
      fullName: resolvedName,
      email: resolvedEmail,
      shop_name: resolvedShopName,
      role,
      status: 'approved',
      temporaryPassword: plainTempPassword,
      temporary_password: plainTempPassword,
      mustChangePassword: true,
      must_change_password: true,
      tempPasswordUsed: false,
      temp_password_used: false,
      verification_status: verificationStatus,
      test_unverified_override: testUnverifiedOverride,
      trust_score: authoritativeTrustScore,
    };
  },

  async updateApplicationDecision(
    role: WorkforceRole,
    applicationId: string,
    decision: 'reject' | 'resubmission' | 'under_review',
    body: Record<string, unknown>,
    shopId?: string,
  ) {
    const cfg = ROLE_CONFIGS[role];
    const db = getMongoDb();
    const collection = db.collection(cfg.appCollection);

    const application = await collection.findOne({
      $or: [{ applicationId }, { applicationNumber: applicationId }],
    });
    if (!application) {
      throw new AppError(404, 'Application not found.');
    }

    const appShopId = cleanText(application.shop_id || application.draft?.shop_id);
    if (shopId && appShopId && appShopId !== shopId) {
      throw new AppError(403, 'Forbidden: application belongs to another shop.');
    }

    const currentStatus = resolveCanonicalApplicationStatus(application);
    if (currentStatus === 'approved') {
      throw new AppError(409, 'Cannot change status of an already approved application.');
    }

    const isResubmission = decision === 'resubmission' || Boolean(body.isResubmission || body.resubmissionRequiredFor);
    const nextStatus: CanonicalApplicationStatus =
      decision === 'under_review'
        ? 'under_review'
        : isResubmission
          ? 'resubmission_required'
          : 'rejected';
    const resubmissionRequiredFor = normalizeStringList(body.resubmissionRequiredFor || body.defectiveDocuments);
    const reason = cleanText(
      body.reason ||
        body.rejectionReason ||
        body.reviewNotes ||
        (nextStatus === 'resubmission_required'
          ? 'Resubmission requested by shop owner'
          : nextStatus === 'under_review'
            ? 'Application moved to under review'
            : 'Application rejected'),
    );
    const reviewerId = cleanText(body.seller_id || body.admin_id || 'seller');
    const nowIso = new Date().toISOString();

    await Promise.all([
      collection.updateOne(
        { _id: application._id },
        {
          $set: {
            status: nextStatus,
            delivery_status: nextStatus,
            provider_status: nextStatus,
            ...(nextStatus === 'rejected' ? { rejectionReason: reason } : {}),
            ...(nextStatus === 'resubmission_required' ? { resubmissionRequiredFor, rejectionReason: reason } : {}),
            reviewNotes: cleanText(body.reviewNotes || reason),
            reviewedBy: reviewerId,
            verifiedBy: reviewerId,
            reviewedAt: nowIso,
            updatedAt: nowIso,
          },
        },
      ),
      db.collection(cfg.activityCollection).insertOne({
        applicationId: application.applicationId,
        action: `application_${nextStatus}`,
        admin_id: reviewerId,
        details: { reason, resubmissionRequiredFor },
        createdAt: nowIso,
      }),
    ]);

    return {
      applicationId: application.applicationId,
      status: nextStatus,
      reason,
      resubmissionRequiredFor,
    };
  },

  async listWorkers(role: WorkforceRole, query: Record<string, unknown>, shopId: string) {
    const cfg = ROLE_CONFIGS[role];
    const db = getMongoDb();
    const { page, limit, skip } = parsePagination(query, 20, 200);

    const andConditions: Record<string, unknown>[] = [];
    const cleanShop = cleanText(shopId);
    if (cleanShop) {
      andConditions.push({ shop_id: cleanShop });
    }

    const status = cleanText(query.status);
    if (status && status.toLowerCase() !== 'all') {
      const rx = new RegExp(`^${escapeRegex(status)}$`, 'i');
      andConditions.push({ $or: [{ [cfg.statusField]: rx }, { status: rx }] });
    }

    const region = cleanText(query.region);
    if (region) {
      andConditions.push({ assignedRegions: { $regex: `^${escapeRegex(region)}$`, $options: 'i' } });
    }

    const categories = parseTaxonomyQueryParam(query.categories as string | string[] | undefined);
    if (categories.length > 0 && role === 'service-executor') {
      andConditions.push({ categories: { $in: categories } });
    }

    const q = cleanText(query.q || query.search);
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      andConditions.push({
        $or: [
          { employeeId: rx },
          { delivery_id: rx },
          { deliver_agent_id: rx },
          { provider_id: rx },
          { executor_id: rx },
          { fullName: rx },
          { delivery_full_name: rx },
          { provider_name: rx },
          { name: rx },
          { email: rx },
          { delivery_email: rx },
          { provider_email: rx },
          { phone: rx },
          { delivery_phone_number: rx },
          { provider_phone_number: rx },
          { city: rx },
        ],
      });
    }

    const filter = andConditions.length > 0 ? { $and: andConditions } : {};
    const collection = db.collection(cfg.workerCollection);

    const [total, docs] = await Promise.all([
      collection.countDocuments(filter),
      collection
        .find(filter, { projection: WORKER_LIST_PROJECTION })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
    ]);

    const mapped = docs.map((doc) => publicWorker(doc, role));
    return {
      ...(role === 'delivery-agent' ? { agents: mapped } : { executors: mapped }),
      ...buildPaginationMeta(total, page, limit),
    };
  },

  async getWorkerById(role: WorkforceRole, employeeId: string, shopId?: string) {
    const cfg = ROLE_CONFIGS[role];
    const db = getMongoDb();
    const doc = await db.collection(cfg.workerCollection).findOne(
      buildWorkerIdFilter(cfg, employeeId),
      { projection: WORKER_LIST_PROJECTION },
    );
    if (!doc) {
      throw new AppError(404, `${role === 'delivery-agent' ? 'Delivery agent' : 'Service executor'} not found.`);
    }
    const workerShop = cleanText(doc.shop_id);
    if (shopId && workerShop && workerShop !== shopId) {
      throw new AppError(403, 'Forbidden: worker belongs to another shop.');
    }
    return publicWorker(doc, role);
  },

  async updateWorkerStatus(
    role: WorkforceRole,
    employeeId: string,
    body: Record<string, unknown>,
    forcedStatus?: string,
    shopId?: string,
  ) {
    const cfg = ROLE_CONFIGS[role];
    const db = getMongoDb();
    const collection = db.collection(cfg.workerCollection);
    const worker = await collection.findOne(buildWorkerIdFilter(cfg, employeeId));

    if (!worker) {
      throw new AppError(404, `${role === 'delivery-agent' ? 'Delivery agent' : 'Service executor'} not found.`);
    }
    const workerShop = cleanText(worker.shop_id);
    if (shopId && workerShop && workerShop !== shopId) {
      throw new AppError(403, 'Forbidden: worker belongs to another shop.');
    }

    const canonicalId = cleanText(worker.employeeId || worker.delivery_id || worker.provider_id || employeeId);
    const previousStatus = cleanText(worker[cfg.statusField] || worker.status || 'active') || 'active';
    const nextStatus = cleanText(forcedStatus || body.status || body[cfg.statusField] || body.newStatus || body.action || previousStatus).toLowerCase();
    const reviewerId = cleanText(body.seller_id || body.admin_id || 'seller');
    const reason = cleanText(body.reason || body.statusReason || body.reviewNotes || body.notes || `Status changed to ${nextStatus}`);
    const nowIso = new Date().toISOString();

    const updateFields: Record<string, unknown> = {
      updatedAt: nowIso,
      status: nextStatus,
      [cfg.statusField]: nextStatus,
      ...(role === 'delivery-agent' ? { deliver_agent_status: nextStatus } : {}),
      ...(nextStatus !== 'active' ? { online: false, delivery_is_available: false, provider_is_available: false } : {}),
      ...(nextStatus !== previousStatus
        ? { previousStatus, statusChangedAt: nowIso, statusReason: reason, suspendedBy: reviewerId }
        : {}),
    };

    if (body.assignedRegions !== undefined || body.assigned_regions !== undefined) {
      updateFields.assignedRegions = normalizeStringList(body.assignedRegions ?? body.assigned_regions);
    }
    if (body.categories !== undefined && role === 'service-executor') {
      updateFields.categories = normalizeCategories(body.categories, ['general']);
    }
    if (body.subcategories !== undefined && role === 'service-executor') {
      updateFields.subcategories = normalizeSubcategories(body.subcategories, []);
    }

    await Promise.all([
      pool
        .query(
          `UPDATE ${cfg.pgTable} SET status = $1, ${cfg.statusField} = $1 WHERE ${cfg.pgIdColumn} = $2`,
          [nextStatus, canonicalId],
        )
        .catch((err) => logger.warn({ canonicalId, err: err?.message }, '[workforceService] PG status sync warning')),
      collection.updateOne({ _id: worker._id }, { $set: updateFields }),
      db.collection(cfg.activityCollection).insertOne({
        employeeId: canonicalId,
        action: nextStatus !== previousStatus ? 'worker_status_changed' : 'profile_update',
        admin_id: reviewerId,
        details: { previousStatus, status: nextStatus, reason },
        createdAt: nowIso,
      }),
    ]);

    const updated = await collection.findOne({ _id: worker._id }, { projection: WORKER_LIST_PROJECTION });
    return publicWorker(updated || { ...worker, ...updateFields }, role);
  },

  async reissueTempPassword(
    role: WorkforceRole,
    employeeId: string,
    body: Record<string, unknown>,
    shopId?: string,
  ) {
    const cfg = ROLE_CONFIGS[role];
    const db = getMongoDb();
    const collection = db.collection(cfg.workerCollection);
    const worker = await collection.findOne(buildWorkerIdFilter(cfg, employeeId));

    if (!worker) {
      throw new AppError(404, `${role === 'delivery-agent' ? 'Delivery agent' : 'Service executor'} not found.`);
    }
    const workerShop = cleanText(worker.shop_id);
    if (shopId && workerShop && workerShop !== shopId) {
      throw new AppError(403, 'Forbidden: worker belongs to another shop.');
    }

    const canonicalId = cleanText(worker.employeeId || worker.delivery_id || worker.provider_id || employeeId);
    const requestedPassword = cleanText(body.newPassword || body.temporary_password || body.tempPassword || body.password);
    if (requestedPassword && requestedPassword.length < 6) {
      throw new AppError(400, 'Temporary password must be at least 6 characters.');
    }

    const plainTempPassword = requestedPassword || generateSecureTempPassword();
    const tempPasswordHash = await hashPassword(plainTempPassword);
    const nowIso = new Date().toISOString();
    const reviewerId = cleanText(body.seller_id || body.admin_id || 'seller');

    await Promise.all([
      pool.query(
        cfg.role === 'delivery-agent'
          ? `UPDATE delivery_agents SET password_hash = $1, delivery_password_hash = $1 WHERE agent_id = $2 OR delivery_id = $2`
          : `UPDATE service_operators SET password_hash = $1 WHERE operator_id = $2 OR provider_id = $2`,
        [tempPasswordHash, canonicalId],
      ),
      collection.updateOne(
        { _id: worker._id },
        {
          $set: {
            mustChangePassword: true,
            must_change_password: true,
            isTemporaryPassword: true,
            tempPasswordHash,
            tempPasswordUsed: false,
            tempPasswordUsedAt: null,
            tempPasswordUsedCount: 0,
            tempPasswordIssuedAt: nowIso,
            updatedAt: nowIso,
          },
          $unset: {
            temporaryPassword: '',
            consumedTempPasswordHash: '',
            passwordHash: '',
            password_hash: '',
            hashedPassword: '',
            password: '',
          },
        },
      ),
      db.collection(cfg.appCollection).updateOne(
        { employeeId: canonicalId },
        {
          $set: {
            mustChangePassword: true,
            must_change_password: true,
            isTemporaryPassword: true,
            tempPasswordUsed: false,
            updatedAt: nowIso,
          },
          $unset: { temporaryPassword: '', tempPasswordHash: '' },
        },
      ),
      db.collection(cfg.activityCollection).insertOne({
        employeeId: canonicalId,
        action: 'temp_password_reissued',
        admin_id: reviewerId,
        details: { issuedAt: nowIso },
        createdAt: nowIso,
      }),
    ]);

    return {
      employeeId: canonicalId,
      employee_id: canonicalId,
      fullName: cleanText(worker.deliver_agent_full_name || worker.delivery_full_name || worker.provider_name || worker.fullName || worker.name),
      email: cleanText(worker.deliver_agent_email || worker.delivery_email || worker.provider_email || worker.email),
      shop_name: cleanText(worker.shop_name),
      role,
      temporaryPassword: plainTempPassword,
      temporary_password: plainTempPassword,
      mustChangePassword: true,
      must_change_password: true,
      tempPasswordUsed: false,
      temp_password_used: false,
    };
  },

  async listAssignments(role: WorkforceRole, query: Record<string, unknown>, shopId: string) {
    const cfg = ROLE_CONFIGS[role];
    const db = getMongoDb();
    const { page, limit, skip } = parsePagination(query, 25, 200);

    const andConditions: Record<string, unknown>[] = [];
    const cleanShop = cleanText(shopId);
    if (cleanShop) andConditions.push({ shop_id: cleanShop });

    const employeeId = cleanText(query.employeeId || query.employee_id || query.deliver_agent_id || query.executor_id);
    if (employeeId) {
      andConditions.push({
        $or: [
          { deliver_agent_id: employeeId },
          { executor_id: employeeId },
          { employee_id: employeeId },
          { employeeId },
          { provider_id: employeeId },
        ],
      });
    }

    const status = cleanText(query.status);
    if (status && status.toLowerCase() !== 'all') {
      andConditions.push({
        $or: [
          { assignment_status: status },
          { delivery_status: status },
          { service_status: status },
          { status },
        ],
      });
    }

    const q = cleanText(query.q || query.search);
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      andConditions.push({
        $or: [
          { assignment_id: rx },
          { assignmentId: rx },
          { order_id: rx },
          { order_number: rx },
          { booking_id: rx },
          { service_name: rx },
          { worker_name: rx },
          { buyer_full_name: rx },
          { buyer_phone_number: rx },
        ],
      });
    }

    const filter = andConditions.length > 0 ? { $and: andConditions } : {};
    const collection = db.collection(cfg.assignmentCollection);
    const [total, rawDocs] = await Promise.all([
      collection.countDocuments(filter),
      collection
        .find(filter, { projection: { completion_otp_hash: 0, completion_otp_salt: 0, delivery_otp: 0, service_otp: 0 } })
        .sort({ assigned_at: -1, assignedAt: -1, created_at: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
    ]);

    return {
      assignments: rawDocs.map((doc) => publicAssignment(doc, role)),
      ...buildPaginationMeta(total, page, limit),
    };
  },

  async createDeliveryAssignment(body: Record<string, unknown>) {
    const cfg = ROLE_CONFIGS['delivery-agent'];
    const db = getMongoDb();
    const order_id = cleanText(body.order_id);
    const deliver_agent_id = cleanText(body.deliver_agent_id || body.delivery_id || body.employee_id || body.employeeId);
    const requestedShopId = cleanText(body.shop_id);
    const requestedSellerId = cleanText(body.seller_id);

    if (!order_id || !deliver_agent_id) {
      throw new AppError(400, 'order_id and deliver_agent_id are required.');
    }

    const agent = await db.collection(cfg.workerCollection).findOne(buildWorkerIdFilter(cfg, deliver_agent_id));
    if (!agent) {
      throw new AppError(404, `Delivery agent ${deliver_agent_id} was not found.`);
    }

    const eligibility = isWorkerEligibleForAssignment(agent);
    if (!eligibility.ok) {
      throw new AppError(400, `Cannot create delivery assignment: ${eligibility.reason}`);
    }

    const agentShopId = cleanText(agent.shop_id);
    if (requestedShopId && agentShopId && agentShopId !== requestedShopId) {
      throw new AppError(403, 'Delivery agent does not belong to this shop.');
    }

    const orderRes = await buyerInternalClient.getOrderById(order_id);
    if (!orderRes.ok || !orderRes.order) {
      throw new AppError(orderRes.status === 404 ? 404 : 502, orderRes.message || `Order ${order_id} could not be fetched from buyer service.`);
    }

    const order = orderRes.order;
    const orderShopId = cleanText(order.shop_id);
    const orderSellerId = cleanText(order.seller_id);
    if (
      (requestedShopId || requestedSellerId) &&
      orderShopId !== requestedShopId &&
      orderSellerId !== requestedSellerId &&
      orderSellerId !== requestedShopId &&
      orderShopId !== requestedSellerId
    ) {
      throw new AppError(403, 'Forbidden: Order does not belong to this shop.');
    }

    const canonicalOrderId = cleanText(order.order_id || order_id);
    const canonicalAgentId = cleanText(agent.deliver_agent_id || agent.delivery_id || agent.employeeId || deliver_agent_id);
    const workerName = cleanText(agent.deliver_agent_full_name || agent.delivery_full_name || agent.fullName || agent.name || 'Delivery Agent');
    const workerPhone = cleanText(agent.deliver_agent_phone || agent.delivery_phone_number || agent.phone);

    const existingActive = await db.collection(cfg.assignmentCollection).findOne({
      order_id: canonicalOrderId,
      assignment_status: { $nin: ['rejected', 'cancelled', 'failed', 'reassigned'] },
    });

    if (existingActive) {
      if (cleanText(existingActive.deliver_agent_id || existingActive.employeeId) === canonicalAgentId) {
        return { assignment: publicAssignment(existingActive, 'delivery-agent'), alreadyActive: true };
      }
      throw new AppError(
        409,
        `Order ${canonicalOrderId} is already assigned to delivery agent ${existingActive.deliver_agent_id || existingActive.employeeId}.`,
      );
    }

    const resolvedShopId = orderShopId || requestedShopId || agentShopId;
    const resolvedSellerId = orderSellerId || requestedSellerId || cleanText(agent.seller_id);
    const sellerLookup = resolvedShopId || resolvedSellerId
      ? await sellerInternalClient.getSellerOrShop(resolvedShopId || resolvedSellerId)
      : { shop: null, seller: null };
    const shopDoc = sellerLookup.shop;
    const sellerDoc = sellerLookup.seller;

    const pickup_address = shopDoc
      ? {
          label: cleanText(shopDoc.shop_name || 'Merchant Store'),
          address: [
            shopDoc.shop_address || shopDoc.store_address?.address_line_1 || '',
            shopDoc.shop_city || shopDoc.store_address?.city || '',
            shopDoc.shop_state || shopDoc.store_address?.state || '',
            shopDoc.shop_pin_code || shopDoc.store_address?.address_pin_code || '',
          ]
            .filter(Boolean)
            .join(', '),
        }
      : { label: 'Merchant Store', address: 'Merchant Pickup Hub' };

    const paymentMethod = cleanText(order.order_payment_method || 'cod').toLowerCase();
    const isCod = paymentMethod === 'cod';
    const orderTotalAmount = Number(order.order_total_amount ?? 0);
    const codAmount = isCod && cleanText(order.order_payment_status || '').toLowerCase() !== 'paid' ? orderTotalAmount : 0;
    const nowIso = new Date().toISOString();
    const dateStamp = nowIso.slice(0, 10).replace(/-/g, '');
    const assignment_id = `DLV-ASG-${dateStamp}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const assignmentDoc = {
      assignment_id,
      assignmentId: assignment_id,
      order_id: canonicalOrderId,
      order_number: cleanText(order.order_number || canonicalOrderId),
      deliver_agent_id: canonicalAgentId,
      employee_id: canonicalAgentId,
      employeeId: canonicalAgentId,
      worker_name: workerName,
      worker_phone: workerPhone,
      shop_id: resolvedShopId,
      seller_id: resolvedSellerId,
      seller_name: cleanText(shopDoc?.shop_name || sellerDoc?.seller_full_name || 'Merchant'),
      seller_phone: cleanText(shopDoc?.business_phone || shopDoc?.shop_phone_number || sellerDoc?.seller_phone_number),
      buyer_id: cleanText(order.buyer_id),
      buyer_full_name: cleanText(order.buyer_full_name || order.buyer_name || 'Customer'),
      buyer_email: cleanText(order.buyer_email),
      buyer_phone_number: cleanText(order.buyer_phone_number || order.buyer_phone),
      pickup_address,
      delivery_address: order.order_shipping_address || {},
      order_total_amount: orderTotalAmount,
      order_currency: 'INR',
      order_payment_method: paymentMethod,
      order_payment_status: cleanText(order.order_payment_status || 'pending'),
      is_cod: isCod,
      cod_amount: codAmount,
      cod_collected_amount: 0,
      cod_settlement_status: isCod ? 'pending' : 'not_applicable',
      assignment_status: 'assigned',
      delivery_status: 'assigned',
      status: 'assigned',
      items: Array.isArray(order.order_items) ? order.order_items : [],
      priority: cleanText(body.priority || 'medium').toLowerCase(),
      delivery_zone: cleanText(body.delivery_zone),
      workload_notes: cleanText(body.workload_notes || body.notes),
      estimated_delivery_time: cleanText(body.estimated_delivery_time),
      timeline: [
        {
          status: 'assigned',
          label: 'assigned',
          timestamp: nowIso,
          completed: true,
          note: `Assigned to ${workerName} (${canonicalAgentId})`,
        },
      ],
      proof: {
        delivery_proof_image_url: null,
        signature_name: null,
        delivery_proof_notes: null,
      },
      assigned_at: nowIso,
      assignedAt: nowIso,
      created_at: nowIso,
      createdAt: nowIso,
      updated_at: nowIso,
      updatedAt: nowIso,
    };

    await db.collection(cfg.assignmentCollection).insertOne(assignmentDoc);

    await Promise.allSettled([
      buyerInternalClient.updateOrderStatus(canonicalOrderId, {
        delivery_id: canonicalAgentId,
        order_shipping_status: 'assigned',
        actor_type: 'seller',
        changed_by: resolvedSellerId || 'seller',
        agent_name: workerName,
        message: `Delivery assigned to ${workerName} (${canonicalAgentId}).`,
      }),
      sellerInternalClient.syncWorkforceEvent({
        event: 'assignment_created',
        entity_type: 'order',
        entity_id: canonicalOrderId,
        assignment_id,
        seller_id: resolvedSellerId,
        shop_id: resolvedShopId,
        worker_id: canonicalAgentId,
        worker_name: workerName,
        status: 'assigned',
      }),
      db.collection(cfg.notificationCollection).insertOne({
        notification_id: `DLV-NTF-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
        employeeId: canonicalAgentId,
        employee_id: canonicalAgentId,
        deliver_agent_id: canonicalAgentId,
        shop_id: resolvedShopId,
        order_id: canonicalOrderId,
        assignment_id,
        title: 'New delivery assigned',
        body: `Order ${assignmentDoc.order_number} from ${assignmentDoc.seller_name} is assigned to you.`,
        categories: ['assignment'],
        subcategories: [],
        severity: 'info',
        isRead: false,
        is_read: false,
        createdAt: nowIso,
        created_at: nowIso,
      }),
    ]);

    return { assignment: publicAssignment(assignmentDoc, 'delivery-agent'), alreadyActive: false };
  },

  async createServiceAssignment(body: Record<string, unknown>) {
    const cfg = ROLE_CONFIGS['service-executor'];
    const db = getMongoDb();
    const booking_id = cleanText(body.booking_id || body.requestId);
    const executor_id = cleanText(
      body.executor_id || body.provider_id || body.employee_id || body.employeeId || body.operatorId,
    );
    const requestedShopId = cleanText(body.shop_id);
    const requestedSellerId = cleanText(body.seller_id);

    if (!booking_id || !executor_id) {
      throw new AppError(400, 'booking_id and executor_id are required.');
    }

    const executor = await db.collection(cfg.workerCollection).findOne(buildWorkerIdFilter(cfg, executor_id));
    if (!executor) {
      throw new AppError(404, `Service executor ${executor_id} was not found.`);
    }

    const eligibility = isWorkerEligibleForAssignment(executor);
    if (!eligibility.ok) {
      throw new AppError(400, `Cannot create service assignment: ${eligibility.reason}`);
    }

    const execShopId = cleanText(executor.shop_id);
    if (requestedShopId && execShopId && execShopId !== requestedShopId) {
      throw new AppError(403, 'Service executor does not belong to this shop.');
    }

    const bookingRes = await buyerInternalClient.getBookingById(booking_id);
    if (!bookingRes.ok || !bookingRes.booking) {
      throw new AppError(bookingRes.status === 404 ? 404 : 502, bookingRes.message || `Booking ${booking_id} could not be fetched from buyer service.`);
    }

    const booking = bookingRes.booking;
    const bookingProviderId = cleanText(booking.provider_id);
    if (
      (requestedShopId || requestedSellerId) &&
      bookingProviderId !== requestedShopId &&
      bookingProviderId !== requestedSellerId
    ) {
      throw new AppError(403, 'Forbidden: Booking does not belong to this shop.');
    }

    const canonicalExecutorId = cleanText(executor.employeeId || executor.provider_id || executor.operatorId || executor_id);
    const workerName = cleanText(executor.provider_name || executor.fullName || executor.name || 'Service Executor');
    const workerPhone = cleanText(executor.provider_phone_number || executor.phone);

    const existingActive = await db.collection(cfg.assignmentCollection).findOne({
      booking_id,
      assignment_status: { $nin: ['rejected', 'cancelled', 'failed', 'reassigned'] },
    });

    if (existingActive) {
      if (cleanText(existingActive.executor_id || existingActive.employeeId) === canonicalExecutorId) {
        return { assignment: publicAssignment(existingActive, 'service-executor'), alreadyActive: true };
      }
      throw new AppError(
        409,
        `Booking ${booking_id} is already assigned to executor ${existingActive.executor_id || existingActive.employeeId}.`,
      );
    }

    const resolvedShopId = requestedShopId || bookingProviderId || execShopId;
    const resolvedSellerId = requestedSellerId || cleanText(executor.seller_id);
    const sellerLookup = resolvedShopId || resolvedSellerId
      ? await sellerInternalClient.getSellerOrShop(resolvedShopId || resolvedSellerId)
      : { shop: null, seller: null };
    const shopDoc = sellerLookup.shop;
    const sellerDoc = sellerLookup.seller;

    const nowIso = new Date().toISOString();
    const dateStamp = nowIso.slice(0, 10).replace(/-/g, '');
    const assignment_id = `SRV-ASG-${dateStamp}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const serviceFee = Number(booking.price ?? 0);
    const paymentStatus = cleanText(booking.payment_status || 'pending').toLowerCase();
    const isPaid = paymentStatus === 'paid';
    const serviceAddressText = cleanText(
      booking.service_address?.address ||
        booking.service_address?.address_line_1 ||
        booking.buyer_address ||
        'Customer Service Location',
    );

    const assignmentDoc = {
      assignment_id,
      assignmentId: assignment_id,
      booking_id,
      requestId: booking_id,
      executor_id: canonicalExecutorId,
      provider_id: canonicalExecutorId,
      employee_id: canonicalExecutorId,
      employeeId: canonicalExecutorId,
      worker_name: workerName,
      worker_phone: workerPhone,
      shop_id: resolvedShopId,
      seller_id: resolvedSellerId,
      provider_shop_name: cleanText(shopDoc?.shop_name || sellerDoc?.seller_full_name || 'Service Provider'),
      provider_shop_phone: cleanText(shopDoc?.business_phone || shopDoc?.shop_phone_number || sellerDoc?.seller_phone_number),
      service_id: cleanText(booking.service_id),
      service_name: cleanText(booking.service_name || booking.service_id || 'Service'),
      categories: normalizeCategories(executor.categories, ['general']),
      subcategories: normalizeSubcategories(executor.subcategories, []),
      buyer_id: cleanText(booking.buyer_id),
      buyer_full_name: cleanText(booking.buyer_full_name || 'Customer'),
      buyer_email: cleanText(booking.buyer_email),
      buyer_phone_number: cleanText(booking.buyer_phone_number),
      service_address: {
        label: 'Service Location',
        address: serviceAddressText,
      },
      booking_date: booking.booking_date,
      time_slot: cleanText(booking.time_slot),
      service_fee: serviceFee,
      currency: 'INR',
      payment_status: paymentStatus,
      is_paid: isPaid,
      assignment_status: 'assigned',
      service_status: 'assigned',
      status: 'assigned',
      priority: cleanText(body.priority || 'medium').toLowerCase(),
      service_notes: cleanText(body.service_notes || body.notes || booking.notes),
      timeline: [
        {
          status: 'assigned',
          label: 'assigned',
          timestamp: nowIso,
          completed: true,
          note: `Assigned to ${workerName} (${canonicalExecutorId})`,
        },
      ],
      work_session: {
        start_time: null,
        pause_time: null,
        resume_time: null,
        completion_time: null,
        total_duration_minutes: 0,
        is_active: false,
      },
      completion_proof: {
        before_images: [],
        after_images: [],
        otp_required: true,
        otp_confirmed: false,
        signature_name: null,
        note: null,
      },
      assigned_at: nowIso,
      assignedAt: nowIso,
      created_at: nowIso,
      createdAt: nowIso,
      updated_at: nowIso,
      updatedAt: nowIso,
    };

    await db.collection(cfg.assignmentCollection).insertOne(assignmentDoc);

    await Promise.allSettled([
      buyerInternalClient.updateBookingStatus(booking_id, {
        status: 'executor_assigned',
        completion_status: 'assigned',
        executor_id: canonicalExecutorId,
        executor_name: workerName,
        message: `Service executor ${workerName} (${canonicalExecutorId}) assigned.`,
      }),
      sellerInternalClient.syncWorkforceEvent({
        event: 'assignment_created',
        entity_type: 'booking',
        entity_id: booking_id,
        assignment_id,
        seller_id: resolvedSellerId,
        shop_id: resolvedShopId,
        worker_id: canonicalExecutorId,
        worker_name: workerName,
        status: 'assigned',
      }),
      db.collection(cfg.notificationCollection).insertOne({
        notification_id: `SRV-NTF-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
        employeeId: canonicalExecutorId,
        employee_id: canonicalExecutorId,
        executor_id: canonicalExecutorId,
        shop_id: resolvedShopId,
        booking_id,
        assignment_id,
        title: 'New service booking assigned',
        body: `${assignmentDoc.service_name} (${assignmentDoc.time_slot}) is assigned to you.`,
        categories: ['assignment'],
        subcategories: [],
        severity: 'info',
        isRead: false,
        is_read: false,
        createdAt: nowIso,
        created_at: nowIso,
      }),
    ]);

    return { assignment: publicAssignment(assignmentDoc, 'service-executor'), alreadyActive: false };
  },

  async getAnalytics(role: WorkforceRole, shopId: string) {
    const cfg = ROLE_CONFIGS[role];
    const db = getMongoDb();
    const filter = cleanText(shopId) ? { shop_id: cleanText(shopId) } : {};

    const [workers, assignments] = await Promise.all([
      db.collection(cfg.workerCollection).find(filter, {
        projection: { status: 1, [cfg.statusField]: 1, delivery_rating: 1, provider_rating: 1, customerRating: 1, rating: 1 },
      }).toArray(),
      db.collection(cfg.assignmentCollection).find(filter, {
        projection: {
          assignment_status: 1,
          delivery_status: 1,
          service_status: 1,
          status: 1,
          completion_otp_verified_at: 1,
          completion_proof: 1,
          assigned_at: 1,
          delivered_at: 1,
          completed_at: 1,
          work_session: 1,
        },
      }).toArray(),
    ]);

    const total_workers = workers.length;
    let active_workers = 0;
    let suspended_workers = 0;
    let ratingSum = 0;
    let ratedCount = 0;

    for (const w of workers) {
      const st = cleanText(w[cfg.statusField] || w.status).toLowerCase();
      if (['active', 'online', 'busy', 'available'].includes(st)) active_workers += 1;
      else if (['suspended', 'blocked', 'inactive', 'deactivated'].includes(st)) suspended_workers += 1;
      const r = Number(w.delivery_rating ?? w.provider_rating ?? w.customerRating ?? w.rating ?? 0);
      if (r > 0) {
        ratingSum += r;
        ratedCount += 1;
      }
    }

    let active_assignments = 0;
    let completed_assignments = 0;
    let failed_assignments = 0;
    let otp_verified_completions = 0;
    let totalMinutes = 0;
    let timedCount = 0;

    for (const a of assignments) {
      const st = cleanText(a.assignment_status || a.delivery_status || a.service_status || a.status).toLowerCase();
      if (cfg.completedStatuses.includes(st)) {
        completed_assignments += 1;
        if (a.completion_otp_verified_at || a.completion_proof?.otp_confirmed) {
          otp_verified_completions += 1;
        }
        const dur = Number(a.work_session?.total_duration_minutes ?? 0);
        if (dur > 0) {
          totalMinutes += dur;
          timedCount += 1;
        } else {
          const startStr = a.assigned_at;
          const endStr = a.delivered_at || a.completed_at;
          if (startStr && endStr) {
            const mins = (new Date(endStr).getTime() - new Date(startStr).getTime()) / 60000;
            if (Number.isFinite(mins) && mins >= 0) {
              totalMinutes += mins;
              timedCount += 1;
            }
          }
        }
      } else if (cfg.failedStatuses.includes(st)) {
        failed_assignments += 1;
      } else {
        active_assignments += 1;
      }
    }

    const totalAssignments = active_assignments + completed_assignments + failed_assignments;
    const finishedAssignments = completed_assignments + failed_assignments;

    return {
      total_workers,
      active_workers,
      suspended_workers,
      active_assignments,
      completed_assignments,
      failed_assignments,
      otp_verified_completions,
      otp_verification_rate:
        completed_assignments > 0 ? Math.round((otp_verified_completions / completed_assignments) * 100) : null,
      avg_completion_minutes: timedCount > 0 ? Math.round(totalMinutes / timedCount) : null,
      utilization_rate: total_workers > 0 ? Math.round((active_workers / total_workers) * 100) : null,
      completion_rate: totalAssignments > 0 ? Math.round((completed_assignments / totalAssignments) * 100) : null,
      reliability_rate: finishedAssignments > 0 ? Math.round((completed_assignments / finishedAssignments) * 100) : null,
      csat_score: ratedCount > 0 ? Number((ratingSum / ratedCount).toFixed(2)) : null,
      status_label: total_workers > 0 || totalAssignments > 0 ? 'operational' : 'no_data',
      totalWorkers: total_workers,
      activeWorkers: active_workers,
      suspendedWorkers: suspended_workers,
      activeAssignments: active_assignments,
      completedAssignments: completed_assignments,
      failedAssignments: failed_assignments,
    };
  },
};
