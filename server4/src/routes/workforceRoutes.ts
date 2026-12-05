import { Router } from 'express';
import crypto from 'crypto';

import prisma from '../database/prisma';
import { getWorkforceDb } from '../database/mongodb';
import { adminAuth } from '../middleware/auth';
import { hashPassword } from '../utils/password';
import { adminSummaryCache, CACHE_KEYS, invalidateAdminSummaryCaches } from '../utils/cache';
import { buildPaginationMeta, escapeRegex, parsePagination } from '../utils/query';
import {
  buildTaxonomyFilterClauses,
  normalizeTaxonomyValues,
  parseTaxonomyFilterParam,
} from '../utils/taxonomy';

const router = Router();

const DELIVERY_APPLICATIONS = 'delivery_agent_applications';
const SERVICE_APPLICATIONS = 'service_executor_applications';
const DELIVERY_WORKERS = 'delivery_agents';
const SERVICE_WORKERS = 'service_executors';
const DELIVERY_ASSIGNMENTS = 'delivery_assignments';
const SERVICE_ASSIGNMENTS = 'service_assignments';
const DELIVERY_ACTIVITY = 'delivery_activity_logs';
const SERVICE_ACTIVITY = 'service_activity_logs';
const DELIVERY_NOTIFICATIONS = 'delivery_notifications';
const SERVICE_NOTIFICATIONS = 'service_notifications';
const DELIVERY_AGENT_SUSPENSIONS = 'delivery_agent_suspensions';
const DELIVERY_AGENT_STATUS_LOGS = 'delivery_agent_status_logs';
const DELIVERY_ASSIGNMENT_LOGS = 'delivery_assignment_logs';
const DELIVERY_COD_SETTLEMENTS = 'delivery_cod_settlements';
const SERVICE_STATUS_LOGS = 'service_status_logs';
const DELIVERY_LOCATIONS = 'delivery_locations';
const SERVICE_LOCATIONS = 'service_locations';
const WORKFORCE_COUNTERS = 'workforce_counters';

const WORKER_LIST_PROJECTION = {
  passwordHash: 0,
  hashedPassword: 0,
  password: 0,
  temporaryPassword: 0,
  deviceHistory: 0,
  passwordResetHistory: 0,
};

function getDb() {
  const db = getWorkforceDb();
  if (!db) {
    const err = new Error('Workforce database connection is unavailable.');
    (err as any).statusCode = 503;
    throw err;
  }
  return db;
}

function clean(value: unknown) {
  return String(value ?? '').trim();
}

function toSuccess(message: string, data: unknown) {
  return { success: true, message, data, error: null };
}

function todayStamp() {
  return new Date().toISOString().slice(0, 10).replace(/-/g, '');
}

async function nextSequenceId(prefix: string, counterKey: string = prefix): Promise<string> {
  try {
    const result = await getDb().collection(WORKFORCE_COUNTERS).findOneAndUpdate(
      { _id: counterKey },
      { $inc: { seq: 1 } },
      { upsert: true, returnDocument: 'after' },
    );
    const seqValue = Number(result?.seq ?? result?.value?.seq ?? 0);
    if (seqValue > 0) {
      return `${prefix}-${todayStamp()}-${String(seqValue).padStart(4, '0')}`;
    }
  } catch {}
  const fallbackSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${todayStamp()}-${fallbackSuffix}`;
}

async function generateUniqueWorkerId(rolePrefix: string, prismaModel: 'deliveryAgent' | 'serviceOperator'): Promise<string> {
  const collectionName = prismaModel === 'deliveryAgent' ? DELIVERY_WORKERS : SERVICE_WORKERS;
  const candidate = await nextSequenceId(rolePrefix, `worker_${rolePrefix}`);
  const idField = prismaModel === 'deliveryAgent' ? 'delivery_id' : 'provider_id';

  try {
    const [existingPg, existingMongo] = await Promise.all([
      (prisma as any)[prismaModel].findFirst({
        where: { [idField]: candidate },
        select: { id: true },
      }),
      getDb().collection(collectionName).findOne(
        { $or: [{ employeeId: candidate }, { [prismaModel === 'deliveryAgent' ? 'delivery_id' : 'operator_id']: candidate }] },
        { projection: { _id: 1 } },
      ),
    ]);
    if (!existingPg && !existingMongo) {
      return candidate;
    }
  } catch {
    return `${rolePrefix}-${todayStamp()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  }

  return `${rolePrefix}-${todayStamp()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function normalizeList(value: unknown) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value.split(',').map((item) => item.trim()).filter(Boolean);
  }
  return [];
}

function normalizeObject(value: unknown) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function publicApplication(document: any) {
  const draft = normalizeObject(document.draft);
  const delivery_full_name = clean(document.delivery_full_name || document.fullName || draft.fullName);
  const delivery_email = clean(document.delivery_email || document.email || draft.email);
  const delivery_phone_number = clean(document.delivery_phone_number || document.phone || draft.phone);
  const delivery_vehicle_type = clean(document.delivery_vehicle_type || draft.delivery_vehicle_type);
  const delivery_vehicle_number = clean(document.delivery_vehicle_number || draft.delivery_vehicle_number);
  const delivery_id = (document.delivery_id || document.employeeId) ?? null;
  const delivery_status = String(document.delivery_status || document.status || 'pending');

  return {
    delivery_id,
    delivery_full_name,
    delivery_email,
    delivery_phone_number,
    delivery_vehicle_type,
    delivery_vehicle_number,
    delivery_status,
    fullName: delivery_full_name,
    email: delivery_email,
    phone: delivery_phone_number,
    status: delivery_status,
    shop_id: clean(document.shop_id || draft.shop_id),
    shop_name: clean(document.shop_name || draft.shop_name),
    seller_id: clean(document.seller_id || draft.seller_id),
    applicationId: String(document.applicationId || document.applicationNumber || document._id),
    role: document.role,
    address: clean(document.address || draft.address),
    city: clean(document.city || draft.city),
    state: clean(document.state || draft.state),
    country: clean(document.country || draft.country),
    address_pin_code: clean(document.address_pin_code || draft.address_pin_code),
    activatedAt: document.activatedAt ?? null,
    rejectionReason: document.rejectionReason ?? null,
    reviewNotes: document.reviewNotes ?? null,
    resubmissionRequiredFor: Array.isArray(document.resubmissionRequiredFor) ? document.resubmissionRequiredFor : [],
    verificationChecklist: document.verificationChecklist || null,
    trustScore: Number(document.trustScore ?? 0),
    compensationRate: document.compensationRate || null,
    verifiedBy: document.verifiedBy || null,
    temporaryPassword: document.temporaryPassword || null,
    categories: normalizeTaxonomyValues(document.categories ?? draft.categories, ['general']),
    subcategories: normalizeTaxonomyValues(document.subcategories ?? draft.subcategories, []),
    experienceYears: Number(document.experienceYears ?? draft.experienceYears ?? draft.yearsOfExperience ?? 0),
    certifications: Array.isArray(document.certifications) ? document.certifications : Array.isArray(draft.certifications) ? draft.certifications : [],
    documents: Array.isArray(document.documents) ? document.documents : Array.isArray(draft.documents) ? draft.documents : [],
    portfolio: Array.isArray(document.portfolio) ? document.portfolio : Array.isArray(draft.portfolio) ? draft.portfolio : [],
    emergencyContact: document.emergencyContact ?? draft.emergencyContact ?? null,
    preferredZones: normalizeList(document.preferredZones ?? draft.preferredZones),
    uploads: Array.isArray(document.uploads) ? document.uploads : [],
    submittedAt: String(document.submittedAt || document.createdAt || new Date().toISOString()),
    updatedAt: String(document.updatedAt || document.submittedAt || new Date().toISOString()),
    draft: document.draft || document,
  };
}

function deliveryWorker(document: any, profile: any = {}) {
  const delivery_id = String(profile.delivery_id || document.delivery_id || profile.employeeId || document.employeeId || '');
  const delivery_full_name = String(profile.delivery_full_name || document.delivery_full_name || profile.fullName || document.fullName || profile.name || document.name || '');
  const delivery_email = String(profile.delivery_email || document.delivery_email || profile.email || document.email || '');
  const delivery_phone_number = String(profile.delivery_phone_number || document.delivery_phone_number || profile.phone || document.phone || '');
  const delivery_vehicle_type = String(profile.delivery_vehicle_type || document.delivery_vehicle_type || '');
  const delivery_vehicle_number = String(profile.delivery_vehicle_number || document.delivery_vehicle_number || '');
  const delivery_status = String(profile.delivery_status || document.delivery_status || profile.status || document.status || 'active');
  const delivery_rating = Number(profile.delivery_rating ?? document.delivery_rating ?? document.rating ?? profile.customerRating ?? profile.rating ?? 0);
  const delivery_latitude = profile.delivery_latitude ?? document.delivery_latitude ?? null;
  const delivery_longitude = profile.delivery_longitude ?? document.delivery_longitude ?? null;
  const delivery_is_available = Boolean(profile.delivery_is_available ?? document.delivery_is_available ?? document.isOnline ?? true);

  return {
    _id: String(document._id || profile._id || delivery_id),
    delivery_id,
    employeeId: delivery_id,
    delivery_full_name,
    fullName: delivery_full_name,
    name: delivery_full_name,
    delivery_email,
    email: delivery_email,
    delivery_phone_number,
    phone: delivery_phone_number,
    delivery_vehicle_type,
    delivery_vehicle_number,
    delivery_status,
    status: delivery_status,
    delivery_rating,
    delivery_latitude,
    delivery_longitude,
    delivery_is_available,
    shop_id: String(profile.shop_id || document.shop_id || ''),
    shop_name: String(profile.shop_name || profile.shopName || document.shop_name || document.shopName || ''),
    seller_id: String(profile.seller_id || document.seller_id || ''),
    city: String(profile.city || document.city || ''),
    state: String(profile.state || document.state || ''),
    address: String(profile.address || document.address || ''),
    profileImage: String(profile.profileImage || document.profileImage || ''),
    vehicleModel: String(profile.vehicleModel || document.vehicleModel || ''),
    deliveryType: String(profile.deliveryType || document.deliveryType || ''),
    operationalStatus: String(profile.operationalStatus || document.operationalStatus || ''),
    shiftInfo: profile.shiftInfo ?? document.shiftInfo ?? null,
    currentWorkload: Number(profile.currentWorkload ?? document.currentWorkload ?? 0),
    assignedRegions: normalizeList(profile.assignedRegions || document.assignedRegions),
    completedDeliveries: Number(profile.completedDeliveries ?? document.completedDeliveries ?? document.totalDeliveries ?? 0),
    failedDeliveries: Number(profile.failedDeliveries ?? document.failedDeliveries ?? 0),
    deliveryCompletionRate: Number(profile.deliveryCompletionRate ?? document.deliveryCompletionRate ?? 0),
    totalCODCollected: Number(profile.totalCODCollected ?? document.totalCODCollected ?? 0),
    totalEarnings: Number(profile.totalEarnings ?? document.totalEarnings ?? 0),
    accountActivatedAt: profile.accountActivatedAt ?? document.accountActivatedAt ?? null,
    lastLoginAt: profile.lastLoginAt ?? null,
    lastLogoutAt: profile.lastLogoutAt ?? document.lastLogoutAt ?? null,
    deletedAt: profile.deletedAt ?? document.deletedAt ?? null,
    deletedBy: String(profile.deletedBy || document.deletedBy || ''),
    statusReason: String(profile.statusReason || profile.suspensionReason || document.reason || ''),
    statusNotes: String(profile.statusNotes || ''),
    statusChangedAt: profile.statusChangedAt ?? null,
    suspendedBy: String(profile.suspendedBy || ''),
    previousStatus: String(profile.previousStatus || ''),
    deviceHistory: Array.isArray(profile.deviceHistory) ? profile.deviceHistory : Array.isArray(document.deviceHistory) ? document.deviceHistory : [],
    suspiciousActivities: Array.isArray(profile.suspiciousActivities) ? profile.suspiciousActivities : Array.isArray(document.suspiciousActivities) ? document.suspiciousActivities : [],
    passwordResetHistory: Array.isArray(profile.passwordResetHistory) ? profile.passwordResetHistory : Array.isArray(document.passwordResetHistory) ? document.passwordResetHistory : [],
    online: Boolean(profile.online ?? document.isOnline),
  };
}

function serviceWorker(document: any, profile: any = {}) {
  const provider_id = String(profile.provider_id || document.provider_id || profile.employeeId || document.employeeId || profile.operatorId || document.operatorId || '');
  const provider_name = String(profile.provider_name || document.provider_name || profile.fullName || document.fullName || profile.name || document.name || '');
  const provider_email = String(profile.provider_email || document.provider_email || profile.email || document.email || '');
  const provider_phone_number = String(profile.provider_phone_number || document.provider_phone_number || profile.phone || document.phone || '');
  const provider_rating = Number(profile.provider_rating ?? document.provider_rating ?? document.rating ?? profile.rating ?? 0);
  const provider_experience = Number(profile.provider_experience ?? document.provider_experience ?? document.experienceYears ?? profile.experienceYears ?? 0);
  const provider_status = String(profile.provider_status || document.provider_status || profile.status || document.status || 'active');

  return {
    _id: String(document._id || profile._id || provider_id),
    provider_id,
    employeeId: provider_id,
    operatorId: provider_id,
    provider_name,
    fullName: provider_name,
    name: provider_name,
    provider_email,
    email: provider_email,
    provider_phone_number,
    phone: provider_phone_number,
    provider_rating,
    provider_experience,
    provider_status,
    status: provider_status,
    shop_id: String(profile.shop_id || document.shop_id || ''),
    shop_name: String(profile.shop_name || profile.shopName || document.shop_name || document.shopName || ''),
    seller_id: String(profile.seller_id || document.seller_id || ''),
    city: String(profile.city || document.city || ''),
    state: String(profile.state || document.state || ''),
    address: String(profile.address || document.address || ''),
    profileImage: String(profile.profileImage || document.profileImage || ''),
    emergencyContact: profile.emergencyContact ?? document.emergencyContact ?? null,
    documents: Array.isArray(profile.documents) ? profile.documents : Array.isArray(document.documents) ? document.documents : [],
    certifications: Array.isArray(profile.certifications) ? profile.certifications : Array.isArray(document.certifications) ? document.certifications : [],
    experienceYears: provider_experience,
    expertiseLevel: String(profile.expertiseLevel || document.expertiseLevel || ''),
    supportedServiceTypes: normalizeList(profile.supportedServiceTypes || document.supportedServiceTypes),
    categories: normalizeTaxonomyValues(profile.categories ?? document.categories, ['general']),
    subcategories: normalizeTaxonomyValues(profile.subcategories ?? document.subcategories, []),
    assignedRegions: normalizeList(profile.assignedRegions || document.assignedRegions),
    completedServices: Number(profile.completedServices ?? document.completedServices ?? document.totalServices ?? 0),
    earnings: Number(profile.earnings ?? document.earnings ?? 0),
    accountActivatedAt: profile.accountActivatedAt ?? document.accountActivatedAt ?? null,
    lastLoginAt: profile.lastLoginAt ?? null,
    lastLogoutAt: profile.lastLogoutAt ?? document.lastLogoutAt ?? null,
    deletedAt: profile.deletedAt ?? document.deletedAt ?? null,
    deletedBy: String(profile.deletedBy || document.deletedBy || ''),
    passwordResetHistory: Array.isArray(profile.passwordResetHistory) ? profile.passwordResetHistory : Array.isArray(document.passwordResetHistory) ? document.passwordResetHistory : [],
    deviceHistory: Array.isArray(profile.deviceHistory) ? profile.deviceHistory : Array.isArray(document.deviceHistory) ? document.deviceHistory : [],
    suspiciousActivities: Array.isArray(profile.suspiciousActivities) ? profile.suspiciousActivities : Array.isArray(document.suspiciousActivities) ? document.suspiciousActivities : [],
    online: Boolean(profile.online ?? document.isOnline),
  };
}

function setIfDefined(target: Record<string, unknown>, key: string, value: unknown, transform?: (input: unknown) => unknown) {
  if (value === undefined || value === null) return;
  const nextValue = transform ? transform(value) : value;
  if (nextValue === undefined || nextValue === null) return;
  if (typeof nextValue === 'string' && nextValue.trim().length === 0) return;
  target[key] = nextValue;
}

async function writeActivity(collectionName: string, payload: Record<string, unknown>) {
  await getDb().collection(collectionName).insertOne({
    ...payload,
    createdAt: new Date().toISOString(),
  });
}

async function writeNotification(collectionName: string, payload: Record<string, unknown>) {
  await getDb().collection(collectionName).insertOne({
    ...payload,
    categories: normalizeTaxonomyValues(payload.categories, ['general']),
    subcategories: normalizeTaxonomyValues(payload.subcategories, []),
    isRead: false,
    createdAt: new Date().toISOString(),
  });
}

function formatWorkforceNotification(document: Record<string, unknown>) {
  return {
    ...document,
    categories: normalizeTaxonomyValues(document?.categories, ['general']),
    subcategories: normalizeTaxonomyValues(document?.subcategories, []),
  };
}

async function writeStatusLog(collectionName: string, payload: Record<string, unknown>) {
  await getDb().collection(collectionName).insertOne({
    ...payload,
    createdAt: new Date().toISOString(),
  });
}

async function syncPrismaDeliveryAgent(delivery_id: string, body: Record<string, unknown>, delivery_status?: string, passwordHash?: string) {
  const updateData: Record<string, unknown> = {};
  const name = body.delivery_full_name || body.fullName;
  const email = body.delivery_email || body.email;
  const phone = body.delivery_phone_number || body.phone;

  setIfDefined(updateData, 'delivery_full_name', name, clean);
  setIfDefined(updateData, 'name', name, clean);
  setIfDefined(updateData, 'delivery_email', email, clean);
  setIfDefined(updateData, 'email', email, clean);
  setIfDefined(updateData, 'delivery_phone_number', phone, clean);
  setIfDefined(updateData, 'phone', phone, clean);

  if (delivery_status) {
    updateData.delivery_status = delivery_status;
    updateData.status = delivery_status;
  }

  if (passwordHash) {
    updateData.delivery_password_hash = passwordHash;
    updateData.passwordHash = passwordHash;
  }

  if (Object.keys(updateData).length > 0) {
    await (prisma as any).deliveryAgent.updateMany({
      where: {
        OR: [
          { delivery_id },
          { agentId: delivery_id },
          { id: delivery_id },
        ],
      },
      data: updateData,
    });
  }
}

async function syncPrismaServiceOperator(provider_id: string, body: Record<string, unknown>, provider_status?: string, passwordHash?: string) {
  const updateData: Record<string, unknown> = {};
  const name = body.provider_name || body.fullName;
  const email = body.provider_email || body.email;
  const phone = body.provider_phone_number || body.phone;

  setIfDefined(updateData, 'provider_name', name, clean);
  setIfDefined(updateData, 'name', name, clean);
  setIfDefined(updateData, 'provider_email', email, clean);
  setIfDefined(updateData, 'email', email, clean);
  setIfDefined(updateData, 'provider_phone_number', phone, clean);
  setIfDefined(updateData, 'phone', phone, clean);

  if (provider_status) {
    updateData.provider_status = provider_status;
    updateData.status = provider_status;
  }

  if (passwordHash) {
    updateData.passwordHash = passwordHash;
  }

  if (Object.keys(updateData).length > 0) {
    await (prisma as any).serviceOperator.updateMany({
      where: {
        OR: [
          { provider_id },
          { operatorId: provider_id },
          { id: provider_id },
        ],
      },
      data: updateData,
    });
  }
}

async function updateDeliveryWorkerProfile(employeeId: string, body: Record<string, unknown>, forcedStatus?: string) {
  const workerCollection = getDb().collection(DELIVERY_WORKERS);
  const worker = await workerCollection.findOne({ employeeId });

  if (!worker) {
    throw new Error('Delivery agent not found.');
  }

  const previousStatus = String(worker.delivery_status || worker.status || 'active');
  const status = clean(forcedStatus || body.delivery_status || body.status || body.newStatus || body.action || previousStatus) || previousStatus;
  const admin_id = String(body.admin_id || body.performedBy || 'admin');
  const reason = clean(body.reason || body.statusReason || body.reviewNotes || body.notes || `Status changed to ${status}`);
  const notes = clean(body.notes || body.reviewNotes);
  const now = new Date().toISOString();
  const updatePayload: Record<string, unknown> = { updatedAt: now };

  const fullName = body.delivery_full_name || body.fullName;
  const email = body.delivery_email || body.email;
  const phone = body.delivery_phone_number || body.phone;
  const delivery_vehicle_type = body.delivery_vehicle_type;
  const delivery_vehicle_number = body.delivery_vehicle_number;
  const profileImage = body.delivery_profile_image || body.profileImage;

  setIfDefined(updatePayload, 'delivery_full_name', fullName, clean);
  setIfDefined(updatePayload, 'fullName', fullName, clean);
  setIfDefined(updatePayload, 'delivery_email', email, clean);
  setIfDefined(updatePayload, 'email', email, clean);
  setIfDefined(updatePayload, 'delivery_phone_number', phone, clean);
  setIfDefined(updatePayload, 'phone', phone, clean);
  setIfDefined(updatePayload, 'city', body.city, clean);
  setIfDefined(updatePayload, 'state', body.state, clean);
  setIfDefined(updatePayload, 'address', body.address, clean);
  setIfDefined(updatePayload, 'delivery_profile_image', profileImage, clean);
  setIfDefined(updatePayload, 'profileImage', profileImage, clean);
  setIfDefined(updatePayload, 'governmentId', body.governmentId, clean);
  setIfDefined(updatePayload, 'emergencyContact', body.emergencyContact);
  setIfDefined(updatePayload, 'delivery_vehicle_type', delivery_vehicle_type, clean);
  setIfDefined(updatePayload, 'delivery_vehicle_number', delivery_vehicle_number, clean);
  setIfDefined(updatePayload, 'vehicleModel', body.vehicleModel, clean);
  setIfDefined(updatePayload, 'deliveryType', body.deliveryType, clean);
  setIfDefined(updatePayload, 'operationalStatus', body.operationalStatus, clean);
  setIfDefined(updatePayload, 'shiftInfo', body.shiftInfo);
  setIfDefined(updatePayload, 'currentWorkload', body.currentWorkload, Number);
  setIfDefined(updatePayload, 'assignedRegions', body.assignedRegions, normalizeList);
  setIfDefined(updatePayload, 'deviceHistory', body.deviceHistory);
  setIfDefined(updatePayload, 'suspiciousActivities', body.suspiciousActivities);
  setIfDefined(updatePayload, 'passwordResetHistory', body.passwordResetHistory);
  setIfDefined(updatePayload, 'online', body.online, Boolean);
  setIfDefined(updatePayload, 'lastLoginAt', body.lastLoginAt);
  setIfDefined(updatePayload, 'accountActivatedAt', body.accountActivatedAt);
  setIfDefined(updatePayload, 'delivery_rating', body.delivery_rating || body.customerRating, Number);
  setIfDefined(updatePayload, 'completedDeliveries', body.completedDeliveries, Number);
  setIfDefined(updatePayload, 'failedDeliveries', body.failedDeliveries, Number);
  setIfDefined(updatePayload, 'deliveryCompletionRate', body.deliveryCompletionRate, Number);
  setIfDefined(updatePayload, 'totalCODCollected', body.totalCODCollected, Number);
  setIfDefined(updatePayload, 'totalEarnings', body.totalEarnings, Number);

  if (status && status !== previousStatus) {
    updatePayload.delivery_status = status;
    updatePayload.status = status;
    updatePayload.previousStatus = previousStatus;
    updatePayload.statusChangedAt = now;
    updatePayload.statusReason = reason;
    updatePayload.statusNotes = notes;

    if (['suspended', 'blocked', 'unavailable'].includes(status)) {
      updatePayload.suspendedBy = admin_id;
    }
  }

  await Promise.all([
    syncPrismaDeliveryAgent(employeeId, body, status, typeof body.passwordHash === 'string' ? String(body.passwordHash) : undefined),
    workerCollection.updateOne(
      { employeeId },
      {
        $set: updatePayload,
        $unset: { passwordHash: '', hashedPassword: '', password: '' },
      },
    ),
  ]);

  const sideEffects: Promise<unknown>[] = [];
  if (status && status !== previousStatus) {
    sideEffects.push(
      nextSequenceId('DLV-STS').then((statusLogId) =>
        writeStatusLog(DELIVERY_AGENT_STATUS_LOGS, {
          statusLogId,
          employeeId,
          delivery_id: employeeId,
          previousStatus,
          newStatus: status,
          reason,
          performedBy: admin_id,
        }),
      ),
    );

    if (['suspended', 'blocked', 'unavailable'].includes(status)) {
      sideEffects.push(
        nextSequenceId('DLV-SUS').then((suspensionId) =>
          writeStatusLog(DELIVERY_AGENT_SUSPENSIONS, {
            suspensionId,
            employeeId,
            previousStatus,
            currentStatus: status,
            reason,
            notes,
            performedBy: admin_id,
            suspendedAt: now,
            statusChangedAt: now,
          }),
        ),
      );
    }

    sideEffects.push(
      writeActivity(DELIVERY_ACTIVITY, {
        employeeId,
        action: 'worker_status_changed',
        admin_id,
        details: { previousStatus, status, reason, notes },
      }),
    );
  } else if (Object.keys(updatePayload).length > 1) {
    sideEffects.push(
      writeActivity(DELIVERY_ACTIVITY, {
        employeeId,
        action: 'profile_update',
        admin_id,
        details: { changedFields: Object.keys(updatePayload).filter((key) => key !== 'updatedAt') },
      }),
    );
  }

  const [updatedWorker] = await Promise.all([
    workerCollection.findOne({ employeeId }, { projection: WORKER_LIST_PROJECTION }),
    ...sideEffects,
  ]);
  invalidateAdminSummaryCaches();
  return deliveryWorker(updatedWorker || worker, updatedWorker || worker);
}

async function updateServiceWorkerProfile(employeeId: string, body: Record<string, unknown>, forcedStatus?: string) {
  const workerCollection = getDb().collection(SERVICE_WORKERS);
  const worker = await workerCollection.findOne({ employeeId });

  if (!worker) {
    throw new Error('Service executor not found.');
  }

  const previousStatus = String(worker.status || 'active');
  const status = clean(forcedStatus || body.status || body.newStatus || body.action || previousStatus) || previousStatus;
  const admin_id = String(body.admin_id || body.performedBy || 'admin');
  const reason = clean(body.reason || body.statusReason || body.reviewNotes || body.notes || `Status changed to ${status}`);
  const notes = clean(body.notes || body.reviewNotes);
  const now = new Date().toISOString();
  const updatePayload: Record<string, unknown> = { updatedAt: now };

  setIfDefined(updatePayload, 'provider_name', body.provider_name || body.fullName, clean);
  setIfDefined(updatePayload, 'provider_email', body.provider_email || body.email, clean);
  setIfDefined(updatePayload, 'provider_phone_number', body.provider_phone_number || body.phone, clean);
  setIfDefined(updatePayload, 'city', body.city, clean);
  setIfDefined(updatePayload, 'state', body.state, clean);
  setIfDefined(updatePayload, 'address', body.address, clean);
  setIfDefined(updatePayload, 'profileImage', body.profileImage, clean);
  setIfDefined(updatePayload, 'emergencyContact', body.emergencyContact);
  if (body.categories !== undefined) {
    const normalizedCategories = normalizeTaxonomyValues(body.categories);
    if (normalizedCategories.length === 0) {
      const err = new Error('categories must contain at least one value.');
      (err as any).statusCode = 400;
      throw err;
    }
    updatePayload.categories = normalizedCategories;
  }
  if (body.subcategories !== undefined) {
    updatePayload.subcategories = normalizeTaxonomyValues(body.subcategories, []);
  }
  setIfDefined(updatePayload, 'assignedRegions', body.assignedRegions, normalizeList);
  setIfDefined(updatePayload, 'certifications', body.certifications);
  setIfDefined(updatePayload, 'documents', body.documents);
  setIfDefined(updatePayload, 'provider_experience', body.provider_experience || body.experienceYears, Number);
  setIfDefined(updatePayload, 'experienceYears', body.provider_experience || body.experienceYears, Number);
  setIfDefined(updatePayload, 'expertiseLevel', body.expertiseLevel, clean);
  setIfDefined(updatePayload, 'supportedServiceTypes', body.supportedServiceTypes, normalizeList);
  setIfDefined(updatePayload, 'deviceHistory', body.deviceHistory);
  setIfDefined(updatePayload, 'suspiciousActivities', body.suspiciousActivities);
  setIfDefined(updatePayload, 'passwordResetHistory', body.passwordResetHistory);
  setIfDefined(updatePayload, 'online', body.online, Boolean);
  setIfDefined(updatePayload, 'lastLoginAt', body.lastLoginAt);
  setIfDefined(updatePayload, 'accountActivatedAt', body.accountActivatedAt);
  setIfDefined(updatePayload, 'provider_rating', body.provider_rating || body.rating, Number);
  setIfDefined(updatePayload, 'completedServices', body.completedServices, Number);
  setIfDefined(updatePayload, 'earnings', body.earnings, Number);

  if (status && status !== previousStatus) {
    updatePayload.provider_status = status;
    updatePayload.status = status;
    updatePayload.previousStatus = previousStatus;
    updatePayload.statusChangedAt = now;
    updatePayload.statusReason = reason;
    updatePayload.statusNotes = notes;

    if (['suspended', 'blocked', 'unavailable'].includes(status)) {
      updatePayload.suspendedBy = admin_id;
    }
  }

  await Promise.all([
    syncPrismaServiceOperator(employeeId, body, status, typeof body.passwordHash === 'string' ? String(body.passwordHash) : undefined),
    workerCollection.updateOne(
      { employeeId },
      {
        $set: updatePayload,
        $unset: { passwordHash: '', hashedPassword: '', password: '' },
      },
    ),
  ]);

  const sideEffects: Promise<unknown>[] = [];
  if (status && status !== previousStatus) {
    sideEffects.push(
      nextSequenceId('SRV-STS').then((statusLogId) =>
        writeStatusLog(SERVICE_STATUS_LOGS, {
          statusLogId,
          employeeId,
          previousStatus,
          newStatus: status,
          reason,
          performedBy: admin_id,
        }),
      ),
      writeActivity(SERVICE_ACTIVITY, {
        employeeId,
        action: 'worker_status_changed',
        admin_id,
        details: { previousStatus, status, reason, notes },
      }),
    );
  } else if (Object.keys(updatePayload).length > 1) {
    sideEffects.push(
      writeActivity(SERVICE_ACTIVITY, {
        employeeId,
        action: 'profile_update',
        admin_id,
        details: { changedFields: Object.keys(updatePayload).filter((key) => key !== 'updatedAt') },
      }),
    );
  }

  const [updatedWorker] = await Promise.all([
    workerCollection.findOne({ employeeId }, { projection: WORKER_LIST_PROJECTION }),
    ...sideEffects,
  ]);
  invalidateAdminSummaryCaches();
  return serviceWorker(updatedWorker || worker, updatedWorker || worker);
}

async function resetDeliveryWorkerPassword(employeeId: string, newPassword: string, admin_id: string) {
  const workerCollection = getDb().collection(DELIVERY_WORKERS);
  const worker = await workerCollection.findOne({ employeeId }, { projection: { status: 1, passwordResetHistory: 1 } });

  if (!worker) {
    throw new Error('Delivery agent not found.');
  }

  const passwordHash = await hashPassword(newPassword);
  const now = new Date().toISOString();
  const historyEntry = { resetAt: now, performedBy: admin_id };
  const existingHistory = Array.isArray(worker.passwordResetHistory) ? worker.passwordResetHistory : [];
  const nextHistory = [...existingHistory, historyEntry];

  await Promise.all([
    syncPrismaDeliveryAgent(employeeId, {}, String(worker.status || 'active'), passwordHash),
    workerCollection.updateOne(
      { employeeId },
      {
        $set: {
          updatedAt: now,
          passwordResetHistory: nextHistory,
        },
        $unset: {
          passwordHash: '',
          hashedPassword: '',
          password: '',
        },
      },
    ),
    writeActivity(DELIVERY_ACTIVITY, {
      employeeId,
      action: 'password_reset',
      admin_id,
      details: { resetAt: now },
    }),
  ]);

  return {
    employeeId,
    passwordResetHistory: nextHistory,
  };
}

async function resetServiceWorkerPassword(employeeId: string, newPassword: string, admin_id: string) {
  const workerCollection = getDb().collection(SERVICE_WORKERS);
  const worker = await workerCollection.findOne({ employeeId }, { projection: { status: 1, passwordResetHistory: 1 } });

  if (!worker) {
    throw new Error('Service executor not found.');
  }

  const passwordHash = await hashPassword(newPassword);
  const now = new Date().toISOString();
  const historyEntry = { resetAt: now, performedBy: admin_id };
  const existingHistory = Array.isArray(worker.passwordResetHistory) ? worker.passwordResetHistory : [];
  const nextHistory = [...existingHistory, historyEntry];

  await Promise.all([
    syncPrismaServiceOperator(employeeId, {}, String(worker.status || 'active'), passwordHash),
    workerCollection.updateOne(
      { employeeId },
      {
        $set: {
          updatedAt: now,
          passwordResetHistory: nextHistory,
        },
        $unset: {
          passwordHash: '',
          hashedPassword: '',
          password: '',
        },
      },
    ),
    writeActivity(SERVICE_ACTIVITY, {
      employeeId,
      action: 'password_reset',
      admin_id,
      details: { resetAt: now },
    }),
  ]);

  return {
    employeeId,
    passwordResetHistory: nextHistory,
  };
}

async function deleteDeliveryWorkerPermanent(employeeId: string, admin_id: string) {
  const db = getDb();
  const worker = await db.collection(DELIVERY_WORKERS).findOne(
    { $or: [{ employeeId }, { delivery_id: employeeId }] },
    { projection: { email: 1, delivery_email: 1, phone: 1, delivery_phone_number: 1 } },
  );

  const email = String(worker?.email || worker?.delivery_email || '').toLowerCase().trim();
  const phone = String(worker?.phone || worker?.delivery_phone_number || '').trim();

  const orConditions: any[] = [{ delivery_id: employeeId }, { agentId: employeeId }];
  if (email) orConditions.push({ email }, { delivery_email: email });

  const mongoIdQueries: any[] = [{ employeeId }, { delivery_id: employeeId }];
  if (email) mongoIdQueries.push({ email }, { delivery_email: email });
  if (phone) mongoIdQueries.push({ phone }, { delivery_phone_number: phone });

  await Promise.all([
    (prisma as any).deliveryAgent.deleteMany({ where: { OR: orConditions } }).catch((pgError: unknown) => {
      console.warn(`[deleteDeliveryWorkerPermanent] Warning deleting from Postgres for ${employeeId}:`, pgError);
    }),
    db.collection(DELIVERY_WORKERS).deleteMany({ $or: mongoIdQueries }),
    db.collection(DELIVERY_APPLICATIONS).deleteMany({ $or: mongoIdQueries }),
    db.collection(DELIVERY_ASSIGNMENTS).deleteMany({ $or: [{ employeeId }, { delivery_id: employeeId }] }),
    db.collection(DELIVERY_ACTIVITY).deleteMany({ employeeId }),
    db.collection(DELIVERY_AGENT_STATUS_LOGS).deleteMany({ employeeId }),
    db.collection(DELIVERY_AGENT_SUSPENSIONS).deleteMany({ employeeId }),
    db.collection(DELIVERY_ASSIGNMENT_LOGS).deleteMany({ employeeId }),
  ]);

  invalidateAdminSummaryCaches();
  return { employeeId, purged: true, deletedAt: new Date().toISOString(), deletedBy: admin_id };
}

async function deleteServiceWorkerPermanent(employeeId: string, admin_id: string) {
  const db = getDb();
  const worker = await db.collection(SERVICE_WORKERS).findOne(
    { $or: [{ employeeId }, { provider_id: employeeId }, { operatorId: employeeId }] },
    { projection: { email: 1, provider_email: 1, phone: 1, provider_phone_number: 1 } },
  );

  const email = String(worker?.email || worker?.provider_email || '').toLowerCase().trim();
  const phone = String(worker?.phone || worker?.provider_phone_number || '').trim();

  const orConditions: any[] = [{ operatorId: employeeId }, { provider_id: employeeId }];
  if (email) orConditions.push({ email }, { provider_email: email });

  const mongoIdQueries: any[] = [{ employeeId }, { provider_id: employeeId }, { operatorId: employeeId }];
  if (email) mongoIdQueries.push({ email }, { provider_email: email });
  if (phone) mongoIdQueries.push({ phone }, { provider_phone_number: phone });

  await Promise.all([
    (prisma as any).serviceOperator.deleteMany({ where: { OR: orConditions } }).catch((pgError: unknown) => {
      console.warn(`[deleteServiceWorkerPermanent] Warning deleting from Postgres for ${employeeId}:`, pgError);
    }),
    db.collection(SERVICE_WORKERS).deleteMany({ $or: mongoIdQueries }),
    db.collection(SERVICE_APPLICATIONS).deleteMany({ $or: mongoIdQueries }),
    db.collection(SERVICE_ASSIGNMENTS).deleteMany({ $or: [{ employeeId }, { provider_id: employeeId }, { operatorId: employeeId }] }),
    db.collection(SERVICE_ACTIVITY).deleteMany({ employeeId }),
    db.collection(SERVICE_STATUS_LOGS).deleteMany({ employeeId }),
  ]);

  invalidateAdminSummaryCaches();
  return { employeeId, purged: true, deletedAt: new Date().toISOString(), deletedBy: admin_id };
}

async function createDeliveryAgentDirect(body: Record<string, unknown>, admin_id: string) {
  const db = getDb();
  const email = String(body.email || body.delivery_email || '').toLowerCase().trim();
  const phone = String(body.phone || body.delivery_phone_number || '').trim();
  const fullName = String(body.fullName || body.name || body.delivery_full_name || '').trim();

  if (!fullName) throw new Error('Full name is required.');
  if (!email) throw new Error('Email is required.');
  if (!phone) throw new Error('Phone number is required.');

  const existingMongo = await db.collection(DELIVERY_WORKERS).findOne(
    { $or: [{ email }, { delivery_email: email }, { phone }, { delivery_phone_number: phone }] },
    { projection: { _id: 1 } },
  );
  if (existingMongo) {
    throw new Error('A delivery agent with this email or phone number already exists.');
  }

  const rawPassword = String(body.password || body.tempPassword || '').trim() || `OPENTRADE@${Math.floor(100000 + Math.random() * 900000)}`;
  const [employeeId, hashedPassword] = await Promise.all([
    body.employeeId ? Promise.resolve(String(body.employeeId)) : generateUniqueWorkerId('DLV', 'deliveryAgent'),
    hashPassword(rawPassword),
  ]);

  const delivery_vehicle_type = clean(body.delivery_vehicle_type || 'motorcycle');
  const delivery_vehicle_number = clean(body.delivery_vehicle_number || '');
  const assignedRegions = normalizeList(body.assignedRegions || body.assignedZones);
  const city = clean(body.city || '');
  const state = clean(body.state || '');
  const shop_id = clean(body.shop_id || '');
  const shop_name = clean(body.shop_name || body.shopName || '');
  const seller_id = clean(body.seller_id || '');
  const mustChange = body.mustChangePassword !== false;
  const now = new Date().toISOString();
  const agentUuid = crypto.randomUUID();

  const agentProfile = {
    employeeId,
    delivery_id: employeeId,
    delivery_full_name: fullName,
    fullName,
    delivery_email: email,
    email,
    delivery_phone_number: phone,
    phone,
    delivery_vehicle_type,
    delivery_vehicle_number,
    city,
    state,
    assignedRegions,
    shop_id,
    shop_name,
    seller_id,
    delivery_status: 'active',
    status: 'active',
    delivery_rating: 0,
    completedDeliveries: 0,
    failedDeliveries: 0,
    deliveryCompletionRate: 0,
    totalCODCollected: 0,
    totalEarnings: 0,
    online: false,
    mustChangePassword: mustChange,
    isTemporaryPassword: mustChange,
    temporaryPassword: rawPassword,
    passwordHash: hashedPassword,
    hashedPassword,
    tempPasswordUsedCount: 0,
    accountActivatedAt: now,
    createdAt: now,
    updatedAt: now,
  };

  await Promise.all([
    (prisma as any).deliveryAgent
      .create({
        data: {
          id: agentUuid,
          agentId: employeeId,
          delivery_id: employeeId,
          delivery_full_name: fullName,
          name: fullName,
          delivery_email: email,
          email,
          delivery_phone_number: phone,
          phone,
          delivery_password_hash: hashedPassword,
          passwordHash: hashedPassword,
          delivery_status: 'active',
          status: 'active',
        },
      })
      .catch((err: any) => {
        console.error('[createDeliveryAgentDirect] Error writing to Prisma deliveryAgent:', err);
      }),
    db.collection(DELIVERY_WORKERS).insertOne(agentProfile),
    writeActivity(DELIVERY_ACTIVITY, {
      employeeId,
      action: 'worker_created',
      admin_id,
      details: { fullName, email, createdBy: admin_id },
    }),
  ]);

  invalidateAdminSummaryCaches();
  return {
    employeeId,
    fullName,
    email,
    phone,
    delivery_vehicle_type,
    delivery_vehicle_number,
    assignedRegions,
    temporaryPassword: rawPassword,
    mustChangePassword: mustChange,
    status: 'active',
    createdAt: now,
  };
}

async function createServiceExecutorDirect(body: Record<string, unknown>, admin_id: string) {
  const db = getDb();
  const email = String(body.email || body.provider_email || '').toLowerCase().trim();
  const phone = String(body.phone || body.provider_phone_number || '').trim();
  const fullName = String(body.fullName || body.name || body.provider_name || '').trim();

  if (!fullName) throw new Error('Full name is required.');
  if (!email) throw new Error('Email is required.');
  if (!phone) throw new Error('Phone number is required.');

  const existingMongo = await db.collection(SERVICE_WORKERS).findOne(
    { $or: [{ email }, { provider_email: email }, { phone }, { provider_phone_number: phone }] },
    { projection: { _id: 1 } },
  );
  if (existingMongo) {
    throw new Error('A service executor with this email or phone number already exists.');
  }

  const rawPassword = String(body.password || body.tempPassword || '').trim() || `OPENTRADE@${Math.floor(100000 + Math.random() * 900000)}`;
  const [employeeId, hashedPassword] = await Promise.all([
    body.employeeId ? Promise.resolve(String(body.employeeId)) : generateUniqueWorkerId('EXE', 'serviceOperator'),
    hashPassword(rawPassword),
  ]);

  const skills = clean(body.skills || '');
  const experienceYears = Number(body.yearsOfExperience || body.provider_experience || 0);
  const categories = normalizeTaxonomyValues(body.categories, ['general']);
  const subcategories = normalizeTaxonomyValues(body.subcategories, []);
  const assignedRegions = normalizeList(body.assignedRegions || body.assignedZones);
  const city = clean(body.city || '');
  const state = clean(body.state || '');
  const shop_id = clean(body.shop_id || '');
  const shop_name = clean(body.shop_name || body.shopName || '');
  const seller_id = clean(body.seller_id || '');
  const mustChange = body.mustChangePassword !== false;
  const now = new Date().toISOString();
  const opUuid = crypto.randomUUID();

  const executorProfile = {
    employeeId,
    provider_id: employeeId,
    operatorId: employeeId,
    provider_name: fullName,
    fullName,
    provider_email: email,
    email,
    provider_phone_number: phone,
    phone,
    skills,
    provider_experience: experienceYears,
    yearsOfExperience: experienceYears,
    categories,
    subcategories,
    assignedRegions,
    city,
    state,
    shop_id,
    shop_name,
    seller_id,
    provider_status: 'active',
    status: 'active',
    provider_rating: 0,
    customerRating: 0,
    completedServices: 0,
    totalEarnings: 0,
    earnings: 0,
    online: false,
    mustChangePassword: mustChange,
    isTemporaryPassword: mustChange,
    temporaryPassword: rawPassword,
    passwordHash: hashedPassword,
    hashedPassword,
    tempPasswordUsedCount: 0,
    accountActivatedAt: now,
    createdAt: now,
    updatedAt: now,
  };

  await Promise.all([
    (prisma as any).serviceOperator
      .create({
        data: {
          id: opUuid,
          provider_id: employeeId,
          operatorId: employeeId,
          provider_name: fullName,
          name: fullName,
          provider_email: email,
          email,
          provider_phone_number: phone,
          phone,
          passwordHash: hashedPassword,
          provider_status: 'active',
          status: 'active',
        },
      })
      .catch((err: any) => {
        console.error('[createServiceExecutorDirect] Error writing to Prisma serviceOperator:', err);
      }),
    db.collection(SERVICE_WORKERS).insertOne(executorProfile),
    writeActivity(SERVICE_ACTIVITY, {
      employeeId,
      action: 'worker_created',
      admin_id,
      details: { fullName, email, createdBy: admin_id },
    }),
  ]);

  invalidateAdminSummaryCaches();
  return {
    employeeId,
    fullName,
    email,
    phone,
    skills,
    yearsOfExperience: experienceYears,
    categories,
    subcategories,
    assignedRegions,
    temporaryPassword: rawPassword,
    mustChangePassword: mustChange,
    status: 'active',
    createdAt: now,
  };
}

async function forceLogoutDeliveryWorker(employeeId: string, admin_id: string) {
  const now = new Date().toISOString();
  await Promise.all([
    getDb().collection(DELIVERY_WORKERS).updateOne(
      { employeeId },
      { $set: { online: false, lastLogoutAt: now, updatedAt: now } },
    ),
    writeActivity(DELIVERY_ACTIVITY, {
      employeeId,
      action: 'force_logout',
      admin_id,
      details: { forcedAt: now },
    }),
  ]);
  return { employeeId, lastLogoutAt: now };
}

async function forceLogoutServiceWorker(employeeId: string, admin_id: string) {
  const now = new Date().toISOString();
  await Promise.all([
    getDb().collection(SERVICE_WORKERS).updateOne(
      { employeeId },
      { $set: { online: false, lastLogoutAt: now, updatedAt: now } },
    ),
    writeActivity(SERVICE_ACTIVITY, {
      employeeId,
      action: 'force_logout',
      admin_id,
      details: { forcedAt: now },
    }),
  ]);
  return { employeeId, lastLogoutAt: now };
}

async function createDeliveryAssignment(body: Record<string, unknown>, employeeIdOverride?: string) {
  const now = new Date().toISOString();
  const employeeId = clean(employeeIdOverride || body.employeeId);

  const [assignmentId, assignmentLogId, worker] = await Promise.all([
    nextSequenceId('DLV-ASG'),
    nextSequenceId('DLV-ASG-LOG'),
    employeeId
      ? getDb().collection(DELIVERY_WORKERS).findOne(
        { $or: [{ employeeId }, { delivery_id: employeeId }] },
        { projection: { delivery_status: 1, status: 1 } },
      )
      : Promise.resolve(null),
  ]);

  if (worker) {
    const workerStatus = String(worker.delivery_status || worker.status || 'active').toLowerCase();
    if (['inactive', 'suspended', 'banned', 'blocked'].includes(workerStatus)) {
      throw new Error(`Cannot assign order: Delivery agent ${employeeId} is currently ${workerStatus}.`);
    }
  }

  const document = {
    assignmentId,
    order_id: clean(body.order_id),
    employeeId,
    customerName: clean(body.customerName),
    customerPhone: clean(body.customerPhone),
    pickupAddress: clean(body.pickupAddress),
    deliveryAddress: clean(body.deliveryAddress),
    status: 'assigned',
    isCOD: Boolean(body.isCOD),
    codAmount: body.codAmount ? Number(body.codAmount) : undefined,
    deliveryZone: clean(body.deliveryZone || body.zone),
    priority: clean(body.priority || 'normal'),
    workloadNotes: clean(body.workloadNotes || ''),
    estimatedDeliveryTime: clean(body.estimatedDeliveryTime || ''),
    assignedAt: now,
    createdAt: now,
    updatedAt: now,
  };

  const performedBy = String(body.admin_id || body.performedBy || 'admin');
  await Promise.all([
    getDb().collection(DELIVERY_ASSIGNMENTS).insertOne(document),
    writeStatusLog(DELIVERY_ASSIGNMENT_LOGS, {
      assignmentLogId,
      assignmentId,
      employeeId: document.employeeId,
      previousStatus: 'pending',
      newStatus: 'assigned',
      action: 'assignment_created',
      reason: 'New assignment created by admin',
      performedBy,
      createdAt: now,
    }),
    writeActivity(DELIVERY_ACTIVITY, {
      employeeId: document.employeeId,
      action: 'assignment_created',
      admin_id: performedBy,
      details: document,
    }),
    writeNotification(DELIVERY_NOTIFICATIONS, {
      employeeId: document.employeeId,
      title: 'New assignment received',
      body: `Order ${document.order_id} is ready.`,
      categories: ['assignment'],
      subcategories: [],
      severity: 'info',
      meta: document,
    }),
  ]);

  invalidateAdminSummaryCaches();
  return document;
}

async function createServiceAssignment(body: Record<string, unknown>, employeeIdOverride?: string) {
  const now = new Date().toISOString();
  const employeeId = clean(employeeIdOverride || body.employeeId);

  const [assignmentId, worker] = await Promise.all([
    nextSequenceId('SRV-ASG'),
    employeeId
      ? getDb().collection(SERVICE_WORKERS).findOne(
        { $or: [{ employeeId }, { provider_id: employeeId }, { operatorId: employeeId }] },
        { projection: { provider_status: 1, status: 1 } },
      )
      : Promise.resolve(null),
  ]);

  if (worker) {
    const workerStatus = String(worker.provider_status || worker.status || 'active').toLowerCase();
    if (['inactive', 'suspended', 'banned', 'blocked'].includes(workerStatus)) {
      throw new Error(`Cannot assign request: Service executor ${employeeId} is currently ${workerStatus}.`);
    }
  }

  const document = {
    assignmentId,
    requestId: clean(body.requestId),
    employeeId,
    customerName: clean(body.customerName),
    customerPhone: clean(body.customerPhone),
    serviceLocation: clean(body.serviceLocation),
    serviceSummary: clean(body.serviceSummary),
    status: 'assigned',
    isPaid: Boolean(body.isPaid),
    serviceFee: body.serviceFee ? Number(body.serviceFee) : undefined,
    priority: clean(body.priority || 'normal'),
    assignedAt: now,
    createdAt: now,
    updatedAt: now,
  };

  const performedBy = String(body.admin_id || body.performedBy || 'admin');
  await Promise.all([
    getDb().collection(SERVICE_ASSIGNMENTS).insertOne(document),
    writeActivity(SERVICE_ACTIVITY, {
      employeeId: document.employeeId,
      action: 'assignment_created',
      admin_id: performedBy,
      details: document,
    }),
    writeNotification(SERVICE_NOTIFICATIONS, {
      employeeId: document.employeeId,
      title: 'New assignment received',
      body: `Service request ${document.requestId} is ready.`,
      categories: ['assignment'],
      subcategories: [],
      severity: 'info',
      meta: document,
    }),
  ]);

  invalidateAdminSummaryCaches();
  return document;
}

async function updateServiceAssignment(assignmentId: string, body: Record<string, unknown>, status?: string, action = 'assignment_updated', newEmployeeId?: string) {
  const assignmentCollection = getDb().collection(SERVICE_ASSIGNMENTS);
  const assignment = await assignmentCollection.findOne({ assignmentId });

  if (!assignment) {
    throw new Error('Service assignment not found.');
  }

  const previousStatus = String(assignment.status || 'assigned');
  const previousEmployeeId = String(assignment.employeeId || '');
  const now = new Date().toISOString();
  const nextEmployeeId = clean(newEmployeeId || body.newEmployeeId || body.employeeId || body.targetEmployeeId || assignment.employeeId);
  const nextStatus = clean(status || body.status || body.newStatus || previousStatus) || previousStatus;

  await Promise.all([
    assignmentCollection.updateOne(
      { assignmentId },
      {
        $set: {
          ...(nextEmployeeId ? { employeeId: nextEmployeeId } : {}),
          status: nextStatus,
          priority: clean(body.priority || assignment.priority || 'normal'),
          updatedAt: now,
        },
      },
    ),
    writeActivity(SERVICE_ACTIVITY, {
      employeeId: nextEmployeeId || previousEmployeeId,
      action,
      admin_id: String(body.admin_id || body.performedBy || 'admin'),
      details: {
        assignmentId,
        previousStatus,
        newStatus: nextStatus,
        previousEmployeeId,
        nextEmployeeId,
        reason: clean(body.reason || body.notes || body.comment || 'Manual assignment update'),
      },
    }),
  ]);

  invalidateAdminSummaryCaches();
  return {
    assignmentId,
    employeeId: nextEmployeeId,
    previousEmployeeId,
    previousStatus,
    status: nextStatus,
  };
}

async function updateDeliveryWorkerStatus(employeeId: string, status: string, body: Record<string, unknown>) {
  const workerCollection = getDb().collection(DELIVERY_WORKERS);
  const worker = await workerCollection.findOne({ employeeId }, { projection: { status: 1, delivery_status: 1 } });

  if (!worker) {
    throw new Error('Delivery agent not found.');
  }

  const previousStatus = String(worker.delivery_status || worker.status || 'active');
  const admin_id = String(body.admin_id || body.performedBy || 'admin');
  const reason = clean(body.reason || body.statusReason || body.reviewNotes || body.notes || `Status changed to ${status}`);
  const notes = clean(body.notes || body.reviewNotes);
  const now = new Date().toISOString();

  const [statusLogId, suspensionId] = await Promise.all([
    nextSequenceId('DLV-STS'),
    ['suspended', 'blocked', 'unavailable'].includes(status) ? nextSequenceId('DLV-SUS') : Promise.resolve(null),
  ]);

  const ops: Promise<unknown>[] = [
    syncPrismaDeliveryAgent(employeeId, {}, status),
    workerCollection.updateOne(
      { employeeId },
      {
        $set: {
          status,
          delivery_status: status,
          ...(status !== 'active' ? { online: false } : {}),
          statusReason: reason,
          statusNotes: notes,
          previousStatus,
          statusChangedAt: now,
          suspendedBy: admin_id,
          updatedAt: now,
        },
      },
    ),
    writeStatusLog(DELIVERY_AGENT_STATUS_LOGS, {
      statusLogId,
      employeeId,
      delivery_id: employeeId,
      previousStatus,
      newStatus: status,
      reason,
      performedBy: admin_id,
    }),
    writeActivity(DELIVERY_ACTIVITY, {
      employeeId,
      action: 'worker_status_changed',
      admin_id,
      details: { previousStatus, status, reason, notes },
    }),
  ];

  if (suspensionId) {
    ops.push(
      writeStatusLog(DELIVERY_AGENT_SUSPENSIONS, {
        suspensionId,
        employeeId,
        previousStatus,
        currentStatus: status,
        reason,
        notes,
        performedBy: admin_id,
        suspendedAt: now,
        statusChangedAt: now,
      }),
    );
  }

  await Promise.all(ops);
  invalidateAdminSummaryCaches();

  return {
    employeeId,
    previousStatus,
    status,
    reason,
    notes,
    statusChangedAt: now,
  };
}

async function updateDeliveryAssignmentStatus(assignmentId: string, body: Record<string, unknown>, status: string, action: string) {
  const assignmentCollection = getDb().collection(DELIVERY_ASSIGNMENTS);
  const assignment = await assignmentCollection.findOne({ assignmentId });

  if (!assignment) {
    throw new Error('Delivery assignment not found.');
  }

  const previousStatus = String(assignment.status || 'assigned');
  const admin_id = String(body.admin_id || body.performedBy || 'admin');
  const reason = clean(body.reason || body.notes || body.comment || `Assignment ${action}`);
  const now = new Date().toISOString();
  const assignmentLogId = await nextSequenceId('DLV-ASG-LOG');

  await Promise.all([
    assignmentCollection.updateOne(
      { assignmentId },
      {
        $set: {
          status,
          updatedAt: now,
          ...(status === 'failed' ? { failedAt: now, failureReason: reason } : {}),
          ...(status === 'cancelled' ? { cancelledAt: now, cancelledReason: reason } : {}),
        },
      },
    ),
    writeStatusLog(DELIVERY_ASSIGNMENT_LOGS, {
      assignmentLogId,
      assignmentId,
      employeeId: String(assignment.employeeId || ''),
      previousStatus,
      newStatus: status,
      action,
      reason,
      performedBy: admin_id,
      createdAt: now,
    }),
    writeActivity(DELIVERY_ACTIVITY, {
      employeeId: String(assignment.employeeId || ''),
      action,
      admin_id,
      details: { assignmentId, previousStatus, newStatus: status, reason },
    }),
  ]);

  invalidateAdminSummaryCaches();
  return {
    assignmentId,
    employeeId: String(assignment.employeeId || ''),
    previousStatus,
    status,
    reason,
  };
}

async function upsertWorkerProfile(collectionName: string, employeeId: string, payload: Record<string, unknown>) {
  await getDb().collection(collectionName).updateOne(
    { employeeId },
    { $set: payload, $setOnInsert: { createdAt: new Date().toISOString() } },
    { upsert: true },
  );
}

async function createApplication(collectionName: string, role: 'delivery-agent' | 'service-executor', body: Record<string, unknown>) {
  const collection = getDb().collection(collectionName);
  const applicationId = String(body.applicationId || body.applicationNumber || `${role === 'delivery-agent' ? 'DLV' : 'EXE'}-APP-${Date.now()}`);
  const now = new Date().toISOString();
  const document = {
    applicationId,
    role,
    fullName: clean(body.fullName),
    phone: clean(body.phone),
    email: clean(body.email),
    shop_id: clean(body.shop_id),
    shop_name: clean(body.shop_name || body.shopName),
    seller_id: clean(body.seller_id),
    address: clean(body.address),
    city: clean(body.city),
    state: clean(body.state),
    country: clean(body.country),
    address_pin_code: clean(body.address_pin_code),
    status: 'pending',
    submittedAt: now,
    updatedAt: now,
    uploads: Array.isArray(body.uploads) ? body.uploads : [],
    draft: body,
  };

  await collection.updateOne({ applicationId }, { $set: document }, { upsert: true });
  return document;
}

async function approveApplication(
  collectionName: string,
  workerCollectionName: string,
  prismaModel: 'deliveryAgent' | 'serviceOperator',
  rolePrefix: string,
  profilePayload: Record<string, unknown>,
  body: Record<string, unknown>,
) {
  const targetAppId = clean(profilePayload.applicationId || profilePayload.applicationNumber || body.applicationId || '');
  const application = await getDb().collection(collectionName).findOne({
    $or: [{ applicationId: targetAppId }, { applicationNumber: targetAppId }],
  });
  if (!application) {
    throw new Error('Application not found.');
  }

  const tempPassword = String(body.password || body.tempPassword || 'openedtrade@123');
  const [employeeId, hashedPassword] = await Promise.all([
    generateUniqueWorkerId(rolePrefix, prismaModel),
    hashPassword(tempPassword),
  ]);
  const agentUuid = crypto.randomUUID();

  let prismaOp: Promise<unknown>;
  if (prismaModel === 'deliveryAgent') {
    const agentEmail = String(application.delivery_email || application.email || '').toLowerCase().trim();
    const existingAgent = agentEmail
      ? await (prisma as any).deliveryAgent.findFirst({ where: { OR: [{ email: agentEmail }, { delivery_email: agentEmail }] } })
      : null;

    if (existingAgent) {
      prismaOp = (prisma as any).deliveryAgent.update({
        where: { id: existingAgent.id },
        data: {
          delivery_id: existingAgent.delivery_id || employeeId,
          delivery_full_name: application.delivery_full_name || application.fullName,
          name: application.delivery_full_name || application.fullName,
          delivery_phone_number: application.delivery_phone_number || application.phone,
          phone: application.delivery_phone_number || application.phone,
          delivery_password_hash: hashedPassword,
          passwordHash: hashedPassword,
          delivery_status: 'active',
          status: 'active',
        },
      });
    } else {
      prismaOp = (prisma as any).deliveryAgent.create({
        data: {
          id: agentUuid,
          agentId: employeeId,
          delivery_id: employeeId,
          delivery_full_name: application.delivery_full_name || application.fullName,
          name: application.delivery_full_name || application.fullName,
          delivery_email: agentEmail,
          email: agentEmail,
          delivery_phone_number: application.delivery_phone_number || application.phone,
          phone: application.delivery_phone_number || application.phone,
          delivery_password_hash: hashedPassword,
          passwordHash: hashedPassword,
          delivery_status: 'active',
          status: 'active',
        },
      });
    }
  } else {
    const providerEmail = String(application.provider_email || application.email || '').toLowerCase().trim();
    const existingOperator = providerEmail
      ? await (prisma as any).serviceOperator.findFirst({ where: { OR: [{ email: providerEmail }, { provider_email: providerEmail }] } })
      : null;

    if (existingOperator) {
      prismaOp = (prisma as any).serviceOperator.update({
        where: { id: existingOperator.id },
        data: {
          provider_id: existingOperator.provider_id || employeeId,
          provider_name: application.provider_name || application.fullName,
          name: application.provider_name || application.fullName,
          provider_phone_number: application.provider_phone_number || application.phone,
          phone: application.provider_phone_number || application.phone,
          passwordHash: hashedPassword,
          provider_status: 'active',
          status: 'active',
        },
      });
    } else {
      prismaOp = (prisma as any).serviceOperator.create({
        data: {
          id: agentUuid,
          provider_id: employeeId,
          operatorId: employeeId,
          provider_name: application.provider_name || application.fullName,
          name: application.provider_name || application.fullName,
          provider_email: providerEmail,
          email: providerEmail,
          provider_phone_number: application.provider_phone_number || application.phone,
          phone: application.provider_phone_number || application.phone,
          passwordHash: hashedPassword,
          provider_status: 'active',
          status: 'active',
        },
      });
    }
  }

  const now = new Date().toISOString();
  const regions = normalizeList(body.assignedRegions || body.assignedZones);
  const categories = normalizeTaxonomyValues(
    body.categories ?? application.categories ?? application.draft?.categories,
    ['general'],
  );
  const subcategories = normalizeTaxonomyValues(
    body.subcategories ?? application.subcategories ?? application.draft?.subcategories,
    [],
  );
  const isDelivery = prismaModel === 'deliveryAgent';
  const resolvedVehicleType = (application.delivery_vehicle_type || application.draft?.delivery_vehicle_type) ?? null;
  const resolvedVehicleNumber = (application.delivery_vehicle_number || application.draft?.delivery_vehicle_number) ?? null;

  await Promise.all([
    prismaOp,
    upsertWorkerProfile(workerCollectionName, employeeId, {
      ...(isDelivery
        ? {
          delivery_id: employeeId,
          delivery_full_name: application.delivery_full_name || application.fullName,
          delivery_email: application.delivery_email || application.email,
          delivery_phone_number: application.delivery_phone_number || application.phone,
          delivery_vehicle_type: resolvedVehicleType,
          delivery_vehicle_number: resolvedVehicleNumber,
          delivery_status: 'active',
          delivery_rating: 0,
        }
        : {
          provider_id: employeeId,
          provider_name: application.provider_name || application.fullName,
          provider_email: application.provider_email || application.email,
          provider_phone_number: application.provider_phone_number || application.phone,
          provider_status: 'active',
          provider_rating: 0,
        }),
      employeeId,
      fullName: application.delivery_full_name || application.provider_name || application.fullName,
      email: application.delivery_email || application.provider_email || application.email,
      phone: application.delivery_phone_number || application.provider_phone_number || application.phone,
      shop_id: clean(application.shop_id || application.draft?.shop_id || body.shop_id),
      shop_name: clean(application.shop_name || application.draft?.shop_name || body.shop_name),
      seller_id: clean(application.seller_id || application.draft?.seller_id || body.seller_id),
      city: application.city,
      state: application.state,
      status: 'active',
      accountActivatedAt: now,
      lastLoginAt: null,
      online: false,
      mustChangePassword: true,
      isTemporaryPassword: true,
      tempPasswordUsedCount: 0,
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
      updatedAt: now,
    }),
    getDb().collection(collectionName).updateOne({ applicationId: application.applicationId }, {
      $set: {
        status: 'approved',
        delivery_status: 'approved',
        employeeId,
        activatedAt: now,
        temporaryPassword: tempPassword,
        mustChangePassword: true,
        isTemporaryPassword: true,
        tempPasswordUsedCount: 0,
        reviewNotes: String(body.reviewNotes || body.notes || ''),
        verificationChecklist: body.verificationChecklist || null,
        trustScore: Number(body.trustScore ?? 100),
        compensationRate: body.compensationRate || null,
        verifiedBy: clean(body.seller_id || body.admin_id || 'seller'),
        updatedAt: now,
      },
    }),
    writeActivity(rolePrefix === 'DLV' ? DELIVERY_ACTIVITY : SERVICE_ACTIVITY, {
      applicationId: application.applicationId,
      employeeId,
      action: 'application_approved',
      admin_id: String(body.admin_id || body.seller_id || 'admin'),
      details: { assignedRegions: regions, categories, subcategories, compensationRate: body.compensationRate },
    }),
    writeNotification(rolePrefix === 'DLV' ? DELIVERY_NOTIFICATIONS : SERVICE_NOTIFICATIONS, {
      employeeId,
      title: 'Account approved',
      body: `Your workforce account has been activated. Employee ID: ${employeeId}`,
      categories: ['approval'],
      subcategories: [],
      severity: 'info',
      meta: { applicationId: application.applicationId },
    }),
  ]);

  invalidateAdminSummaryCaches();
  return { applicationId: application.applicationId, employeeId, status: 'approved', temporaryPassword: tempPassword };
}

async function rejectApplication(collectionName: string, body: Record<string, unknown>) {
  const applicationId = String(body.applicationId || body.applicationNumber || body.id || '');
  const collection = getDb().collection(collectionName);
  const application = await collection.findOne({ applicationId }, { projection: { _id: 1 } });
  if (!application) {
    throw new Error('Application not found.');
  }

  const isResubmission = Boolean(body.isResubmission || body.resubmissionRequiredFor || body.status === 'resubmission_required');
  const resubmissionRequiredFor = normalizeList(body.resubmissionRequiredFor || body.defectiveDocuments);
  const nextStatus = isResubmission ? 'resubmission_required' : 'rejected';
  const reason = clean(body.reason || body.rejectionReason || body.reviewNotes || (isResubmission ? 'Resubmission requested by shop owner' : 'Application rejected'));
  const reviewerId = clean(body.seller_id || body.admin_id || 'seller');
  const now = new Date().toISOString();

  await collection.updateOne({ applicationId }, {
    $set: {
      status: nextStatus,
      delivery_status: nextStatus,
      rejectionReason: reason,
      resubmissionRequiredFor,
      reviewNotes: clean(body.reviewNotes || reason),
      reviewedBy: reviewerId,
      verifiedBy: reviewerId,
      updatedAt: now,
    },
  });

  return { applicationId, status: nextStatus, reason, resubmissionRequiredFor };
}

function response404(res: any, message: string) {
  return res.status(404).json({ success: false, message, data: null, error: null });
}

router.use(adminAuth);

router.post('/applications/delivery-agent', async (req, res) => {
  try {
    const document = await createApplication(DELIVERY_APPLICATIONS, 'delivery-agent', req.body);
    res.json(toSuccess('Delivery application submitted.', { applicationId: document.applicationId, status: 'pending', role: 'delivery-agent', reviewEta: '24-48 business hours', submittedAt: document.submittedAt }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to submit delivery application.', data: null, error: String(error) });
  }
});

router.post('/applications/service-executor', async (req, res) => {
  try {
    const document = await createApplication(SERVICE_APPLICATIONS, 'service-executor', req.body);
    res.json(toSuccess('Service application submitted.', { applicationId: document.applicationId, status: 'pending', role: 'service-executor', reviewEta: '24-48 business hours', submittedAt: document.submittedAt }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to submit service application.', data: null, error: String(error) });
  }
});

router.get('/applications/status', async (req, res) => {
  try {
    const identifier = clean(req.query.applicationId || req.query.applicationNumber || req.query.identifier);
    if (!identifier) {
      return res.status(400).json({ success: false, message: 'applicationId or identifier is required.', data: null, error: null });
    }

    const [delivery, service] = await Promise.all([
      getDb().collection(DELIVERY_APPLICATIONS).findOne({ $or: [{ applicationId: identifier }, { email: identifier }, { phone: identifier }] }),
      getDb().collection(SERVICE_APPLICATIONS).findOne({ $or: [{ applicationId: identifier }, { email: identifier }, { phone: identifier }] }),
    ]);
    const application = delivery || service;

    if (!application) {
      return response404(res, 'Application not found.');
    }

    return res.json(toSuccess('Application status fetched.', { application: publicApplication(application) }));
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch application status.', data: null, error: String(error) });
  }
});

router.get(['/delivery/applications', '/delivery/applications/pending'], async (req, res) => {
  try {
    const pagination = parsePagination(req.query, { defaultLimit: 20, maxLimit: 200 });
    const city = clean(req.query.city);
    const delivery_vehicle_type = clean(req.query.delivery_vehicle_type);
    const shop_id = clean(req.query.shop_id);
    const status = clean(req.query.status).toLowerCase();
    const q = clean(req.query.q || req.query.search);

    const filter: Record<string, unknown> = {};

    if (status && status !== 'all') {
      filter.$or = [{ delivery_status: status }, { status }];
    } else if (req.path.includes('/pending') && !status) {
      filter.$or = [
        { delivery_status: { $in: ['pending', 'under_review', 'resubmission_required'] } },
        { status: { $in: ['pending', 'under_review', 'resubmission_required'] } },
      ];
    }

    if (q) {
      const qRegex = new RegExp(escapeRegex(q), 'i');
      filter.$and = [
        ...(Array.isArray(filter.$and) ? filter.$and : []),
        {
          $or: [
            { fullName: qRegex },
            { delivery_full_name: qRegex },
            { email: qRegex },
            { delivery_email: qRegex },
            { phone: qRegex },
            { delivery_phone_number: qRegex },
            { applicationId: qRegex },
          ],
        },
      ];
    }

    if (city) filter.city = new RegExp(escapeRegex(city), 'i');
    if (delivery_vehicle_type) {
      const vehicleRegex = new RegExp(escapeRegex(delivery_vehicle_type), 'i');
      filter.$and = [
        ...(Array.isArray(filter.$and) ? filter.$and : []),
        {
          $or: [
            { delivery_vehicle_type: vehicleRegex },
            { 'draft.delivery_vehicle_type': vehicleRegex },
          ],
        },
      ];
    }
    if (shop_id) {
      filter.$and = [
        ...(Array.isArray(filter.$and) ? filter.$and : []),
        { $or: [{ shop_id }, { 'draft.shop_id': shop_id }] },
      ];
    }

    const collection = getDb().collection(DELIVERY_APPLICATIONS);
    const [total, applications] = await Promise.all([
      collection.countDocuments(filter),
      collection.find(filter).sort({ submittedAt: -1 }).skip(pagination.skip).limit(pagination.limit).toArray(),
    ]);
    const meta = buildPaginationMeta(total, pagination.page, pagination.limit);
    res.json(toSuccess('Delivery applications fetched.', { applications: applications.map(publicApplication), ...meta }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch delivery applications.', data: null, error: String(error) });
  }
});

router.get('/delivery/applications/:applicationId', async (req, res) => {
  try {
    const application = await getDb().collection(DELIVERY_APPLICATIONS).findOne({ applicationId: req.params.applicationId });
    if (!application) {
      return response404(res, 'Application not found.');
    }
    return res.json(toSuccess('Delivery application fetched.', { application: publicApplication(application) }));
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch delivery application.', data: null, error: String(error) });
  }
});

const handleApproveDeliveryApp = async (req: any, res: any) => {
  try {
    const result = await approveApplication(DELIVERY_APPLICATIONS, DELIVERY_WORKERS, 'deliveryAgent', 'DLV', { ...req.body, applicationId: req.params.applicationId }, req.body);
    res.json(toSuccess('Delivery application approved.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to approve delivery application.', data: null, error: String(error) });
  }
};

const handleRejectDeliveryApp = async (req: any, res: any) => {
  try {
    const result = await rejectApplication(DELIVERY_APPLICATIONS, { ...req.body, applicationId: req.params.applicationId, isResubmission: false });
    await writeActivity(DELIVERY_ACTIVITY, {
      applicationId: req.params.applicationId,
      action: 'application_rejected',
      admin_id: String(req.body.admin_id || req.body.seller_id || 'seller'),
      details: { reason: result.reason },
    });
    res.json(toSuccess('Delivery application rejected.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to reject delivery application.', data: null, error: String(error) });
  }
};

router.patch('/delivery/applications/:applicationId/approve', handleApproveDeliveryApp);
router.post('/delivery/applications/:applicationId/approve', handleApproveDeliveryApp);
router.patch('/delivery/applications/:applicationId/reject', handleRejectDeliveryApp);
router.post('/delivery/applications/:applicationId/reject', handleRejectDeliveryApp);

router.patch('/delivery/applications/:applicationId/resubmission', async (req, res) => {
  try {
    const result = await rejectApplication(DELIVERY_APPLICATIONS, { ...req.body, applicationId: req.params.applicationId, isResubmission: true });
    await writeActivity(DELIVERY_ACTIVITY, {
      applicationId: req.params.applicationId,
      action: 'application_resubmission_requested',
      admin_id: String(req.body.admin_id || req.body.seller_id || 'seller'),
      details: { reason: result.reason, resubmissionRequiredFor: result.resubmissionRequiredFor },
    });
    res.json(toSuccess('Delivery application resubmission requested.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to request resubmission.', data: null, error: String(error) });
  }
});

router.get('/service-applications', async (req, res) => {
  try {
    const pagination = parsePagination(req.query, { defaultLimit: 20, maxLimit: 200 });
    const q = clean(req.query.q || req.query.search);
    const shop_id = clean(req.query.shop_id);
    const status = clean(req.query.status).toLowerCase();
    const filter: Record<string, unknown> = {};

    if (status && status !== 'all') {
      filter.$or = [{ provider_status: status }, { status }];
    } else if (!status) {
      filter.$or = [
        { provider_status: { $in: ['pending', 'under_review', 'resubmission_required'] } },
        { status: { $in: ['pending', 'under_review', 'resubmission_required'] } },
      ];
    }

    if (q) {
      const qRegex = new RegExp(escapeRegex(q), 'i');
      filter.$and = [
        ...(Array.isArray(filter.$and) ? filter.$and : []),
        {
          $or: [
            { fullName: qRegex },
            { provider_name: qRegex },
            { email: qRegex },
            { provider_email: qRegex },
            { phone: qRegex },
            { provider_phone_number: qRegex },
            { applicationId: qRegex },
          ],
        },
      ];
    }
    if (shop_id) {
      filter.$and = [
        ...(Array.isArray(filter.$and) ? filter.$and : []),
        { $or: [{ shop_id }, { 'draft.shop_id': shop_id }] },
      ];
    }

    const collection = getDb().collection(SERVICE_APPLICATIONS);
    const [total, applications] = await Promise.all([
      collection.countDocuments(filter),
      collection.find(filter).sort({ submittedAt: -1 }).skip(pagination.skip).limit(pagination.limit).toArray(),
    ]);
    const meta = buildPaginationMeta(total, pagination.page, pagination.limit);
    res.json(toSuccess('Service applications fetched.', { applications: applications.map(publicApplication), ...meta }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch service applications.', data: null, error: String(error) });
  }
});

router.get('/service-applications/:applicationId', async (req, res) => {
  try {
    const application = await getDb().collection(SERVICE_APPLICATIONS).findOne({ applicationId: req.params.applicationId });
    if (!application) {
      return response404(res, 'Application not found.');
    }
    return res.json(toSuccess('Service application fetched.', { application: publicApplication(application) }));
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch service application.', data: null, error: String(error) });
  }
});

const handleApproveServiceApp = async (req: any, res: any) => {
  try {
    const result = await approveApplication(SERVICE_APPLICATIONS, SERVICE_WORKERS, 'serviceOperator', 'EXE', { ...req.body, applicationId: req.params.applicationId }, req.body);
    res.json(toSuccess('Service application approved.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to approve service application.', data: null, error: String(error) });
  }
};

const handleRejectServiceApp = async (req: any, res: any) => {
  try {
    const result = await rejectApplication(SERVICE_APPLICATIONS, { ...req.body, applicationId: req.params.applicationId, isResubmission: false });
    await writeActivity(SERVICE_ACTIVITY, {
      applicationId: req.params.applicationId,
      action: 'application_rejected',
      admin_id: String(req.body.admin_id || req.body.seller_id || 'seller'),
      details: { reason: result.reason },
    });
    res.json(toSuccess('Service application rejected.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to reject service application.', data: null, error: String(error) });
  }
};

router.patch('/service-applications/:applicationId/approve', handleApproveServiceApp);
router.post('/service-applications/:applicationId/approve', handleApproveServiceApp);
router.patch('/service-applications/:applicationId/reject', handleRejectServiceApp);
router.post('/service-applications/:applicationId/reject', handleRejectServiceApp);

router.patch('/service-applications/:applicationId/resubmission', async (req, res) => {
  try {
    const result = await rejectApplication(SERVICE_APPLICATIONS, { ...req.body, applicationId: req.params.applicationId, isResubmission: true });
    await writeActivity(SERVICE_ACTIVITY, {
      applicationId: req.params.applicationId,
      action: 'application_resubmission_requested',
      admin_id: String(req.body.admin_id || req.body.seller_id || 'seller'),
      details: { reason: result.reason, resubmissionRequiredFor: result.resubmissionRequiredFor },
    });
    res.json(toSuccess('Service application resubmission requested.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to request resubmission.', data: null, error: String(error) });
  }
});

router.get('/delivery/agents', async (req, res) => {
  try {
    const pagination = parsePagination(req.query, { defaultLimit: 20, maxLimit: 200 });
    const q = clean(req.query.q || req.query.search);
    const status = clean(req.query.status);
    const region = clean(req.query.region);
    const shop_id = clean(req.query.shop_id);

    const andConditions: Record<string, unknown>[] = [];
    if (shop_id) {
      andConditions.push({
        $or: [{ shop_id }, { shop_id: '' }, { shop_id: null }, { shop_id: { $exists: false } }],
      });
    }
    if (status && status.toLowerCase() !== 'all') {
      andConditions.push({ $or: [{ delivery_status: status }, { status }] });
    }
    if (region) {
      andConditions.push({ assignedRegions: { $regex: `^${escapeRegex(region)}$`, $options: 'i' } });
    }
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      andConditions.push({
        $or: [
          { employeeId: rx },
          { delivery_id: rx },
          { fullName: rx },
          { delivery_full_name: rx },
          { name: rx },
          { email: rx },
          { delivery_email: rx },
          { phone: rx },
          { delivery_phone_number: rx },
          { city: rx },
        ],
      });
    }

    const filter = andConditions.length > 0 ? { $and: andConditions } : {};
    const collection = getDb().collection(DELIVERY_WORKERS);
    const [total, profiles] = await Promise.all([
      collection.countDocuments(filter),
      collection
        .find(filter, { projection: WORKER_LIST_PROJECTION })
        .sort({ createdAt: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit)
        .toArray(),
    ]);

    const agents = profiles.map((profile: any) => deliveryWorker(profile, profile));
    const meta = buildPaginationMeta(total, pagination.page, pagination.limit);
    res.json(toSuccess('Delivery agents fetched.', { agents, ...meta }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch delivery agents.', data: null, error: String(error) });
  }
});

router.get('/delivery/agents/:employeeId', async (req, res) => {
  try {
    const profile = await getDb()
      .collection(DELIVERY_WORKERS)
      .findOne({ employeeId: req.params.employeeId }, { projection: { passwordHash: 0, hashedPassword: 0, password: 0 } });
    if (!profile) return response404(res, 'Delivery agent not found.');
    return res.json(toSuccess('Delivery agent fetched.', { agent: deliveryWorker(profile, profile) }));
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch delivery agent.', data: null, error: String(error) });
  }
});

router.patch('/delivery/agents/:employeeId', async (req, res) => {
  try {
    const result = await updateDeliveryWorkerProfile(req.params.employeeId, req.body as Record<string, unknown>);
    res.json(toSuccess('Delivery agent updated.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update delivery agent.', data: null, error: String(error) });
  }
});

router.patch('/delivery/agents/:employeeId/status', async (req, res) => {
  try {
    const result = await updateDeliveryWorkerProfile(req.params.employeeId, req.body as Record<string, unknown>, clean(req.body.status || req.body.newStatus || req.body.action));
    res.json(toSuccess('Delivery agent status updated.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update delivery agent status.', data: null, error: String(error) });
  }
});

router.post('/delivery/agents/:employeeId/reset-password', async (req, res) => {
  try {
    const newPassword = String(req.body.newPassword || req.body.password || '');
    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({ success: false, message: 'newPassword is required.', data: null, error: null });
    }

    const result = await resetDeliveryWorkerPassword(req.params.employeeId, newPassword, String(req.body.admin_id || req.body.performedBy || 'admin'));
    return res.json(toSuccess('Delivery agent password reset.', result));
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to reset delivery agent password.', data: null, error: String(error) });
  }
});

router.post('/delivery/agents/:employeeId/assignments', async (req, res) => {
  try {
    const document = await createDeliveryAssignment(req.body as Record<string, unknown>, req.params.employeeId);
    res.status(201).json(toSuccess('Delivery assignment created.', document));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to create delivery assignment.', data: null, error: String(error) });
  }
});

router.post('/delivery/agents/:employeeId/force-logout', async (req, res) => {
  try {
    const result = await forceLogoutDeliveryWorker(req.params.employeeId, String(req.body.admin_id || req.body.performedBy || 'admin'));
    res.json(toSuccess('Delivery agent force logged out.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to force logout delivery agent.', data: null, error: String(error) });
  }
});

router.post('/delivery/agents', async (req, res) => {
  try {
    const admin_id = String(req.body.admin_id || req.body.performedBy || req.body.seller_id || 'seller');
    const result = await createDeliveryAgentDirect(req.body as Record<string, unknown>, admin_id);
    res.status(201).json(toSuccess('Delivery agent created successfully.', result));
  } catch (error: any) {
    res.status(400).json({ success: false, message: error?.message || 'Failed to create delivery agent.', data: null, error: String(error) });
  }
});

router.delete('/delivery/agents/:employeeId', async (req, res) => {
  try {
    const admin_id = String(req.body?.admin_id || req.body?.performedBy || req.query.admin_id || 'seller');
    const result = await deleteDeliveryWorkerPermanent(req.params.employeeId, admin_id);
    res.json(toSuccess('Delivery agent and all associated data permanently deleted from database.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete delivery agent.', data: null, error: String(error) });
  }
});

router.patch('/delivery/agents/:employeeId/suspend', async (req, res) => {
  try {
    const result = await updateDeliveryWorkerStatus(req.params.employeeId, 'suspended', req.body as Record<string, unknown>);
    res.json(toSuccess('Delivery agent suspended.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to suspend delivery agent.', data: null, error: String(error) });
  }
});

router.patch('/delivery/agents/:employeeId/reactivate', async (req, res) => {
  try {
    const result = await updateDeliveryWorkerStatus(req.params.employeeId, 'active', req.body as Record<string, unknown>);
    res.json(toSuccess('Delivery agent reactivated.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to reactivate delivery agent.', data: null, error: String(error) });
  }
});

router.patch('/delivery/agents/:employeeId/block', async (req, res) => {
  try {
    const result = await updateDeliveryWorkerStatus(req.params.employeeId, 'blocked', req.body as Record<string, unknown>);
    res.json(toSuccess('Delivery agent blocked.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to block delivery agent.', data: null, error: String(error) });
  }
});

router.get('/service/executors', async (req, res) => {
  try {
    const pagination = parsePagination(req.query, { defaultLimit: 20, maxLimit: 200 });
    const q = clean(req.query.q || req.query.search);
    const status = clean(req.query.status);
    const categoriesFilter = parseTaxonomyFilterParam(req.query.categories);
    const subcategoriesFilter = parseTaxonomyFilterParam(req.query.subcategories);
    const shop_id = clean(req.query.shop_id);

    const andConditions: Record<string, unknown>[] = [];
    if (shop_id) {
      andConditions.push({
        $or: [{ shop_id }, { shop_id: '' }, { shop_id: null }, { shop_id: { $exists: false } }],
      });
    }
    if (status && status.toLowerCase() !== 'all') {
      andConditions.push({ $or: [{ provider_status: status }, { status }] });
    }
    if (categoriesFilter.length > 0) {
      andConditions.push({ $or: buildTaxonomyFilterClauses('categories', categoriesFilter) });
    }
    if (subcategoriesFilter.length > 0) {
      andConditions.push({ $or: buildTaxonomyFilterClauses('subcategories', subcategoriesFilter) });
    }
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      andConditions.push({
        $or: [
          { employeeId: rx },
          { provider_id: rx },
          { operatorId: rx },
          { fullName: rx },
          { provider_name: rx },
          { name: rx },
          { email: rx },
          { provider_email: rx },
          { phone: rx },
          { provider_phone_number: rx },
          { city: rx },
        ],
      });
    }

    const filter = andConditions.length > 0 ? { $and: andConditions } : {};
    const collection = getDb().collection(SERVICE_WORKERS);
    const [total, profiles] = await Promise.all([
      collection.countDocuments(filter),
      collection
        .find(filter, { projection: WORKER_LIST_PROJECTION })
        .sort({ createdAt: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit)
        .toArray(),
    ]);

    const executors = profiles.map((profile: any) => serviceWorker(profile, profile));
    const meta = buildPaginationMeta(total, pagination.page, pagination.limit);
    res.json(toSuccess('Service executors fetched.', { executors, ...meta }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch service executors.', data: null, error: String(error) });
  }
});

router.get('/service/executors/:employeeId', async (req, res) => {
  try {
    const profile = await getDb()
      .collection(SERVICE_WORKERS)
      .findOne({ employeeId: req.params.employeeId }, { projection: { passwordHash: 0, hashedPassword: 0, password: 0 } });
    if (!profile) return response404(res, 'Service executor not found.');
    return res.json(toSuccess('Service executor fetched.', { executor: serviceWorker(profile, profile) }));
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch service executor.', data: null, error: String(error) });
  }
});

router.patch('/service/executors/:employeeId', async (req, res) => {
  try {
    const result = await updateServiceWorkerProfile(req.params.employeeId, req.body as Record<string, unknown>);
    res.json(toSuccess('Service executor updated.', result));
  } catch (error: any) {
    const statusCode = Number(error?.statusCode) || 500;
    res.status(statusCode).json({ success: false, message: 'Failed to update service executor.', data: null, error: String(error) });
  }
});

router.patch('/service/executors/:employeeId/status', async (req, res) => {
  try {
    const result = await updateServiceWorkerProfile(req.params.employeeId, req.body as Record<string, unknown>, clean(req.body.status || req.body.newStatus || req.body.action));
    res.json(toSuccess('Service executor status updated.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update service executor status.', data: null, error: String(error) });
  }
});

router.post('/service/executors/:employeeId/reset-password', async (req, res) => {
  try {
    const newPassword = String(req.body.newPassword || req.body.password || '');
    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({ success: false, message: 'newPassword is required.', data: null, error: null });
    }

    const result = await resetServiceWorkerPassword(req.params.employeeId, newPassword, String(req.body.admin_id || req.body.performedBy || 'admin'));
    return res.json(toSuccess('Service executor password reset.', result));
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to reset service executor password.', data: null, error: String(error) });
  }
});

router.post('/service/executors/:employeeId/assignments', async (req, res) => {
  try {
    const document = await createServiceAssignment(req.body as Record<string, unknown>, req.params.employeeId);
    res.status(201).json(toSuccess('Service assignment created.', document));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to create service assignment.', data: null, error: String(error) });
  }
});

router.post('/service/executors/:employeeId/force-logout', async (req, res) => {
  try {
    const result = await forceLogoutServiceWorker(req.params.employeeId, String(req.body.admin_id || req.body.performedBy || 'admin'));
    res.json(toSuccess('Service executor force logged out.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to force logout service executor.', data: null, error: String(error) });
  }
});

router.post('/service/executors', async (req, res) => {
  try {
    const admin_id = String(req.body.admin_id || req.body.performedBy || req.body.seller_id || 'seller');
    const result = await createServiceExecutorDirect(req.body as Record<string, unknown>, admin_id);
    res.status(201).json(toSuccess('Service executor created successfully.', result));
  } catch (error: any) {
    res.status(400).json({ success: false, message: error?.message || 'Failed to create service executor.', data: null, error: String(error) });
  }
});

router.delete('/service/executors/:employeeId', async (req, res) => {
  try {
    const admin_id = String(req.body?.admin_id || req.body?.performedBy || req.query.admin_id || 'seller');
    const result = await deleteServiceWorkerPermanent(req.params.employeeId, admin_id);
    res.json(toSuccess('Service executor and all associated data permanently deleted from database.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete service executor.', data: null, error: String(error) });
  }
});

router.post('/delivery/assignments', async (req, res) => {
  try {
    const document = await createDeliveryAssignment(req.body as Record<string, unknown>);
    res.json(toSuccess('Delivery assigned successfully.', document));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to create delivery assignment.', data: null, error: String(error) });
  }
});

router.post('/service/assignments', async (req, res) => {
  try {
    const document = await createServiceAssignment(req.body as Record<string, unknown>);
    res.json(toSuccess('Service assigned successfully.', document));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to create service assignment.', data: null, error: String(error) });
  }
});

router.get('/delivery/assignments', async (req, res) => {
  try {
    const pagination = parsePagination(req.query, { defaultLimit: 25, maxLimit: 200 });
    const employeeId = clean(req.query.employeeId);
    const status = clean(req.query.status);
    const q = clean(req.query.q || req.query.search);
    const shop_id = clean(req.query.shop_id);
    const filter: Record<string, unknown> = {};
    if (employeeId) filter.employeeId = employeeId;
    if (status) filter.status = status;
    if (shop_id) filter.shop_id = shop_id;
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [
        { assignmentId: rx },
        { order_id: rx },
        { employeeId: rx },
        { customerName: rx },
        { customerPhone: rx },
      ];
    }
    const collection = getDb().collection(DELIVERY_ASSIGNMENTS);
    const [total, assignments] = await Promise.all([
      collection.countDocuments(filter),
      collection.find(filter).sort({ assignedAt: -1 }).skip(pagination.skip).limit(pagination.limit).toArray(),
    ]);
    const meta = buildPaginationMeta(total, pagination.page, pagination.limit);
    res.json(toSuccess('Delivery assignments fetched.', { assignments, ...meta }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load delivery assignments.', data: null, error: String(error) });
  }
});

router.get('/delivery/assignments/:assignmentId', async (req, res) => {
  try {
    const [assignment, logs] = await Promise.all([
      getDb().collection(DELIVERY_ASSIGNMENTS).findOne({ assignmentId: req.params.assignmentId }),
      getDb()
        .collection(DELIVERY_ASSIGNMENT_LOGS)
        .find({ assignmentId: req.params.assignmentId })
        .sort({ createdAt: -1 })
        .limit(50)
        .toArray(),
    ]);
    if (!assignment) {
      return response404(res, 'Delivery assignment not found.');
    }

    return res.json(toSuccess('Delivery assignment fetched.', { assignment, logs }));
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to load delivery assignment.', data: null, error: String(error) });
  }
});

router.patch('/delivery/assignments/:assignmentId/reassign', async (req, res) => {
  try {
    const newEmployeeId = clean(req.body.newEmployeeId || req.body.employeeId || req.body.targetEmployeeId);
    if (!newEmployeeId) {
      return res.status(400).json({ success: false, message: 'newEmployeeId is required.', data: null, error: null });
    }

    const assignmentCollection = getDb().collection(DELIVERY_ASSIGNMENTS);
    const [assignment, targetWorker] = await Promise.all([
      assignmentCollection.findOne({ assignmentId: req.params.assignmentId }),
      getDb().collection(DELIVERY_WORKERS).findOne({ employeeId: newEmployeeId }, { projection: { _id: 1 } }),
    ]);

    if (!assignment) {
      return response404(res, 'Delivery assignment not found.');
    }
    if (!targetWorker) {
      return response404(res, 'Target delivery agent not found.');
    }

    const admin_id = String(req.body.admin_id || req.body.performedBy || 'admin');
    const reason = clean(req.body.reason || req.body.notes || 'Manual reassignment');
    const now = new Date().toISOString();
    const assignmentLogId = await nextSequenceId('DLV-ASG-LOG');

    await Promise.all([
      assignmentCollection.updateOne(
        { assignmentId: req.params.assignmentId },
        {
          $set: {
            employeeId: newEmployeeId,
            status: 'assigned',
            reassignedFromEmployeeId: String(assignment.employeeId || ''),
            reassignedAt: now,
            updatedAt: now,
          },
        },
      ),
      writeStatusLog(DELIVERY_ASSIGNMENT_LOGS, {
        assignmentLogId,
        assignmentId: req.params.assignmentId,
        employeeId: newEmployeeId,
        previousEmployeeId: String(assignment.employeeId || ''),
        previousStatus: String(assignment.status || 'assigned'),
        newStatus: 'assigned',
        action: 'assignment_reassigned',
        reason,
        performedBy: admin_id,
        createdAt: now,
      }),
      writeActivity(DELIVERY_ACTIVITY, {
        employeeId: newEmployeeId,
        action: 'assignment_reassigned',
        admin_id,
        details: { assignmentId: req.params.assignmentId, previousEmployeeId: String(assignment.employeeId || ''), reason },
      }),
      writeNotification(DELIVERY_NOTIFICATIONS, {
        employeeId: newEmployeeId,
        title: 'Delivery reassigned',
        body: `Order ${String(assignment.order_id || '')} was reassigned to you.`,
        categories: ['assignment'],
        subcategories: [],
        severity: 'info',
        meta: { assignmentId: req.params.assignmentId, previousEmployeeId: String(assignment.employeeId || '') },
      }),
    ]);

    invalidateAdminSummaryCaches();
    return res.json(toSuccess('Delivery assignment reassigned.', {
      assignmentId: req.params.assignmentId,
      previousEmployeeId: String(assignment.employeeId || ''),
      employeeId: newEmployeeId,
      status: 'assigned',
    }));
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to reassign delivery.', data: null, error: String(error) });
  }
});

router.patch('/delivery/assignments/:assignmentId/status', async (req, res) => {
  try {
    const status = clean(req.body.status || req.body.newStatus || req.body.action);
    if (!status) {
      return res.status(400).json({ success: false, message: 'status is required.', data: null, error: null });
    }

    const result = await updateDeliveryAssignmentStatus(req.params.assignmentId, req.body as Record<string, unknown>, status, 'assignment_status_updated');
    return res.json(toSuccess('Delivery assignment status updated.', result));
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update assignment status.', data: null, error: String(error) });
  }
});

router.delete('/delivery/assignments/:assignmentId', async (req, res) => {
  try {
    const result = await updateDeliveryAssignmentStatus(req.params.assignmentId, req.body as Record<string, unknown>, 'cancelled', 'assignment_deleted');
    res.json(toSuccess('Delivery assignment removed.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to remove delivery assignment.', data: null, error: String(error) });
  }
});

router.get('/delivery/deliveries/active', async (req, res) => {
  try {
    const pagination = parsePagination(req.query, { defaultLimit: 25, maxLimit: 200 });
    const employeeId = clean(req.query.employeeId);
    const status = clean(req.query.status);
    const q = clean(req.query.q || req.query.search);
    const collection = getDb().collection(DELIVERY_ASSIGNMENTS);
    const filter: Record<string, unknown> = { status: { $in: ['assigned', 'accepted', 'picked_up', 'in_transit', 'near_destination', 'delayed', 'delivered', 'failed'] } };
    if (employeeId) filter.employeeId = employeeId;
    if (status) filter.status = status;
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [
        { assignmentId: rx },
        { order_id: rx },
        { employeeId: rx },
        { customerName: rx },
        { customerPhone: rx },
        { pickupAddress: rx },
        { deliveryAddress: rx },
      ];
    }
    const [total, assignments] = await Promise.all([
      collection.countDocuments(filter),
      collection.find(filter).sort({ assignedAt: -1 }).skip(pagination.skip).limit(pagination.limit).toArray(),
    ]);
    const meta = buildPaginationMeta(total, pagination.page, pagination.limit);
    res.json(toSuccess('Active deliveries fetched.', { assignments, ...meta }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load active deliveries.', data: null, error: String(error) });
  }
});

router.get('/service/assignments', async (req, res) => {
  try {
    const pagination = parsePagination(req.query, { defaultLimit: 25, maxLimit: 200 });
    const employeeId = clean(req.query.employeeId);
    const status = clean(req.query.status);
    const shop_id = clean(req.query.shop_id);
    const filter: Record<string, unknown> = {};
    if (employeeId) filter.employeeId = employeeId;
    if (status) filter.status = status;
    if (shop_id) filter.shop_id = shop_id;

    const collection = getDb().collection(SERVICE_ASSIGNMENTS);
    const [total, assignments] = await Promise.all([
      collection.countDocuments(filter),
      collection.find(filter).sort({ assignedAt: -1 }).skip(pagination.skip).limit(pagination.limit).toArray(),
    ]);
    const meta = buildPaginationMeta(total, pagination.page, pagination.limit);
    res.json(toSuccess('Service assignments fetched.', { assignments, ...meta }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load service assignments.', data: null, error: String(error) });
  }
});

// Registered before /:assignmentId so "active" is never shadowed as an assignmentId
router.get('/service/assignments/active', async (req, res) => {
  try {
    const pagination = parsePagination(req.query, { defaultLimit: 25, maxLimit: 200 });
    const employeeId = clean(req.query.employeeId);
    const collection = getDb().collection(SERVICE_ASSIGNMENTS);
    const filter: Record<string, unknown> = { status: { $in: ['assigned', 'accepted', 'in_progress', 'paused', 'completed', 'failed'] } };
    if (employeeId) filter.employeeId = employeeId;
    const [total, assignments] = await Promise.all([
      collection.countDocuments(filter),
      collection.find(filter).sort({ assignedAt: -1 }).skip(pagination.skip).limit(pagination.limit).toArray(),
    ]);
    const meta = buildPaginationMeta(total, pagination.page, pagination.limit);
    res.json(toSuccess('Active service assignments fetched.', { assignments, ...meta }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load active service assignments.', data: null, error: String(error) });
  }
});

router.get('/service/assignments/:assignmentId', async (req, res) => {
  try {
    const assignment = await getDb().collection(SERVICE_ASSIGNMENTS).findOne({ assignmentId: req.params.assignmentId });
    if (!assignment) {
      return response404(res, 'Service assignment not found.');
    }

    return res.json(toSuccess('Service assignment fetched.', { assignment }));
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to load service assignment.', data: null, error: String(error) });
  }
});

router.patch('/service/assignments/:assignmentId/reassign', async (req, res) => {
  try {
    const result = await updateServiceAssignment(req.params.assignmentId, req.body as Record<string, unknown>, 'assigned', 'assignment_reassigned');
    res.json(toSuccess('Service assignment reassigned.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to reassign service assignment.', data: null, error: String(error) });
  }
});

router.patch('/service/assignments/:assignmentId/status', async (req, res) => {
  try {
    const result = await updateServiceAssignment(req.params.assignmentId, req.body as Record<string, unknown>, clean(req.body.status || req.body.newStatus || req.body.action), 'assignment_status_updated');
    res.json(toSuccess('Service assignment status updated.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update service assignment status.', data: null, error: String(error) });
  }
});

router.delete('/service/assignments/:assignmentId', async (req, res) => {
  try {
    const result = await updateServiceAssignment(req.params.assignmentId, req.body as Record<string, unknown>, 'cancelled', 'assignment_deleted');
    res.json(toSuccess('Service assignment removed.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to remove service assignment.', data: null, error: String(error) });
  }
});

router.get('/delivery/activity-monitoring', async (req, res) => {
  try {
    const pagination = parsePagination(req.query, { defaultLimit: 25, maxLimit: 200 });
    const employeeId = clean(req.query.employeeId);
    const activityType = clean(req.query.activityType || req.query.action);
    const q = clean(req.query.q || req.query.search);
    const filter: Record<string, unknown> = {};

    if (employeeId) filter.employeeId = employeeId;
    if (activityType) filter.action = activityType;
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [
        { action: rx },
        { employeeId: rx },
        { admin_id: rx },
        { 'details.reason': rx },
        { 'details.status': rx },
        { 'details.assignmentId': rx },
      ];
    }

    const col = getDb().collection(DELIVERY_ACTIVITY);
    const [total, logs] = await Promise.all([
      col.countDocuments(filter),
      col.find(filter).sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.limit).toArray(),
    ]);
    const meta = buildPaginationMeta(total, pagination.page, pagination.limit);
    res.json(toSuccess('Delivery activity fetched.', { logs, ...meta }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load delivery activity.', data: null, error: String(error) });
  }
});

router.get('/service/activity-monitoring', async (req, res) => {
  try {
    const pagination = parsePagination(req.query, { defaultLimit: 25, maxLimit: 200 });
    const employeeId = clean(req.query.employeeId);
    const activityType = clean(req.query.activityType || req.query.action);
    const q = clean(req.query.q || req.query.search);
    const filter: Record<string, unknown> = {};

    if (employeeId) filter.employeeId = employeeId;
    if (activityType) filter.action = activityType;
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [
        { action: rx },
        { employeeId: rx },
        { admin_id: rx },
        { 'details.reason': rx },
        { 'details.status': rx },
        { 'details.assignmentId': rx },
      ];
    }

    const col = getDb().collection(SERVICE_ACTIVITY);
    const [total, logs] = await Promise.all([
      col.countDocuments(filter),
      col.find(filter).sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.limit).toArray(),
    ]);
    const meta = buildPaginationMeta(total, pagination.page, pagination.limit);
    res.json(toSuccess('Service activity fetched.', { logs, ...meta }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load service activity.', data: null, error: String(error) });
  }
});

router.get('/delivery/analytics', async (req, res) => {
  try {
    const shop_id = clean(req.query.shop_id);
    const cacheKey = `${CACHE_KEYS.DELIVERY_ANALYTICS_PREFIX}${shop_id || 'all'}`;
    const cached = adminSummaryCache.get<Record<string, unknown>>(cacheKey);
    if (cached) {
      res.json(toSuccess('Delivery analytics fetched.', { stats: cached }));
      return;
    }

    const matchStage = shop_id ? [{ $match: { shop_id } }] : [];
    const db = getDb();

    const [workerAgg, assignmentAgg] = await Promise.all([
      db.collection(DELIVERY_WORKERS).aggregate([
        ...matchStage,
        {
          $group: {
            _id: null,
            totalWorkers: { $sum: 1 },
            activeWorkers: {
              $sum: {
                $cond: [{ $in: [{ $toLower: { $ifNull: ['$status', ''] } }, ['active', 'online', 'busy']] }, 1, 0],
              },
            },
            suspendedWorkers: {
              $sum: {
                $cond: [{ $in: [{ $toLower: { $ifNull: ['$status', ''] } }, ['suspended', 'blocked']] }, 1, 0],
              },
            },
          },
        },
      ]).toArray(),
      db.collection(DELIVERY_ASSIGNMENTS).aggregate([
        ...matchStage,
        {
          $group: {
            _id: null,
            activeAssignments: {
              $sum: {
                $cond: [{ $in: [{ $toLower: { $ifNull: ['$status', ''] } }, ['assigned', 'accepted', 'picked_up', 'in_transit']] }, 1, 0],
              },
            },
            completedAssignments: {
              $sum: {
                $cond: [{ $in: [{ $toLower: { $ifNull: ['$status', ''] } }, ['delivered', 'completed']] }, 1, 0],
              },
            },
          },
        },
      ]).toArray(),
    ]);

    const wRow = workerAgg[0] || {};
    const aRow = assignmentAgg[0] || {};
    const stats = {
      totalWorkers: Number(wRow.totalWorkers || 0),
      activeWorkers: Number(wRow.activeWorkers || 0),
      suspendedWorkers: Number(wRow.suspendedWorkers || 0),
      activeAssignments: Number(aRow.activeAssignments || 0),
      completedAssignments: Number(aRow.completedAssignments || 0),
    };

    adminSummaryCache.set(cacheKey, stats, 20_000);
    res.json(toSuccess('Delivery analytics fetched.', { stats }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load delivery analytics.', data: null, error: String(error) });
  }
});

router.get('/service/analytics', async (req, res) => {
  try {
    const shop_id = clean(req.query.shop_id);
    const cacheKey = `${CACHE_KEYS.SERVICE_ANALYTICS_PREFIX}${shop_id || 'all'}`;
    const cached = adminSummaryCache.get<Record<string, unknown>>(cacheKey);
    if (cached) {
      res.json(toSuccess('Service analytics fetched.', { stats: cached }));
      return;
    }

    const matchStage = shop_id ? [{ $match: { shop_id } }] : [];
    const db = getDb();

    const [workerAgg, assignmentAgg] = await Promise.all([
      db.collection(SERVICE_WORKERS).aggregate([
        ...matchStage,
        {
          $group: {
            _id: null,
            totalWorkers: { $sum: 1 },
            activeWorkers: {
              $sum: {
                $cond: [{ $in: [{ $toLower: { $ifNull: ['$status', ''] } }, ['active', 'online', 'busy']] }, 1, 0],
              },
            },
            suspendedWorkers: {
              $sum: {
                $cond: [{ $in: [{ $toLower: { $ifNull: ['$status', ''] } }, ['suspended', 'blocked']] }, 1, 0],
              },
            },
          },
        },
      ]).toArray(),
      db.collection(SERVICE_ASSIGNMENTS).aggregate([
        ...matchStage,
        {
          $group: {
            _id: null,
            activeAssignments: {
              $sum: {
                $cond: [{ $in: [{ $toLower: { $ifNull: ['$status', ''] } }, ['assigned', 'accepted', 'in_progress', 'paused']] }, 1, 0],
              },
            },
            completedAssignments: {
              $sum: {
                $cond: [{ $eq: [{ $toLower: { $ifNull: ['$status', ''] } }, 'completed'] }, 1, 0],
              },
            },
          },
        },
      ]).toArray(),
    ]);

    const wRow = workerAgg[0] || {};
    const aRow = assignmentAgg[0] || {};
    const stats = {
      totalWorkers: Number(wRow.totalWorkers || 0),
      activeWorkers: Number(wRow.activeWorkers || 0),
      suspendedWorkers: Number(wRow.suspendedWorkers || 0),
      activeAssignments: Number(aRow.activeAssignments || 0),
      completedAssignments: Number(aRow.completedAssignments || 0),
    };

    adminSummaryCache.set(cacheKey, stats, 20_000);
    res.json(toSuccess('Service analytics fetched.', { stats }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load service analytics.', data: null, error: String(error) });
  }
});

router.get('/delivery/cod/status', async (_req, res) => {
  try {
    const aggResult = await getDb()
      .collection(DELIVERY_ASSIGNMENTS)
      .aggregate([
        { $match: { isCOD: true } },
        {
          $group: {
            _id: null,
            totalCount: { $sum: 1 },
            totalDue: { $sum: { $toDouble: { $ifNull: ['$codAmount', 0] } } },
            totalCollected: {
              $sum: {
                $cond: [
                  { $eq: [{ $ifNull: ['$codSettlementStatus', 'pending'] }, 'settled'] },
                  { $toDouble: { $ifNull: ['$codAmount', 0] } },
                  0,
                ],
              },
            },
            settledCount: {
              $sum: {
                $cond: [{ $eq: [{ $ifNull: ['$codSettlementStatus', 'pending'] }, 'settled'] }, 1, 0],
              },
            },
            pendingCount: {
              $sum: {
                $cond: [{ $ne: [{ $ifNull: ['$codSettlementStatus', 'pending'] }, 'settled'] }, 1, 0],
              },
            },
            flaggedCount: {
              $sum: {
                $cond: [{ $in: [{ $toLower: { $ifNull: ['$codSettlementStatus', ''] } }, ['flagged', 'disputed']] }, 1, 0],
              },
            },
          },
        },
      ])
      .toArray();

    const row = aggResult[0] || {};
    const totalCount = Number(row.totalCount || 0);
    const totalDue = Number(row.totalDue || 0);
    const totalCollected = Number(row.totalCollected || 0);
    const settledCount = Number(row.settledCount || 0);
    const pendingCount = Number(row.pendingCount || 0);
    const flaggedCount = Number(row.flaggedCount || 0);
    const pending = Math.max(0, totalDue - totalCollected);
    const averageTicket = totalCount > 0 ? totalDue / totalCount : 0;
    const settlementRate = totalCount > 0 ? (settledCount / totalCount) * 100 : 0;

    res.json(toSuccess('COD summary fetched.', {
      summary: {
        totalDue,
        totalCollected,
        pending,
        pendingCount,
        settledCount,
        collectedCount: settledCount,
        flaggedCount,
        averageTicket,
        settlementRate,
      },
    }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load COD summary.', data: null, error: String(error) });
  }
});

router.get('/delivery/cod/settlements', async (req, res) => {
  try {
    const pagination = parsePagination(req.query, { defaultLimit: 25, maxLimit: 200 });
    const status = clean(req.query.status);
    const employeeId = clean(req.query.employeeId);
    const q = clean(req.query.q || req.query.search);
    const filter: Record<string, unknown> = {};

    if (status) filter.status = status;
    if (employeeId) filter.employeeId = employeeId;
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [
        { settlementBatchId: rx },
        { employeeId: rx },
        { notes: rx },
        { processedBy: rx },
      ];
    }

    const collection = getDb().collection(DELIVERY_COD_SETTLEMENTS);
    const [total, settlements] = await Promise.all([
      collection.countDocuments(filter),
      collection.find(filter).sort({ processedAt: -1, createdAt: -1 }).skip(pagination.skip).limit(pagination.limit).toArray(),
    ]);
    const meta = buildPaginationMeta(total, pagination.page, pagination.limit);
    res.json(toSuccess('COD settlements fetched.', { settlements, ...meta }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load COD settlements.', data: null, error: String(error) });
  }
});

router.post('/delivery/cod/settlements/process', async (req, res) => {
  try {
    const assignmentIds = Array.isArray(req.body.assignmentIds)
      ? req.body.assignmentIds.map((item: unknown) => clean(item)).filter(Boolean)
      : [];
    const employeeId = clean(req.body.employeeId);
    const admin_id = String(req.body.admin_id || req.body.performedBy || 'admin');
    const status = clean(req.body.status || 'settled') || 'settled';
    const notes = clean(req.body.notes || req.body.reason || 'COD settlement processed');
    const assignmentCollection = getDb().collection(DELIVERY_ASSIGNMENTS);

    const filter: Record<string, unknown> = { isCOD: true };
    if (assignmentIds.length > 0) {
      filter.assignmentId = { $in: assignmentIds };
    } else if (employeeId) {
      filter.employeeId = employeeId;
      filter.codSettlementStatus = { $ne: 'settled' };
    } else {
      filter.codSettlementStatus = { $ne: 'settled' };
    }

    const assignments = await assignmentCollection
      .find(filter, { projection: { assignmentId: 1, codAmount: 1 } })
      .toArray();

    if (assignments.length === 0) {
      return res.status(404).json({ success: false, message: 'No COD assignments matched the settlement request.', data: null, error: null });
    }

    const settlementBatchId = await nextSequenceId('DLV-COD-BATCH');
    const now = new Date().toISOString();
    const totalAmount = assignments.reduce((sum: number, assignment: any) => sum + Number(assignment.codAmount || 0), 0);
    const matchedIds = assignments.map((assignment: any) => String(assignment.assignmentId));

    const settlementDocument = {
      settlementBatchId,
      assignmentIds: matchedIds,
      employeeId: employeeId || null,
      status,
      totalAmount,
      settledCount: assignments.length,
      notes,
      processedBy: admin_id,
      processedAt: now,
      createdAt: now,
      updatedAt: now,
    };

    await Promise.all([
      assignmentCollection.updateMany(
        { assignmentId: { $in: matchedIds } },
        {
          $set: {
            codSettlementStatus: status,
            codSettledAt: now,
            codSettlementBatchId: settlementBatchId,
            codSettlementNotes: notes,
            codCollectedBy: employeeId || null,
            updatedAt: now,
          },
        },
      ),
      getDb().collection(DELIVERY_COD_SETTLEMENTS).insertOne(settlementDocument),
      writeActivity(DELIVERY_ACTIVITY, {
        employeeId: employeeId || admin_id,
        action: 'cod_settlement_processed',
        admin_id,
        details: settlementDocument,
      }),
    ]);

    invalidateAdminSummaryCaches();
    return res.json(toSuccess('COD settlement processed.', settlementDocument));
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to process COD settlement.', data: null, error: String(error) });
  }
});

router.get('/delivery/notifications', async (_req, res) => {
  try {
    const rows = await getDb().collection(DELIVERY_NOTIFICATIONS).find({}).sort({ createdAt: -1 }).limit(100).toArray();
    const notifications = rows.map(formatWorkforceNotification);
    res.json(toSuccess('Delivery notifications fetched.', { notifications }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load delivery notifications.', data: null, error: String(error) });
  }
});

router.get('/service/notifications', async (_req, res) => {
  try {
    const rows = await getDb().collection(SERVICE_NOTIFICATIONS).find({}).sort({ createdAt: -1 }).limit(100).toArray();
    const notifications = rows.map(formatWorkforceNotification);
    res.json(toSuccess('Service notifications fetched.', { notifications }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load service notifications.', data: null, error: String(error) });
  }
});

router.get('/service/work-sessions', async (req, res) => {
  try {
    const pagination = parsePagination(req.query, { defaultLimit: 25, maxLimit: 200 });
    const employeeId = clean(req.query.employeeId);
    const filter: Record<string, unknown> = {};
    if (employeeId) filter.employeeId = employeeId;

    const col = getDb().collection(SERVICE_STATUS_LOGS);
    const [total, logs] = await Promise.all([
      col.countDocuments(filter),
      col.find(filter).sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.limit).toArray(),
    ]);
    const meta = buildPaginationMeta(total, pagination.page, pagination.limit);
    res.json(toSuccess('Service work sessions fetched.', { logs, ...meta }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load work sessions.', data: null, error: String(error) });
  }
});

router.get('/delivery/status-logs', async (req, res) => {
  try {
    const pagination = parsePagination(req.query, { defaultLimit: 25, maxLimit: 200 });
    const employeeId = clean(req.query.employeeId);
    const filter: Record<string, unknown> = {};
    if (employeeId) filter.employeeId = employeeId;

    const col = getDb().collection(DELIVERY_AGENT_STATUS_LOGS);
    const [total, logs] = await Promise.all([
      col.countDocuments(filter),
      col.find(filter).sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.limit).toArray(),
    ]);
    const meta = buildPaginationMeta(total, pagination.page, pagination.limit);
    res.json(toSuccess('Delivery status logs fetched.', { logs, ...meta }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load delivery status logs.', data: null, error: String(error) });
  }
});

router.get('/service/status-logs', async (req, res) => {
  try {
    const pagination = parsePagination(req.query, { defaultLimit: 25, maxLimit: 200 });
    const employeeId = clean(req.query.employeeId);
    const filter: Record<string, unknown> = {};
    if (employeeId) filter.employeeId = employeeId;

    const col = getDb().collection(SERVICE_STATUS_LOGS);
    const [total, logs] = await Promise.all([
      col.countDocuments(filter),
      col.find(filter).sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.limit).toArray(),
    ]);
    const meta = buildPaginationMeta(total, pagination.page, pagination.limit);
    res.json(toSuccess('Service status logs fetched.', { logs, ...meta }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load service status logs.', data: null, error: String(error) });
  }
});

router.get('/delivery/locations', async (req, res) => {
  try {
    const pagination = parsePagination(req.query, { defaultLimit: 25, maxLimit: 200 });
    const col = getDb().collection(DELIVERY_LOCATIONS);
    const [total, locations] = await Promise.all([
      col.countDocuments({}),
      col.find({}).sort({ recordedAt: -1 }).skip(pagination.skip).limit(pagination.limit).toArray(),
    ]);
    const meta = buildPaginationMeta(total, pagination.page, pagination.limit);
    res.json(toSuccess('Delivery locations fetched.', { locations, ...meta }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load delivery locations.', data: null, error: String(error) });
  }
});

router.get('/service/locations', async (req, res) => {
  try {
    const pagination = parsePagination(req.query, { defaultLimit: 25, maxLimit: 200 });
    const col = getDb().collection(SERVICE_LOCATIONS);
    const [total, locations] = await Promise.all([
      col.countDocuments({}),
      col.find({}).sort({ recordedAt: -1 }).skip(pagination.skip).limit(pagination.limit).toArray(),
    ]);
    const meta = buildPaginationMeta(total, pagination.page, pagination.limit);
    res.json(toSuccess('Service locations fetched.', { locations, ...meta }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load service locations.', data: null, error: String(error) });
  }
});

export default router;
